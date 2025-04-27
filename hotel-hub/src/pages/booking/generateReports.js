import React, { useEffect, useState } from "react";
import { getDocs, collection } from "firebase/firestore";
import { db } from '../../index.js';

// --- 1) Standalone async function that fetches all invoices from Firestore ---
export const generateInvoiceReport = async () => {
  try {
    // Query the “invoice” collection
    const snapshot = await getDocs(collection(db, "invoice"));
    // Map over each document to pull out its data + ID
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    // If something goes wrong, log the error and return an empty array
    console.error("Error fetching invoices:", err);
    return [];
  }
};

// --- 2) React component that displays the invoice table ---
const InvoiceReport = () => {
  // State to hold the list of invoices
  const [invoices, setInvoices] = useState([]);
  
  // State to hold the search term
  const [searchTerm, setSearchTerm] = useState("");

  // useEffect runs once when the component mounts
  useEffect(() => {
    (async () => {
      // Fetch the invoice data
      const data = await generateInvoiceReport();
      // Store it in state
      setInvoices(data);
    })();
  }, []); // Empty dependency array = run on mount only

  // --- 3) Filter invoices based on search term ---
  const filteredInvoices = invoices.filter(inv => {
    return (
      inv.ReservationID.toLowerCase().includes(searchTerm.toLowerCase()) || // Search by Reservation ID
      inv.email.toLowerCase().includes(searchTerm.toLowerCase()) // Search by Email
    );
  });

  return (
    <div style={{ padding: 20 }}>
      <h1>Invoice Report</h1>

      {/* Search Input */}
      <div>
        <label htmlFor="search" style={{ marginRight: '10px' }}>Search:</label>
        <input
          type="text"
          id="search"
          placeholder="Search by Reservation ID or Email"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)} // Update search term on input change
          style={{ padding: '5px', width: '200px' }}
        />
      </div>

      {/* Table */}
      <h2>All Invoices</h2>
      <table
        border="1"
        cellPadding="8"
        style={{ width: "100%", marginBottom: "30px", borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            {/* Table column headers */}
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
          {/* If no invoices match the search, show a “no data” row */}
          {filteredInvoices.length === 0 ? (
            <tr>
              <td colSpan="7" style={{ textAlign: "center" }}>
                No invoices found
              </td>
            </tr>
          ) : (
            // Otherwise, map over the filtered invoices and render a row
            filteredInvoices.map(inv => {
              const dateStr = inv.date && inv.date.toDate
                ? inv.date.toDate().toLocaleString()
                : inv.date || "N/A";

              return (
                <tr key={inv.id}>
                  <td>{inv.ReservationID}</td>
                  <td>{inv.email}</td>
                  <td>{dateStr}</td>
                  {/* .toFixed(2) ensures two decimal places for amounts */}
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
