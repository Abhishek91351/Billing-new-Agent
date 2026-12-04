import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true },
    category: { type: String, trim: true, default: "General" },
    description: { type: String, trim: true, default: "" },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 0 },
    unit: { type: String, trim: true, default: "pcs" },
    taxPercent: { type: Number, default: 0, min: 0 },
    imageUrl: { type: String, trim: true, default: "" },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("Item", itemSchema);
