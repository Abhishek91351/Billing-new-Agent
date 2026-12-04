import express from "express";
import mongoose from "mongoose";
import Bill from "../models/Bill.js";
import Item from "../models/Item.js";

const router = express.Router();

function makeBillNumber() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `BILL-${stamp}-${Math.floor(Math.random() * 900 + 100)}`;
}

function consolidateItems(items) {
  const map = new Map();
  for (const it of items) {
    const id = String(it.itemId || "");
    const qty = Number(it.qty);
    if (!id) throw Object.assign(new Error("Invalid item"), { status: 400 });
    if (!Number.isInteger(qty) || qty < 1) {
      throw Object.assign(new Error("Invalid quantity"), { status: 400 });
    }
    map.set(id, (map.get(id) || 0) + qty);
  }
  return [...map.entries()].map(([itemId, qty]) => ({ itemId, qty }));
}

function isTransactionUnsupported(err) {
  const msg = String(err?.message || "");
  return (
    msg.includes("Transaction numbers are only allowed on a replica set member or mongos") ||
    msg.includes("replica set") && msg.toLowerCase().includes("transaction")
  );
}

async function buildBillItems(consolidated, session) {
  const billItems = [];
  let subtotal = 0;
  let taxTotal = 0;

  for (const cartItem of consolidated) {
    const query = Item.findOneAndUpdate(
      { _id: cartItem.itemId, active: true, qty: { $gte: cartItem.qty } },
      { $inc: { qty: -cartItem.qty } },
      { new: true }
    );
    if (session) query.session(session);
    const updated = await query;

    if (!updated) {
      const existsQuery = Item.findById(cartItem.itemId).lean();
      if (session) existsQuery.session(session);
      const exists = await existsQuery;
      if (!exists || exists.active === false) {
        throw Object.assign(new Error("Item not found"), { status: 400 });
      }
      throw Object.assign(new Error(`Insufficient stock for ${exists.name}`), { status: 400 });
    }

    const lineBase = updated.price * cartItem.qty;
    const lineTax = lineBase * (Number(updated.taxPercent || 0) / 100);
    subtotal += lineBase;
    taxTotal += lineTax;
    billItems.push({
      itemId: updated._id,
      name: updated.name,
      price: updated.price,
      qty: cartItem.qty,
      taxPercent: updated.taxPercent || 0,
      lineTotal: Number((lineBase + lineTax).toFixed(2))
    });
  }

  return { billItems, subtotal, taxTotal };
}

async function checkoutWithTransaction({ items, paymentMethod, paymentDetails, customerName, customerPhone }) {
  const session = await mongoose.startSession();
  try {
    let resultBill;
    await session.withTransaction(async () => {
      const consolidated = consolidateItems(items);
      const { billItems, subtotal, taxTotal } = await buildBillItems(consolidated, session);
      const grandTotal = subtotal + taxTotal;
      [resultBill] = await Bill.create(
        [
          {
            billNumber: makeBillNumber(),
            customerName: customerName || "",
            customerPhone: customerPhone || "",
            items: billItems,
            subtotal: Number(subtotal.toFixed(2)),
            taxTotal: Number(taxTotal.toFixed(2)),
            grandTotal: Number(grandTotal.toFixed(2)),
            paymentMethod,
            paymentDetails: paymentDetails || "",
            status: "paid",
            paidAt: new Date()
          }
        ],
        { session }
      );
    });
    return resultBill;
  } finally {
    session.endSession();
  }
}

async function checkoutFallback({ items, paymentMethod, paymentDetails, customerName, customerPhone }) {
  const consolidated = consolidateItems(items);
  const decremented = [];
  try {
    const billItems = [];
    let subtotal = 0;
    let taxTotal = 0;

    for (const cartItem of consolidated) {
      const updated = await Item.findOneAndUpdate(
        { _id: cartItem.itemId, active: true, qty: { $gte: cartItem.qty } },
        { $inc: { qty: -cartItem.qty } },
        { new: true }
      );

      if (!updated) {
        const exists = await Item.findById(cartItem.itemId).lean();
        if (!exists || exists.active === false) {
          throw Object.assign(new Error("Item not found"), { status: 400 });
        }
        throw Object.assign(new Error(`Insufficient stock for ${exists.name}`), { status: 400 });
      }

      decremented.push({ id: updated._id, qty: cartItem.qty });
      const lineBase = updated.price * cartItem.qty;
      const lineTax = lineBase * (Number(updated.taxPercent || 0) / 100);
      subtotal += lineBase;
      taxTotal += lineTax;
      billItems.push({
        itemId: updated._id,
        name: updated.name,
        price: updated.price,
        qty: cartItem.qty,
        taxPercent: updated.taxPercent || 0,
        lineTotal: Number((lineBase + lineTax).toFixed(2))
      });
    }

    const grandTotal = subtotal + taxTotal;
    const bill = await Bill.create({
      billNumber: makeBillNumber(),
      customerName: customerName || "",
      customerPhone: customerPhone || "",
      items: billItems,
      subtotal: Number(subtotal.toFixed(2)),
      taxTotal: Number(taxTotal.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
      paymentMethod,
      paymentDetails: paymentDetails || "",
      status: "paid",
      paidAt: new Date()
    });
    return bill;
  } catch (err) {
    for (const d of decremented) {
      await Item.updateOne({ _id: d.id }, { $inc: { qty: d.qty } }).catch(() => {});
    }
    throw err;
  }
}

router.get("/", async (_req, res, next) => {
  try {
    const bills = await Bill.find().sort({ createdAt: -1 });
    res.json(bills);
  } catch (err) {
    next(err);
  }
});

router.post("/checkout", async (req, res, next) => {
  try {
    const { items, paymentMethod, paymentDetails } = req.body;
    const customerName = String(req.body.customerName || "").trim();
    const customerPhone = String(req.body.customerPhone || "").trim();
    if (!customerName) {
      return res.status(400).json({ message: "Customer name is required" });
    }
    if (!customerPhone) {
      return res.status(400).json({ message: "Customer phone number is required" });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }
    if (!["cash", "upi", "card", "other"].includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    let bill;
    try {
      bill = await checkoutWithTransaction({ items, paymentMethod, paymentDetails, customerName, customerPhone });
    } catch (err) {
      if (!isTransactionUnsupported(err)) throw err;
      bill = await checkoutFallback({ items, paymentMethod, paymentDetails, customerName, customerPhone });
    }

    res.status(201).json(bill);
  } catch (err) {
    next(err);
  }
});

export default router;
