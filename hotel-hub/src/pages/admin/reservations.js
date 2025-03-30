import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, query, where, onSnapshot, getDocs, getDoc, doc } from "../../index.js";

function Admin() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState([]); // Store the current state reservations 
  const [selectedReservation, setSelectedReservation] = useState(null); //storing the selected reservations
  const [modalOpen, setModalOpen] = useState(false);//using a modal as a popup to display for the selected reservation
  const [reservationRoomDetails, setReservationRoomDetails] = useState(null);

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
          roomNumbers: data.roomNumbers,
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

  const handleRowClick = async (reservation) => {
    console.log("Clicked reservation:", reservation);
    setSelectedReservation(reservation);
    // Get the room objects by id from firestore.
    const roomsData = await getRoomsByNumbers(reservation.roomNumbers);
    console.log("Rooms details:", roomsData);

    setModalOpen(true);
    /* grab the details of all the rooms in reservation*/
  };

  const getRoomsByNumbers = async (roomNumbers) => {
    try {
      if (!Array.isArray(roomNumbers) || roomNumbers.length === 0) {
        console.error("Invalid room numbers:", roomNumbers);
        return [];
      }

      // Fetch all rooms in parallel
      const roomPromises = roomNumbers.map(async (roomNum) => {
        const roomRef = doc(db, "rooms", roomNum.toString());
        const roomSnap = await getDoc(roomRef);
        return roomSnap.exists() ? { id: roomNum, ...roomSnap.data() } : null;
      });

      const rooms = await Promise.all(roomPromises);
      return rooms.filter(room => room !== null); // Remove null values if any room is not found

    } catch (error) {
      console.error("Error fetching rooms:", error);
      return [];
    }
  };



  const closeModal = () => { /* when close, reset selected reservation and hide modal */
    setModalOpen(false);
    setSelectedReservation(null);
  }
  const editReservation = (reservation) => {
    /* now i need to grab the roomtypes of  */
  }

  return (
    <div className="container mt-5">
      <div className="card p-4 shadow-sm">
        {/** Back Button*/}
        <button className='btn btn-secondary fixed-top-left' onClick={() => navigate('/postloginadmin')}>  ⬅Back </button>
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
                <tr key={res.id} onClick={() => handleRowClick(res)} style={{ cursor: "pointer" }}>
                  <td>{Array.isArray(res.roomNumbers) ? res.roomNumbers.join(", ") : res.roomNumber}</td>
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
      {/* Modal Component */}
      {modalOpen && selectedReservation && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>Reservation Details</h4>
            <p><strong>Name:</strong> {selectedReservation.userName}</p>
            <p><strong>Rooms:</strong> {Array.isArray(selectedReservation.roomNumbers) ? selectedReservation.roomNumbers.join(", ") : selectedReservation.roomNumber}</p>
            <p><strong>Active:</strong> {selectedReservation.active ? "Yes" : "No"}</p>
            <p><strong>Email:</strong> {selectedReservation.email}</p>
            <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
            <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
            <button onClick={closeModal} className="close-btn">Close</button>
            <button>Edit</button>
          </div>
        </div>
      )}
      <style>
        {`

    .fixed-top-left {
      position: fixed;
      top: 20px;
      left: 120px;
      z-index: 1000;
      background-color:rgb(255, 51, 0);
      color: #fff;
      border: none;
      border-radius: 5px;
  }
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
          background-color:rgb(111, 171, 175) !important;
          cursor: pointer;
    }

        .table-striped tbody tr:nth-child(odd) {
          background-color: #f9f9f9;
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
       .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          }
            .modal-content {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
          }

          .close-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
          }  
            .close-btn:hover {
            background: #0056b3;
          }  
        `}

      </style>


    </div>
  );
}

export default Admin;
