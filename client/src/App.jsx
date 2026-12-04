import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const emptyItem = {
  name: "",
  sku: "",
  category: "",
  description: "",
  price: "",
  qty: "",
  unit: "pcs",
  taxPercent: "0",
  imageUrl: ""
};

const fmt = (n) => `₹${Number(n || 0).toFixed(2)}`;

export default function App() {
  const [view, setView] = useState("main"); // main | bills
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyItem);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentDetails, setPaymentDetails] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const [bill, setBill] = useState(null);
  const [previousBills, setPreviousBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const items = await api.getItems();
      setItems(Array.isArray(items) ? items : []);
    } catch (e) {
      setItems([]);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPreviousBills(openPage = true) {
    setLoadingBills(true);
    setError("");
    try {
      const bills = await api.getBills();
      setPreviousBills(Array.isArray(bills) ? bills : []);
      if (openPage) setView("bills");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingBills(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  const cartDetailed = useMemo(() => {
    return cart
      .map((c) => {
        const item = items.find((i) => i._id === c.itemId);
        const price = item?.price || 0;
        const taxPercent = item?.taxPercent || 0;
        const base = price * c.qty;
        const tax = base * (taxPercent / 100);
        return { ...c, item, price, taxPercent, base, tax, total: base + tax };
      })
      .filter((c) => c.item);
  }, [cart, items]);

  const totals = useMemo(() => {
    const subtotal = cartDetailed.reduce((s, l) => s + l.base, 0);
    const taxTotal = cartDetailed.reduce((s, l) => s + l.tax, 0);
    return { subtotal, taxTotal, grandTotal: subtotal + taxTotal };
  }, [cartDetailed]);

  function onFormChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function addItem(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!form.name || form.price === "" || form.qty === "") {
      setError("Name, price, and quantity are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        sku: form.sku.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        unit: form.unit.trim() || "pcs",
        imageUrl: form.imageUrl.trim(),
        price: Number(form.price),
        qty: Number(form.qty),
        taxPercent: Number(form.taxPercent || 0)
      };
      const created = await api.createItem(payload);
      setItems((prev) => [created, ...prev]);
      setForm(emptyItem);
      setNotice("Item added to inventory.");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeItem(id) {
    const item = items.find((i) => i._id === id);
    if (!item) return;
    if (!window.confirm(`Remove "${item.name}" from inventory?`)) return;
    setError("");
    setNotice("");
    setDeletingId(id);
    try {
      await api.deleteItem(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
      setCart((prev) => prev.filter((c) => c.itemId !== id));
      setNotice(`"${item.name}" removed from inventory.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeletingId("");
    }
  }

  function addToCart(item) {
    setError("");
    setNotice("");
    if (item.qty <= 0) return setError(`${item.name} is out of stock.`);
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item._id);
      const nextQty = (existing?.qty || 0) + 1;
      if (nextQty > item.qty) {
        setError(`Only ${item.qty} in stock for ${item.name}.`);
        return prev;
      }
      if (existing) return prev.map((c) => (c.itemId === item._id ? { ...c, qty: nextQty } : c));
      return [...prev, { itemId: item._id, qty: 1 }];
    });
  }

  function onPaymentMethodChange(e) {
    setPaymentMethod(e.target.value);
    setAwaitingPayment(false);
  }

  function updateCartQty(itemId, delta) {
    setError("");
    setCart((prev) => {
      const item = items.find((i) => i._id === itemId);
      return prev.flatMap((c) => {
        if (c.itemId !== itemId) return [c];
        const nextQty = c.qty + delta;
        if (nextQty <= 0) return [];
        if (item && nextQty > item.qty) {
          setError(`Only ${item.qty} in stock.`);
          return [c];
        }
        return [{ ...c, qty: nextQty }];
      });
    });
  }

  async function generateBill() {
    setError("");
    setNotice("");
    if (cartDetailed.length === 0) return setError("Cart is empty.");
    if (!customerName.trim()) return setError("Customer name is required.");
    if (!customerPhone.trim()) return setError("Customer phone number is required.");
    setCheckingOut(true);
    try {
      const payload = {
        items: cartDetailed.map((c) => ({ itemId: c.itemId, qty: c.qty })),
        paymentMethod,
        paymentDetails: paymentDetails.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim()
      };
      const result = await api.checkout(payload);
      setBill(result);
      setCart([]);
      setPaymentDetails("");
      setCustomerName("");
      setCustomerPhone("");
      setPaymentMethod("cash");
      setAwaitingPayment(false);
      setNotice(
        paymentMethod === "cash"
          ? `Cash received. ${result.billNumber} generated for ${result.customerName}.`
          : `Payment confirmed. ${result.billNumber} generated for ${result.customerName}.`
      );
      setPreviousBills((prev) => [result, ...prev.filter((b) => b._id !== result._id)]);
      await loadItems();
    } catch (e) {
      setError(e.message);
    } finally {
      setCheckingOut(false);
    }
  }

  function handleCheckoutClick() {
    setError("");
    setNotice("");
    if (cartDetailed.length === 0) return setError("Cart is empty.");
    if (!customerName.trim()) return setError("Customer name is required.");
    if (!customerPhone.trim()) return setError("Customer phone number is required.");
    if (paymentMethod === "cash") {
      generateBill();
      return;
    }
    setAwaitingPayment(true);
    setNotice(`Collect ${paymentMethod.toUpperCase()} payment from ${customerName.trim()}. Confirm after it succeeds.`);
  }

  function handleImgError(e) {
    e.currentTarget.style.display = "none";
    const fallback = e.currentTarget.nextElementSibling;
    if (fallback) fallback.style.display = "grid";
  }

  const receiptSection = bill ? (
    <section className="panel receipt" id="receipt-panel">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Invoice</p>
          <h2>Bill Generated</h2>
        </div>
        <button className="btn ghost" onClick={() => setBill(null)}>Close</button>
      </div>
      <div className="receipt-head">
        <div><div className="muted small">Bill No</div><strong>{bill.billNumber}</strong></div>
        <div><div className="muted small">Customer</div><strong>{bill.customerName || "-"}</strong><div className="muted small">{bill.customerPhone || ""}</div></div>
        <div><div className="muted small">Paid At</div><strong>{new Date(bill.paidAt).toLocaleString()}</strong></div>
        <div><div className="muted small">Payment</div><strong>{String(bill.paymentMethod || "").toUpperCase()}</strong></div>
      </div>
      <div className="table-wrap">
        <table className="bill-table">
          <thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Tax</th><th>Total</th></tr></thead>
          <tbody>
            {(bill.items || []).map((it, idx) => (
              <tr key={idx}>
                <td>{it.name}</td>
                <td>{it.qty}</td>
                <td>{fmt(it.price)}</td>
                <td>{it.taxPercent}%</td>
                <td>{fmt(it.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="totals receipt-totals">
        <div><span>Subtotal</span><span>{fmt(bill.subtotal)}</span></div>
        <div><span>Tax</span><span>{fmt(bill.taxTotal)}</span></div>
        <div className="grand"><span>Grand Total</span><span>{fmt(bill.grandTotal)}</span></div>
      </div>
      {bill.paymentDetails && <p className="muted small">Payment Ref: {bill.paymentDetails}</p>}
    </section>
  ) : null;

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Shopkeeper Console</p>
          <h1>{view === "bills" ? "Previous Bills" : "Billing & Inventory"}</h1>
          <p className="sub">
            {view === "bills"
              ? "Review generated bills, customer details, and payment history."
              : "Manage products, build customer carts, collect payments, and generate bills."}
          </p>
        </div>
        <div className="hero-actions">
          {view === "bills" ? (
            <button className="btn ghost" onClick={() => { setError(""); setNotice(""); setView("main"); }}>Back to Dashboard</button>
          ) : (
            <button className="btn ghost" onClick={() => loadPreviousBills(true)} disabled={loadingBills}>
              {loadingBills ? "Loading Bills..." : "Previous Bills"}
            </button>
          )}
          <div className="hero-stat">
            <span>{view === "bills" ? "Bills" : "Products"}</span>
            <strong>{view === "bills" ? previousBills.length : items.length}</strong>
          </div>
        </div>
      </header>

      {(error || notice) && <div className={`banner ${error ? "error" : "ok"}`}>{error || notice}</div>}

      {view === "bills" ? (
        <main className="bills-page">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Bill History</h2>
                <p className="muted small">All generated bills, newest first.</p>
              </div>
              <button className="btn ghost" onClick={() => loadPreviousBills(true)} disabled={loadingBills}>
                {loadingBills ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            {loadingBills ? <p className="muted">Loading bills...</p> : previousBills.length === 0 ? (
              <div className="empty-state">
                <p>No previous bills found.</p>
                <button className="btn primary" onClick={() => setView("main")}>Go to Dashboard</button>
              </div>
            ) : (
              <div className="bills-list">
                {previousBills.map((b) => (
                  <article className="bill-card" key={b._id}>
                    <div className="bill-card-head">
                      <div>
                        <strong>{b.billNumber}</strong>
                        <div className="muted small">{new Date(b.paidAt).toLocaleString()}</div>
                      </div>
                      <div className="bill-amount">{fmt(b.grandTotal)}</div>
                    </div>
                    <div className="bill-card-meta">
                      <span><span className="muted small">Customer</span><br />{b.customerName || "-"}</span>
                      <span><span className="muted small">Mobile</span><br />{b.customerPhone || "-"}</span>
                      <span><span className="muted small">Payment</span><br />{String(b.paymentMethod || "").toUpperCase()}</span>
                      <span><span className="muted small">Items</span><br />{b.items?.length || 0}</span>
                    </div>
                    <div className="card-actions">
                      <button className="btn ghost" onClick={() => { setBill(b); setTimeout(() => document.getElementById("receipt-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}>View Bill</button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
          {receiptSection}
        </main>
      ) : (
        <main className="grid">
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Add Product</h2>
                <p className="muted small">Store product details in inventory.</p>
              </div>
            </div>
            <form className="form" onSubmit={addItem}>
              <label>Name*<input name="name" value={form.name} onChange={onFormChange} placeholder="Product name" /></label>
              <label>SKU<input name="sku" value={form.sku} onChange={onFormChange} placeholder="SKU / code" /></label>
              <label>Category<input name="category" value={form.category} onChange={onFormChange} placeholder="Category" /></label>
              <label>Unit<input name="unit" value={form.unit} onChange={onFormChange} placeholder="pcs, kg..." /></label>
              <label>Price*<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={onFormChange} /></label>
              <label>Qty*<input name="qty" type="number" min="0" step="1" value={form.qty} onChange={onFormChange} /></label>
              <label>Tax %<input name="taxPercent" type="number" min="0" step="0.01" value={form.taxPercent} onChange={onFormChange} /></label>
              <label>Image URL<input name="imageUrl" value={form.imageUrl} onChange={onFormChange} placeholder="https://..." /></label>
              <label className="full">Description<textarea name="description" value={form.description} onChange={onFormChange} rows="2" placeholder="Short product description" /></label>
              <button className="btn primary full" disabled={saving}>{saving ? "Saving..." : "Add Product"}</button>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Inventory</h2>
                <p className="muted small">Products available for billing.</p>
              </div>
              <button className="btn ghost" onClick={loadItems} disabled={loading}>Refresh</button>
            </div>
            {loading ? <p className="muted">Loading products...</p> : (
              <div className="cards">
                {items.length === 0 && <div className="empty-state"><p>No products yet. Add your first product.</p></div>}
                {items.map((item) => (
                  <article className="card" key={item._id}>
                    <div className="card-img">
                      {item.imageUrl ? (
                        <>
                          <img src={item.imageUrl} alt={item.name} onError={handleImgError} referrerPolicy="no-referrer" loading="lazy" />
                          <div className="placeholder" style={{ display: "none" }}>{(item.name || "?").slice(0, 1).toUpperCase()}</div>
                        </>
                      ) : (
                        <div className="placeholder">{(item.name || "?").slice(0, 1).toUpperCase()}</div>
                      )}
                    </div>
                    <div className="card-body">
                      <div className="card-top">
                        <h3 title={item.name}>{item.name}</h3>
                        <span className="chip">{item.category || "General"}</span>
                      </div>
                      <p className="desc">{item.description || "No description"}</p>
                      <div className="meta">
                        <span>{fmt(item.price)} / {item.unit || "pcs"}</span>
                        <span>Tax {item.taxPercent || 0}%</span>
                      </div>
                      <div className="meta">
                        <span className={item.qty > 0 ? "stock" : "stock out"}>{item.qty > 0 ? `${item.qty} in stock` : "Out of stock"}</span>
                        {item.sku && <span className="sku">SKU: {item.sku}</span>}
                      </div>
                      <div className="card-actions">
                        <button className="btn" onClick={() => addToCart(item)} disabled={item.qty <= 0 || deletingId === item._id}>Add to Cart</button>
                        <button className="btn danger" onClick={() => removeItem(item._id)} disabled={deletingId === item._id}>
                          {deletingId === item._id ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Cart & Checkout</h2>
                <p className="muted small">Customer billing and payment.</p>
              </div>
            </div>
            <div className="customer-box">
              <label>Customer Name*<input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" disabled={checkingOut} /></label>
              <label>Mobile Number*<input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="Phone number" disabled={checkingOut} /></label>
            </div>
            {cartDetailed.length === 0 ? <div className="empty-state"><p>Cart is empty. Add products from inventory.</p></div> : (
              <>
                <div className="cart">
                  {cartDetailed.map((line) => (
                    <div className="cart-line" key={line.itemId}>
                      <div>
                        <strong>{line.item.name}</strong>
                        <div className="muted small">{fmt(line.price)} + {line.taxPercent}% tax</div>
                      </div>
                      <div className="qty">
                        <button onClick={() => updateCartQty(line.itemId, -1)} disabled={checkingOut}>-</button>
                        <span>{line.qty}</span>
                        <button onClick={() => updateCartQty(line.itemId, 1)} disabled={checkingOut}>+</button>
                      </div>
                      <div className="line-total">{fmt(line.total)}</div>
                    </div>
                  ))}
                </div>
                <div className="totals">
                  <div><span>Subtotal</span><span>{fmt(totals.subtotal)}</span></div>
                  <div><span>Tax</span><span>{fmt(totals.taxTotal)}</span></div>
                  <div className="grand"><span>Grand Total</span><span>{fmt(totals.grandTotal)}</span></div>
                </div>
                <div className="pay">
                  <label>Payment Method
                    <select value={paymentMethod} onChange={onPaymentMethodChange} disabled={checkingOut}>
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label>Payment Details / Ref
                    <input
                      value={paymentDetails}
                      onChange={(e) => setPaymentDetails(e.target.value)}
                      placeholder="UPI ref, card last4, etc."
                      disabled={checkingOut}
                    />
                  </label>
                  {paymentMethod === "cash" ? (
                    <button className="btn primary" onClick={handleCheckoutClick} disabled={checkingOut}>
                      {checkingOut ? "Processing..." : "Receive Cash & Generate Bill"}
                    </button>
                  ) : !awaitingPayment ? (
                    <button className="btn primary" onClick={handleCheckoutClick} disabled={checkingOut}>
                      Checkout
                    </button>
                  ) : (
                    <div className="confirm-pay">
                      <p className="muted small">Waiting for {paymentMethod.toUpperCase()} payment confirmation.</p>
                      <button className="btn primary" onClick={generateBill} disabled={checkingOut}>
                        {checkingOut ? "Processing..." : "Confirm Payment & Generate Bill"}
                      </button>
                      <button className="btn ghost" onClick={() => setAwaitingPayment(false)} disabled={checkingOut}>
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </main>
      )}

      {view === "main" && receiptSection}
    </div>
  );
}
