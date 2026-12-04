import express from "express";
import Item from "../models/Item.js";

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const items = await Item.find({ active: true }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { name, price, qty } = req.body;
    if (!name || price == null || qty == null) {
      return res.status(400).json({ message: "name, price, and qty are required" });
    }
    const item = await Item.create({
      name: req.body.name,
      sku: req.body.sku,
      category: req.body.category,
      description: req.body.description,
      price: Number(req.body.price),
      qty: Number(req.body.qty),
      unit: req.body.unit,
      taxPercent: Number(req.body.taxPercent || 0),
      imageUrl: req.body.imageUrl,
      active: req.body.active !== false
    });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const item = await Item.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json({ ok: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
