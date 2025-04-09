import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc, getDoc, doc } from "../../index.js";

function AdminReservations() {
  const navigate = useNavigate();
  const [reservations, setReservations] = useState([]); // Store the current state reservations 
  const [selectedReservation, setSelectedReservation] = useState(null); //storing the selected reservations
  const [viewModalOpen, setViewModalOpen] = useState(false);//using a modal as a popup to display for the selected reservation
  const [reservationRoomDetails, setReservationRoomDetails] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);//using a modal as a popup to edit for the selected reservation
  const [selectedRoomDetails, setSelectedRoomDetails] = useState(null);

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

    return () => unsubscribe(); //  Cleanup function to prevent duplicates
  }, []);

  const handleRowClick = async (reservation) => {
    console.log("Clicked reservation:", reservation);
    setSelectedReservation(reservation);
    /* grab the details of all the rooms in reservation*/
    const roomsData = await getRoomsByNumbers(reservation.roomNumbers);
    console.log("Rooms details:", roomsData);
    setReservationRoomDetails(roomsData);
    console.log("Rooms details:", reservationRoomDetails);
    setViewModalOpen(true);
    setEditModalOpen(false);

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

  const handleRoomSelection = async (roomNum) => {
    /* find the room object in the existing reservationRoomDetails array */
    const room = reservationRoomDetails.find(room => room.id.toString() === roomNum.toString())

    if (room) {
      setSelectedRoomDetails(room);
    } else {
      setSelectedRoomDetails(null);
      console.error("Room not found in reservation details");
    }
  };


  const closeViewModal = () => { /* when close, reset selected reservation and hide modal */
    setViewModalOpen(false);
    setSelectedReservation(null);
    setEditModalOpen(false);
  }
  const closeEditModal = () => { /* when close, reset selected reservation and hide modal */
    setEditModalOpen(false);
    setViewModalOpen(true);
  }
  const editReservation = (reservation) => {
    /* now i need to grab the roomtypes of  */
    setViewModalOpen(false);
    setSelectedReservation(reservation);
    setEditModalOpen(true);

  }
  const deleteReservation = async (reservation) => {
    /* Delete Entire Reservation*/
    if (!reservation?.id) return;

    /* pop up to confirm detetion */
    const confirmDelete = window.confirm(
      `Are you sure you want to delete the reservation for ${reservation.userName}?`
    );

    if (confirmDelete) {
      try {
        await deleteDoc(doc(db, "availability", reservation.id)); // Delete reservation
        alert("Reservation deleted successfully!");

        // Remove it from state after deletion
        setReservations((prevReservations) =>
          prevReservations.filter((res) => res.id !== reservation.id)
        );

        setEditModalOpen(false); // Close the edit modal if open
        setViewModalOpen(false);
      } catch (error) {
        console.error("Error deleting reservation:", error);
        alert("Failed to delete reservation.");
      }
    }
  }

  const deleteRoom = async (roomNum) => {

    const room = reservationRoomDetails.find(r => r.id === roomNum);
    /* Remove 1 room from the reservation */
    if (!selectedReservation || !room) return;

    /* pop up to confirm detetion */
    const confirmDelete = window.confirm(
      `Are you sure you want to remove Room ${room.id} from this reservation?`
    );

    if (confirmDelete) {
      try {

        /* remove room number from selected reservation rooms list */
        const updatedRooms = selectedReservation.roomNumbers.filter(
          (roomNum) => roomNum !== room.id
        );

        if (updatedRooms.length === 0) { /* If trying to remove only room in reservation */
          alert("A reservation must have at least one room!");
          return;
        }

        /* find the reservation in firestore*/
        const reservationRef = doc(db, "availability", selectedReservation.id);

        /* update reservation in firestore with updated rooms list */
        await updateDoc(reservationRef, { roomNumbers: updatedRooms });

        alert(`Room ${room.id} removed successfully!`);

        /* Now update the local state of selelected reservation and reservation room details */

        setSelectedReservation((prev) => ({
          ...prev,
          roomNumbers: updatedRooms,
        }));

        setReservationRoomDetails((prevRooms) =>
          prevRooms.filter((r) => r.id !== room.id)
        );

      } catch (error) {
        console.error("Error removing room:", error);
        alert("Failed to remove the room.");

      }
    }
  }

  return (
    <div className="container mt-5">
      <div className="card p-4 shadow-sm">
        {/** Back Button*/}
      <div className='back-button-container'>
      <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
      </div>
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
      {/* View Modal Component */}
      {viewModalOpen && selectedReservation && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>Reservation Details</h4>
            <p><strong>Name:</strong> {selectedReservation.userName}</p>
            <p><strong>Rooms:</strong> {Array.isArray(selectedReservation.roomNumbers) ? selectedReservation.roomNumbers.join(", ") : selectedReservation.roomNumber}</p>
            <p><strong>Active:</strong> {selectedReservation.active ? "Yes" : "No"}</p>
            <p><strong>Email:</strong> {selectedReservation.email}</p>
            <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
            <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
            <button onClick={closeViewModal} className="close-btn">Close</button>
            <button onClick={() => editReservation(selectedReservation)} className="edit-btn">Edit</button>
          </div>
        </div>

      )}
      {/* Ediy Modal Component */}
      {editModalOpen && selectedReservation && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h4>Reservation Details</h4>
            <p><strong>Name:</strong> {selectedReservation.userName}</p>
            {/* List of Room Numebers (Clickable) */}
            <div className='room-list'></div>
            <p><strong>Rooms:</strong>
              {Array.isArray(selectedReservation.roomNumbers)
                ? selectedReservation.roomNumbers.map((num, index) => (
                  <span key={index} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <><button
                      key={index}
                      className="room-button"
                      onClick={() => handleRoomSelection(num)}
                      style={{ cursor: "pointer", color: "blue", textDecoration: "underline" }}
                    >
                      {num}
                    </button>
                      <button className="remove-room-button" onClick={() => deleteRoom(num)}>❌ </button></>
                  </span>
                )) : selectedReservation.roomNumber}</p>
            {/* Display selected room details */}
            {selectedRoomDetails && (
              <div className="room-details-card">
                <h5>Room {selectedRoomDetails.id} Details:</h5>
                <p><strong>Type:</strong> {selectedRoomDetails.roomType}</p>
                <p><strong>Accessibility:</strong> {selectedRoomDetails.accessibility ? "Yes" : "No"}</p>
                <p><strong>Smoking:</strong> {selectedRoomDetails.smoking ? "Yes" : "No"}</p>
              </div>
            )}
            <p><strong>Active:</strong> {selectedReservation.active ? "Yes" : "No"}</p>
            <p><strong>Email:</strong> {selectedReservation.email}</p>
            <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
            <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
            <button onClick={closeEditModal} className="close-btn">Back</button>
            <button onClick={() => deleteReservation(selectedReservation)} className="delete-btn">Delete Reservation</button>

          </div>
        </div>

      )}

      <style>
        {`

        .back-button-container {
        position: absolute;
        top: 20px;
        right: 20px;
      }

      .back-button {
        padding: 10px 20px;
        background-color: #ff7f50;
        color: #fff;
        font-size: 14px;
        font-weight: 500;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
      }

      .back-button:hover {
        background-color: #e0e0e0;
        color: #000;
        box-shadow: 0 3px 7px rgba(0, 0, 0, 0.15);
      }

    .room-list {
      margin-bottom: 10px;
  }

  .room-button {
  display: block;
  width: 100%;
  padding: 8px;
  margin: 5px 0;
  border: 1px solid #007bff;
  background: #f8f9fa;
  color: #007bff;
  border-radius: 5px;
  text-align: center;
  cursor: pointer;
}
  .remove-room-button {
  backgroundColor: "red",
            color: "white",
            border: "none",
            padding: "5px",
            cursor: "pointer",
            borderRadius: "5px"
  }

.room-button.selected {
  background: #007bff;
  color: white;
}
.room-details-card {
  margin-top: 15px;
  padding: 15px;
  border-radius: 8px;
  background: #f1f1f1;
  border-left: 5px solid rgb(0, 255, 136);
}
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
          .delete-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background:rgb(255, 0, 0);
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
          }  
          .edit-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background:rgb(11, 179, 81);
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

export default AdminReservations;
