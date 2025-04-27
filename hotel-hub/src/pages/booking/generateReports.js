import React, { useEffect, useState } from "react";
import { getDocs, collection } from "firebase/firestore";
import { db } from '../../index.js';

// Gets the invoice data from firestore
export const generateInvoiceReport = async () => {
  try {
    const snapshot = await getDocs(collection(db, "invoice"));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    console.error("Error fetching invoices:", err);
    return [];
  }
};

// Displays the data into a table
const InvoiceReport = () => {
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    (async () => {
      const data = await generateInvoiceReport();
      setInvoices(data);
    })();
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Invoice Report</h1>

      {/* Table */}
      <h2>All Invoices</h2>
      <table
        border="1"
        cellPadding="8"
        style={{ width: "100%", marginBottom: "30px", borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            <th>Reservation ID</th>
            <th>Email</th>
            <th>Date</th>
            <th>Subtotal</th>
            <th>Tax</th>
            <th>Discount</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoices.length === 0 ? (
            <tr>
              <td colSpan="7" style={{ textAlign: "center" }}>No invoices found</td>
            </tr>
          ) : (
            invoices.map(inv => {
              const dateStr = inv.date && inv.date.toDate
                ? inv.date.toDate().toLocaleString()
                : inv.date || "N/A";

              return (
                <tr key={inv.id}>
                  <td>{inv.ReservationID}</td>
                  <td>{inv.email}</td>
                  <td>{dateStr}</td>
                  <td>${(inv.subTotal || 0).toFixed(2)}</td>
                  <td>${(inv.tax || 0).toFixed(2)}</td>
                  <td>${(inv.discountTotal || 0).toFixed(2)}</td>
                  <td>${(inv.total || 0).toFixed(2)}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};

export default InvoiceReport;
