import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { db, collection, onSnapshot } from "../../index.js"; // index.js is your config file

function Admin() {
  const [reservations, setReservations] = useState([]);

  // Format checkIn and checkOut as readable dates
  const formatDate = (timestamp) => {
    if (!timestamp) {
      return "Invalid date"; // Fallback if no timestamp
    }
    const date = new Date(timestamp.seconds * 1000); // Convert seconds to milliseconds
    if (isNaN(date)) {
      return "Invalid date"; // Fallback if the date is invalid
    }
    return format(date, 'yyyy-MM-dd hh:mm a'); // Custom format
  };

  // Set up Firestore listener to get reservation data in real-time
  useEffect(() => {
    const ReservationsCollection = collection(db, "availability");
    const unsubscribe = onSnapshot(ReservationsCollection, (snapshot) => {
      const reservationsData = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,  // To uniquely identify each reservation
          roomNumber: data.roomNumber,
          active: data.active,
          email: data.email,
          checkIn: data.checkIn,
          checkOut: data.checkOut,
        };
      });
      setReservations(reservationsData); // Set the reservations state
    });

    // Cleanup function to unsubscribe from snapshot listener when component unmounts
    return () => unsubscribe();
  }, []); // Empty dependency array ensures this runs only once when the component mounts

  return (
    <div className="container mt-5">
      <div className="card p-4 shadow-sm">
        <h3 className="text-center mb-3">All Reservations</h3>
        <div className="table-responsive">
          <table className="table table-bordered table-striped text-center">
            <thead className="table-header">
              <tr>
                <th>Room Number</th>
                <th>Active</th>
                <th>Email</th>
                <th>Checkin</th>
                <th>Check out</th>
              </tr>
            </thead>
            <tbody>
              {/* Render table rows dynamically from state */}
              {reservations.map((reservation) => (
                <tr key={reservation.id}>
                  <td>{reservation.roomNumber}</td>
                  <td>{reservation.active ? "Yes" : "No"}</td>
                  <td>{reservation.email}</td>
                  <td>{formatDate(reservation.checkIn)}</td>
                  <td>{formatDate(reservation.checkOut)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inline Styles */}
      <style>
        {`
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

          .table tbody tr:hover {
            background-color: #f1f1f1;
          }

          .table-striped tbody tr:nth-child(odd) {
            background-color: #f9f9f9;
          }

          .table-responsive {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }

          .table-header th {
            text-align: center;
          }

          .card {
            border-radius: 10px;
            background-color: #fff;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
          }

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
