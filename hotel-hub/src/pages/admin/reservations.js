import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { db, collection, query, where, onSnapshot, getDocs } from "../../index.js";

function Admin() {
  const [reservations, setReservations] = useState([]); // Store the current state reservations 

  // Function to format timestamps
  const formatDate = (timestamp) => {
    if (!timestamp) return "Invalid date";
    const date = new Date(timestamp.seconds * 1000);
    return isNaN(date) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
  };

  useEffect(() => {
    const ReservationsCollection = collection(db, "availability");

    // Use onSnapshot and store the unsubscribe function
    const unsubscribe = onSnapshot(ReservationsCollection, async (snapshot) => {
      const newReservations = [];

      for (const doc of snapshot.docs) {
        const data = doc.data();

        let userName = "Unknown"; /* Setting user name variable*/

        if (data.name) { // if the name is present in the reservatoins data
          userName = data.name;
        } else { // else 
          // Get the user by email from firestore. To be replaced once names are included in fields of availability
          const usersRef = collection(db, "users");
          const q = query(usersRef, where("email", "==", data.email));
          const querySnapshot = await getDocs(q);


          if (!querySnapshot.empty) {
            const userDoc = querySnapshot.docs[0];
            userName = userDoc.data().name;
          }

        }

        console.log("Active:", data.active)

        newReservations.push({
          id: doc.id,
          roomNumber: data.roomNumber,
          active: data.active,
          email: data.email,
          checkIn: formatDate(data.checkIn),
          checkOut: formatDate(data.checkOut),
          userName: userName
        });
      }
      // Sort reservations by check-in date (most recent/upcoming first)
      newReservations.sort((a, b) => 
        new Date(a.checkIn) - new Date(b.checkIn)
      );
      setReservations(newReservations); // Update the reservationss
    });

    return () => unsubscribe(); // ✅ Cleanup function to prevent duplicates
  }, []);

  const handleRowClick = (reservation) => {
    console.log("Clicked reservation:", reservation);
    alert(`Reservation Details: \nName: ${reservation.userName}\nRoom: ${reservation.roomNumber}\nCheck-in: ${reservation.checkIn}`);
    // Optionally navigate or open a modal
  };

  return (
    <div className="container mt-5">
      <div className="card p-4 shadow-sm">
        <h3 className="text-center mb-3">All Reservations</h3>
        <div className="table-responsive">
          <table className="table table-bordered table-striped text-center">
            <thead className="table-header">
              <tr >
                <th>Room Number(s)</th>
                <th>Active</th>
                <th>Name</th>
                <th>Email</th>
                <th>Check-in</th>
                <th>Check-out</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((res) => (
                <tr key={res.id} onClick={()=> handleRowClick(res) } style={{cursor: "pointer"}}>
                  <td>{Array.isArray(res.roomNumber) ? res.roomNumber.join(", ") : res.roomNumber}</td>
                  <td>{res.active ? "Yes" : "No"}</td>
                  <td>{res.userName}</td>
                  <td>{res.email}</td>
                  <td>{res.checkIn}</td>
                  <td>{res.checkOut}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <style>
        {`
    .table {
          width: 100%;
        border-collapse: collapse;
        margin-bottom: 20px;
    }

        .table th, .table td {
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
          background - color: #f1f1f1;
    }

        .table-striped tbody tr:nth-child(odd) {
          background - color: #f9f9f9;
    }

        .table-responsive {
          overflow - x: auto;
        -webkit-overflow-scrolling: touch;
    }

        .table-header th {
          text - align: center;
    }

        .card {
          border - radius: 10px;
        background-color: #fff;
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
    }

        .card.p-4 {
          padding: 20px;
    }

        .text-center {
          text - align: center;
    }
        `}

      </style>


    </div>
  );
}

export default Admin;
