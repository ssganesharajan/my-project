const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();
let usesMockDB = false;
const MockDB = require("./mockdb");

// -------------------- MIDDLEWARE --------------------
app.use(cors());
app.use(express.json());

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ 
    error: err.message || "Internal server error" 
  });
});

// -------------------- DB CONNECTION --------------------
mongoose
  .connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/inventorydb")
  .then(() => {
    console.log("✅ MongoDB connected successfully");
    usesMockDB = false;
  })
  .catch((err) => {
    console.warn("⚠️ MongoDB Connection Error:", err.message);
    console.log("📁 Using Mock Database (File-based storage) instead");
    usesMockDB = true;
    global.mockDB = {
      items: new MockDB('items'),
      transactions: new MockDB('transactions'),
      warehouses: new MockDB('warehouses')
    };
  });

// -------------------- SCHEMAS --------------------

// Item master
const ItemSchema = new mongoose.Schema(
  {
    itemCode: { 
      type: String, 
      required: [true, "Item code is required"],
      unique: true,
      trim: true,
      uppercase: true
    },
    itemName: { 
      type: String, 
      required: [true, "Item name is required"],
      trim: true
    },
    cost: { 
      type: Number, 
      required: [true, "Cost is required"],
      min: [0, "Cost cannot be negative"]
    },
    description: { type: String, default: "" },
    reorderLevel: { 
      type: Number, 
      default: 10,
      min: 0
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

// Inventory transactions (IN / OUT)
const TransactionSchema = new mongoose.Schema(
  {
    itemCode: { 
      type: String, 
      required: [true, "Item code is required"],
      trim: true,
      uppercase: true
    },
    quantity: { 
      type: Number, 
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be positive"]
    },
    type: { 
      type: String, 
      enum: {
        values: ["IN", "OUT"],
        message: "Type must be IN or OUT"
      },
      required: true
    },
    reference: { type: String, default: "" },
    notes: { type: String, default: "" },
    date: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

const Item = mongoose.model("Item", ItemSchema);
const Transaction = mongoose.model("Transaction", TransactionSchema);

// -------------------- SEED DATABASE --------------------
const seedDatabase = async () => {
  try {
    const itemCount = await Item.countDocuments();
    
    if (itemCount === 0) {
      console.log("Seeding database with sample items...");
      
      const sampleItems = [
        {
          itemCode: "ITEM001",
          itemName: "Laptop",
          cost: 899.99,
          description: "Dell XPS 13 Laptop",
          reorderLevel: 5
        },
        {
          itemCode: "ITEM002",
          itemName: "Mouse",
          cost: 29.99,
          description: "Wireless Mouse",
          reorderLevel: 20
        },
        {
          itemCode: "ITEM003",
          itemName: "Keyboard",
          cost: 79.99,
          description: "Mechanical Keyboard",
          reorderLevel: 15
        },
        {
          itemCode: "ITEM004",
          itemName: "Monitor",
          cost: 299.99,
          description: "4K Ultra HD Monitor",
          reorderLevel: 3
        },
        {
          itemCode: "ITEM005",
          itemName: "USB Cable",
          cost: 9.99,
          description: "USB-C Cable",
          reorderLevel: 50
        }
      ];
      
      await Item.insertMany(sampleItems);
      console.log("✓ Sample items created successfully");
    } else {
      console.log(`Database already has ${itemCount} items. Skipping seed.`);
    }
  } catch (err) {
    console.error("Seeding error:", err.message);
  }
};

// Run seed after connection is established
mongoose.connection.once('connected', () => {
  seedDatabase();
});

// -------------------- VALIDATION HELPERS --------------------
const validateQuantity = (quantity) => {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return false;
  }
  return true;
};

const validateItemCode = (code) => {
  return code && typeof code === "string" && code.trim().length > 0;
};

// -------------------- ROUTES --------------------

// Health check
app.get("/", (req, res) => {
  res.json({ message: "Inventory API running", version: "1.0" });
});

// ==================== ITEM ROUTES ====================

// Create item
app.post("/api/items", async (req, res) => {
  try {
    const { itemCode, itemName, cost, description, reorderLevel } = req.body;

    if (!validateItemCode(itemCode)) {
      return res.status(400).json({ error: "Valid item code is required" });
    }

    if (!itemName || typeof itemName !== "string") {
      return res.status(400).json({ error: "Valid item name is required" });
    }

    if (typeof cost !== "number" || cost < 0) {
      return res.status(400).json({ error: "Valid cost is required" });
    }

    const item = new Item({
      itemCode: itemCode.toUpperCase(),
      itemName,
      cost,
      description,
      reorderLevel
    });

    await item.save();
    res.status(201).json({ message: "Item created", item });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "Item code already exists" });
    }
    res.status(400).json({ error: err.message });
  }
});

// Get all items
app.get("/api/items", async (req, res) => {
  try {
    const { skip = 0, limit = 100, active = true } = req.query;
    
    const items = await Item.find({ isActive: active === "true" })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await Item.countDocuments({ isActive: active === "true" });

    res.json({ items, total, skip: parseInt(skip), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single item
app.get("/api/items/:itemCode", async (req, res) => {
  try {
    const item = await Item.findOne({ itemCode: req.params.itemCode.toUpperCase() });
    
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update item
app.put("/api/items/:itemCode", async (req, res) => {
  try {
    const { itemName, cost, description, reorderLevel, isActive } = req.body;
    
    const item = await Item.findOneAndUpdate(
      { itemCode: req.params.itemCode.toUpperCase() },
      { itemName, cost, description, reorderLevel, isActive },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json({ message: "Item updated", item });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete item
app.delete("/api/items/:itemCode", async (req, res) => {
  try {
    const item = await Item.findOneAndUpdate(
      { itemCode: req.params.itemCode.toUpperCase() },
      { isActive: false },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json({ message: "Item deleted", item });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== TRANSACTION ROUTES ====================

// Add transaction (IN / OUT)
app.post("/api/transactions", async (req, res) => {
  try {
    const { itemCode, quantity, type, reference, notes } = req.body;

    if (!validateItemCode(itemCode)) {
      return res.status(400).json({ error: "Valid item code is required" });
    }

    if (!validateQuantity(quantity)) {
      return res.status(400).json({ error: "Quantity must be a positive integer" });
    }

    if (!["IN", "OUT"].includes(type)) {
      return res.status(400).json({ error: "Type must be IN or OUT" });
    }

    // Check if item exists
    const item = await Item.findOne({ itemCode: itemCode.toUpperCase() });
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    // Calculate current stock
    const agg = await Transaction.aggregate([
      { $match: { itemCode: itemCode.toUpperCase() } },
      {
        $group: {
          _id: "$itemCode",
          stock: {
            $sum: {
              $cond: [{ $eq: ["$type", "IN"] }, "$quantity", { $multiply: ["$quantity", -1] }]
            }
          }
        }
      }
    ]);

    const currentStock = agg.length ? agg[0].stock : 0;

    if (type === "OUT" && currentStock < quantity) {
      return res.status(400).json({ 
        error: `Insufficient stock. Available: ${currentStock}` 
      });
    }

    const transaction = new Transaction({
      itemCode: itemCode.toUpperCase(),
      quantity,
      type,
      reference,
      notes
    });

    await transaction.save();
    res.status(201).json({ message: "Transaction recorded", transaction });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get transactions with filters
app.get("/api/transactions", async (req, res) => {
  try {
    const { itemCode, type, skip = 0, limit = 50, startDate, endDate } = req.query;
    
    let filter = {};
    if (itemCode) filter.itemCode = itemCode.toUpperCase();
    if (type) filter.type = type;
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const transactions = await Transaction.find(filter)
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .sort({ date: -1 });

    const total = await Transaction.countDocuments(filter);

    res.json({ transactions, total, skip: parseInt(skip), limit: parseInt(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get inventory summary
app.get("/api/inventory", async (req, res) => {
  try {
    const inventory = await Transaction.aggregate([
      {
        $group: {
          _id: "$itemCode",
          stock: {
            $sum: {
              $cond: [{ $eq: ["$type", "IN"] }, "$quantity", { $multiply: ["$quantity", -1] }]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Enrich with item details
    const LOW_STOCK_THRESHOLD = 10;
    const enrichedInventory = await Promise.all(
      inventory.map(async (inv) => {
        const item = await Item.findOne({ itemCode: inv._id });
        return {
          ...inv,
          itemName: item?.itemName || "Unknown",
          cost: item?.cost || 0,
          reorderLevel: item?.reorderLevel || 0,
          isLowStock: inv.stock < LOW_STOCK_THRESHOLD
        };
      })
    );

    res.json(enrichedInventory);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get low stock items (below 5 units)
app.get("/api/inventory/alerts/low-stock", async (req, res) => {
  try {
    const lowStockItems = await Transaction.aggregate([
      {
        $group: {
          _id: "$itemCode",
          stock: {
            $sum: {
              $cond: [{ $eq: ["$type", "IN"] }, "$quantity", { $multiply: ["$quantity", -1] }]
            }
          }
        }
      }
    ]);

    const items = await Item.find();
    const LOW_STOCK_THRESHOLD = 10;
    
    const alerts = lowStockItems
      .filter(inv => inv.stock < LOW_STOCK_THRESHOLD)
      .map(inv => {
        const item = items.find(i => i.itemCode === inv._id);
        return {
          itemCode: inv._id,
          itemName: item?.itemName || "Unknown",
          currentStock: inv.stock,
          threshold: LOW_STOCK_THRESHOLD,
          cost: item?.cost || 0,
          reorderLevel: item?.reorderLevel || 0
        };
      });

    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// -------------------- SERVER --------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));