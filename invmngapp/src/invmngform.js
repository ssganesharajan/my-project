import React, { useState } from "react";
import "./invmngform.css";

function Invmngform({ onSuccess }) {
  const [itemCode, setItemCode] = useState("");
  const [quantity, setQuantity] = useState("");
  const [type, setType] = useState("IN");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    if (!itemCode.trim() || !quantity) {
      setError("Item code and quantity are required");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemCode: itemCode.toUpperCase(),
          quantity: parseInt(quantity),
          type,
          reference,
          notes
        })
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(`Transaction recorded successfully`);
        setItemCode("");
        setQuantity("");
        setReference("");
        setNotes("");
        setType("IN");
        onSuccess();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to record transaction");
      }
    } catch (err) {
      setError("Network error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="invmng-form">
      <h3>Add Inventory Transaction</h3>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="form-group">
        <label>Item Code *</label>
        <input
          type="text"
          placeholder="e.g., ITEM001"
          value={itemCode}
          onChange={(e) => setItemCode(e.target.value)}
          required
          disabled={loading}
        />
      </div>

      <div className="form-group">
        <label>Quantity *</label>
        <input
          type="number"
          placeholder="Enter quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          min="1"
          required
          disabled={loading}
        />
      </div>

      <div className="form-group">
        <label>Transaction Type *</label>
        <select value={type} onChange={(e) => setType(e.target.value)} disabled={loading}>
          <option value="IN">Stock In</option>
          <option value="OUT">Stock Out</option>
        </select>
      </div>

      <div className="form-group">
        <label>Reference (Optional)</label>
        <input
          type="text"
          placeholder="e.g., PO123, INV456"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          disabled={loading}
        />
      </div>

      <div className="form-group">
        <label>Notes (Optional)</label>
        <textarea
          placeholder="Add notes or comments"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={loading}
          rows="3"
        />
      </div>

      <button type="submit" disabled={loading}>
        {loading ? "Submitting..." : "Submit Transaction"}
      </button>
    </form>
  );
}

export default Invmngform;