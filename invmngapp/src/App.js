import React, { useEffect, useState } from "react";
import Invmngform from "./invmngform";
import "./App.css";

function App() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("inventory");
  const [itemForm, setItemForm] = useState({ itemCode: "", itemName: "", cost: "", reorderLevel: "10", description: "" });
  const [itemError, setItemError] = useState("");
  const [itemSuccess, setItemSuccess] = useState("");

  const loadInventory = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("http://localhost:5000/api/inventory");
      
      if (!res.ok) throw new Error("Failed to load inventory");
      
      const data = await res.json();
      setInventory(data);
    } catch (err) {
      setError("Error loading inventory: " + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };



  const createItem = async (e) => {
    e.preventDefault();
    setItemError("");
    setItemSuccess("");

    if (!itemForm.itemCode.trim() || !itemForm.itemName.trim() || !itemForm.cost) {
      setItemError("Item Code, Item Name, and Cost are required");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemCode: itemForm.itemCode.toUpperCase(),
          itemName: itemForm.itemName,
          cost: parseFloat(itemForm.cost),
          reorderLevel: parseInt(itemForm.reorderLevel) || 10,
          description: itemForm.description
        })
      });

      const data = await res.json();

      if (res.ok) {
        setItemSuccess("Item created successfully!");
        setItemForm({ itemCode: "", itemName: "", cost: "", reorderLevel: "10", description: "" });
        loadInventory();
        setTimeout(() => setItemSuccess(""), 3000);
      } else {
        setItemError(data.error || "Failed to create item");
      }
    } catch (err) {
      setItemError("Network error: " + err.message);
    }
  };

  useEffect(() => {
    loadInventory();
    
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      loadInventory();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const getTotalValue = () => {
    return inventory.reduce((sum, item) => sum + (item.stock * item.cost), 0).toFixed(2);
  };

  const deleteItem = async (itemCode) => {
    if (!window.confirm(`Are you sure you want to delete item ${itemCode}?`)) {
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/items/${itemCode}`, {
        method: "DELETE"
      });

      if (res.ok) {
        loadInventory();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete item");
      }
    } catch (err) {
      setError("Error deleting item: " + err.message);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📦 Inventory Management Dashboard</h1>
        <p>Real-time inventory tracking and management</p>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button 
          className={`tab-button ${activeTab === "inventory" ? "active" : ""}`}
          onClick={() => setActiveTab("inventory")}
        >
          Inventory ({inventory.length})
        </button>
        <button 
          className={`tab-button ${activeTab === "addItem" ? "active" : ""}`}
          onClick={() => setActiveTab("addItem")}
        >
          Add Item
        </button>
        <button 
          className={`tab-button ${activeTab === "transaction" ? "active" : ""}`}
          onClick={() => setActiveTab("transaction")}
        >
          Add Transaction
        </button>
      </div>

      {activeTab === "inventory" && (
        <div className="tab-content">
          <div className="stats">
            <div className="stat-card">
              <h4>Total Items</h4>
              <p className="stat-value">{inventory.length}</p>
            </div>
          </div>

          {loading ? (
            <p className="loading">Loading inventory...</p>
          ) : inventory.length === 0 ? (
            <p className="no-data">No items in inventory</p>
          ) : (
            <div className="table-container">
              <table border="1" cellPadding="12">
                <thead>
                  <tr>
                    <th>Item Code</th>
                    <th>Item Name</th>
                    <th>Current Stock</th>
                    <th>Unit Cost</th>
                    <th>Total Value</th>
                    <th>Reorder Level</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item._id} className={item.isLowStock ? "low-stock-row" : ""}>
                      <td><strong>{item._id}</strong></td>
                      <td>{item.itemName}</td>
                      <td>{item.stock}</td>
                      <td>${item.cost.toFixed(2)}</td>
                      <td>${(item.stock * item.cost).toFixed(2)}</td>
                      <td>{item.reorderLevel}</td>
                      <td>
                        <button 
                          onClick={() => deleteItem(item._id)}
                          className="btn btn-danger"
                          style={{ padding: "5px 10px", fontSize: "12px" }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "addItem" && (
        <div className="tab-content">
          <form onSubmit={createItem} className="item-form" style={{ maxWidth: "500px", margin: "0 auto" }}>
            <h3>Create New Item</h3>

            {itemError && <div className="alert alert-error">{itemError}</div>}
            {itemSuccess && <div className="alert alert-success">{itemSuccess}</div>}

            <div className="form-group">
              <label>Item Code *</label>
              <input
                type="text"
                placeholder="e.g., ITEM001"
                value={itemForm.itemCode}
                onChange={(e) => setItemForm({ ...itemForm, itemCode: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Item Name *</label>
              <input
                type="text"
                placeholder="e.g., Widget"
                value={itemForm.itemName}
                onChange={(e) => setItemForm({ ...itemForm, itemName: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Unit Cost *</label>
              <input
                type="number"
                placeholder="0.00"
                step="0.01"
                min="0"
                value={itemForm.cost}
                onChange={(e) => setItemForm({ ...itemForm, cost: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Reorder Level</label>
              <input
                type="number"
                placeholder="10"
                min="0"
                value={itemForm.reorderLevel}
                onChange={(e) => setItemForm({ ...itemForm, reorderLevel: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                placeholder="Optional description"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                rows="3"
              />
            </div>

            <button type="submit" className="btn btn-primary">Create Item</button>
          </form>
        </div>
      )}

      {activeTab === "transaction" && (
        <div className="tab-content">
          <Invmngform onSuccess={() => {
            loadInventory();
          }} />
        </div>
      )}
    </div>
  );
}

export default App;