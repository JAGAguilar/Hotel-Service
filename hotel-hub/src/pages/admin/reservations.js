import React, { useState } from 'react';
import { format } from 'date-fns';
import { db, collection,  onSnapshot } from "../../index.js";//index.js is our config file


function Admin() {

    /* Make room for search criteria */
  const [ searchTerm, setSearchTerm] = useState([]); // storing the search input
  const [reservations, setReservations] = useState(''); // storing and setting the reservation list based on criteria

  /*Function to convert Firebase Timestamp to Date used to format chekin and chek out*/
  const formatDate = (timestamp) => {
    if (!timestamp) {
      return "Invalid date"; // Fallback if no timestamp
    }
    // Convert Firebase Timestamp to JavaScript Date
    const date = new Date(timestamp.seconds * 1000); // Convert seconds to milliseconds
    if (isNaN(date)) {
      return "Invalid date"; // Fallback if the date is invalid
    }
    return format(date, 'yyyy-MM-dd hh:mm a'); // Custom format
  };
  const ReservationsCollection = collection(db, "availability") // table configuration that updates with changes to data
  onSnapshot(ReservationsCollection, (snapshot) => {
    const tableBody = document.getElementById("table-body")
    tableBody.innerHTML = ""

    snapshot.forEach((doc) => {
      const data = doc.data()
      const row = document.createElement("tr")

      console.log("Room Number")
      row.innerHTML = `
          <td>${data.roomNumber}</td> <!-- Assuming roomNumber is already an integer -->
          <td>${data.active}</td>
          <td>${data.email}</td>
          <td>${formatDate(data.checkIn)}</td>
          <td>${formatDate(data.checkOut)}</td>
          `
      tableBody.appendChild(row)
    })
  })



  return (
    <div className="container mt-5">
      <div className="card p-4 shadow-sm">
        <h3 className="text-center mb-3">All Reservations</h3>
        <div className="table-responsive">
          <table className="table table-bordered table-striped text-center">
            <thead className="table-header">
              <tr>
                <th>Room Number(s)</th>
                <th>Active</th>
                <th>Email</th>
                <th>Checkin</th>
                <th>Check out</th>
              </tr>
            </thead>
            <tbody id="table-body">
              {/* Table rows will be injected here */}
            </tbody>
          </table>
        </div>
      </div>
      {/* Inline Styles */}
      <style>
        {`
          /* Basic Table Styling */
          .table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
          }

          .table th,
          .table td {
            padding: 12px 15px;
            border: 1px solid #ddd;
            text-align: left;
          }

          .table th {
            background-color: #007bff;
            color: #fff;
            font-weight: bold;
            text-align: center;
          }

          /* Hover effect for rows */
          .table tbody tr:hover {
            background-color: #f1f1f1;
          }

          /* Striped rows */
          .table-striped tbody tr:nth-child(odd) {
            background-color: #f9f9f9;
          }

          /* Add responsiveness for small screens */
          .table-responsive {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }

          /* Center the table header text */
          .table-header th {
            text-align: center;
          }

          /* Optional: Styling for the card container */
          .card {
            border-radius: 10px;
            background-color: #fff;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
          }

          /* Padding for the card */
          .card.p-4 {
            padding: 20px;
          }

          .text-center {
            text-align: center;
          }
        `}
      </style>
    </div>
  );
   
}

export default Admin;
