import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc, getDoc, doc } from "../../index.js";

import {
    getAllRooms, // Needed for reassignment
    findAndAssignRoomsForReassignment, // Needed for reassignment logic
    updateRoomAvailabilityForReassignment // Needed for updating room documents after changes
} from "./reservationReassignments.js"; // Adjust the path if necessary


const flattenAssignedRooms = (assignedRooms) => {
    if (!assignedRooms) return [];
    return Object.values(assignedRooms).flat().filter(num => num !== undefined && num !== null);
};


function AdminReservations() {
    const navigate = useNavigate();
    const [reservations, setReservations] = useState([]);
    const [selectedReservation, setSelectedReservation] = useState(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [reservationRoomDetails, setReservationRoomDetails] = useState(null); // Details of rooms currently assigned
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedRoomDetails, setSelectedRoomDetails] = useState(null); // Details of a single selected room

    // Function to format timestamps
    const formatDate = (timestamp) => {
        if (!timestamp) return "Invalid date";
         // Check if it's a Firestore Timestamp object
        if (typeof timestamp.toDate === 'function') {
             const date = timestamp.toDate();
             return isNaN(date) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
        }
        // If it's already a Date object or seconds/nanoseconds structure
        const date = new Date(timestamp.seconds * 1000 + (timestamp.nanoseconds || 0) / 1000000);
        return isNaN(date.getTime()) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
    };


    useEffect(() => {
        const ReservationsCollection = collection(db, "availability");

        // Listen for real-time updates
        const unsubscribe = onSnapshot(ReservationsCollection, async (snapshot) => {
            const newReservations = [];

            for (const doc of snapshot.docs) {
                const data = doc.data();

                let userName = "Unknown";

                if (data.name) {
                    userName = data.name;
                } else if (data.email) {
                     // Only query if email exists
                    const usersRef = collection(db, "users");
                    const q = query(usersRef, where("email", "==", data.email));
                    const querySnapshot = await getDocs(q); // Await inside loop is generally okay with onSnapshot

                    if (!querySnapshot.empty) {
                        const userDoc = querySnapshot.docs[0];
                        userName = userDoc.data().name;
                    }
                }

                 // Get the flat list of room numbers from assignedRooms for display and usage
                 const assignedRoomNumbersFlat = flattenAssignedRooms(data.assignedRooms);


                newReservations.push({
                    id: doc.id,
                    // Remove top-level roomNumbers from state storage
                    assignedRooms: data.assignedRooms || {}, // Store the structured assignedRooms
                    // Keep a derived flat list in state for easy access where needed
                    roomNumbersFlat: assignedRoomNumbersFlat, // This is the derived list

                    active: data.active,
                    email: data.email,
                    checkIn: formatDate(data.checkIn),
                    checkOut: formatDate(data.checkOut),
                    userName: userName,
                    checkedIn: data.checkedIn || false,
                    bookedRooms: data.bookedRooms || {}, // Original booking requirements
                });
            }
            // Sort reservations by check-in date
            newReservations.sort((a, b) =>
                new Date(a.checkIn) - new Date(b.checkIn)
            );
            setReservations(newReservations);
        }, (error) => {
            console.error("Error fetching reservations:", error);
            // Handle error
        });

        return () => unsubscribe(); // Cleanup on component unmount
    }, []);

    const handleRowClick = async (reservation) => {
        console.log("Clicked reservation:", reservation);
        setSelectedReservation(reservation);

        // Fetch details using the derived flat list of room numbers
        const roomsData = await getRoomsByNumbers(reservation.roomNumbersFlat || []);
        console.log("Rooms details for reservation:", roomsData);
        setReservationRoomDetails(roomsData);
        setViewModalOpen(true);
        setEditModalOpen(false);
         setSelectedRoomDetails(null);
    };

    const getRoomsByNumbers = async (roomNumbers) => {
        try {
            if (!Array.isArray(roomNumbers) || roomNumbers.length === 0) {
                console.log("No room numbers provided to fetch details.");
                return [];
            }

            // Fetch rooms by their numbers (document IDs)
            const roomPromises = roomNumbers.map(async (roomNum) => {
                const roomRef = doc(db, "rooms", String(roomNum));
                const roomSnap = await getDoc(roomRef);
                return roomSnap.exists() ? { id: roomSnap.id, ...roomSnap.data() } : null;
            });

            const rooms = await Promise.all(roomPromises);
            return rooms.filter(room => room !== null);

        } catch (error) {
            console.error("Error fetching rooms by numbers:", error);
            return [];
        }
    };

    const handleRoomSelection = (roomNum) => {
        // Find the room in the already fetched reservationRoomDetails
        const room = reservationRoomDetails.find(room => String(room.id) === String(roomNum));

        if (room) {
            setSelectedRoomDetails(room);
        } else {
            setSelectedRoomDetails(null);
            console.error(`Room ${roomNum} not found in current reservation details state.`);
        }
    };


    const closeViewModal = () => {
        setViewModalOpen(false);
        setSelectedReservation(null);
        setReservationRoomDetails(null);
         setSelectedRoomDetails(null);
    }

    const closeEditModal = () => {
        setEditModalOpen(false);
        setSelectedReservation(null);
        setReservationRoomDetails(null);
         setSelectedRoomDetails(null);
    }

    const editReservation = (reservation) => {
        setSelectedReservation(reservation); // The state already has assignedRooms and the derived flat list
        // reservationRoomDetails should already be loaded from handleRowClick
        setViewModalOpen(false);
        setEditModalOpen(true);
         setSelectedRoomDetails(null);
    }

    const deleteReservation = async (reservation) => {
        if (!reservation?.id) {
            alert("Invalid reservation to delete.");
            return;
        }

        const confirmDelete = window.confirm(
            `Are you sure you want to permanently delete the reservation for ${reservation.userName}? This action cannot be undone.`
        );

        if (confirmDelete) {
            try {
                // Before deleting the reservation, if it was checked in, make the rooms available
                // Use the derived flat list from the state
                if (reservation.checkedIn && Array.isArray(reservation.roomNumbersFlat)) {
                     console.log("Reservation was checked in. Making rooms available:", reservation.roomNumbersFlat);
                    await updateRoomAvailabilityForReassignment(reservation.roomNumbersFlat, []); // Pass empty array as new rooms
                }

                await deleteDoc(doc(db, "availability", reservation.id));
                alert("Reservation deleted successfully!");

                // onSnapshot listener will update the main list
                 if (selectedReservation?.id === reservation.id) {
                     closeEditModal();
                 }

            } catch (error) {
                console.error("Error deleting reservation:", error);
                alert("Failed to delete reservation. " + error.message);
            }
        }
    }

    const deleteRoom = async (roomNumToDelete) => {
        if (!selectedReservation || !reservationRoomDetails) {
            alert("No reservation selected or room details loaded.");
            return;
        }

        const roomToDeleteNumber = String(roomNumToDelete);

        // Find the room type this room belongs to in the assignedRooms structure
        const currentAssignedRooms = selectedReservation.assignedRooms || {};
        let roomTypeFound = null;
        let updatedAssignedRooms = { ...currentAssignedRooms }; // Create a mutable copy for updating

        // Iterate through assignedRooms structure to find the room and remove it
        for (const roomType in updatedAssignedRooms) {
            if (updatedAssignedRooms.hasOwnProperty(roomType)) {
                const roomIndex = updatedAssignedRooms[roomType].findIndex(num => String(num) === roomToDeleteNumber);
                if (roomIndex !== -1) {
                    // Found the room number in this roomType array, remove it
                    updatedAssignedRooms[roomType] = updatedAssignedRooms[roomType].filter(num => String(num) !== roomToDeleteNumber);
                    roomTypeFound = roomType; // Store the type for potential later use (e.g., removing empty types)
                    break; // Room found and removed from the structure, exit loop
                }
            }
        }

        if (!roomTypeFound) {
             alert(`Error: Room ${roomNumToDelete} not found in the assigned rooms structure for this reservation.`);
             console.error(`Room ${roomNumToDelete} not found in assignedRooms structure for reservation ${selectedReservation.id}`);
            return;
        }

         // Decide if you want to remove the room type key if the array is now empty
         // if (updatedAssignedRooms[roomTypeFound].length === 0) {
         //      delete updatedAssignedRooms[roomTypeFound];
         //      console.log(`Removed room type "${roomTypeFound}" from assignedRooms as it is now empty.`);
         // }


        // Get the NEW flat list of room numbers from the updated structured object
        const newFlatRoomNumbers = flattenAssignedRooms(updatedAssignedRooms);


        if (newFlatRoomNumbers.length === 0) {
            alert("A reservation must have at least one room!");
             // Revert local state changes if the check fails
             // This is tricky; relying on Firestore update via onSnapshot is safer
             // For immediate visual feedback, you might update state then revert on error
             // Let's rely on Firestore update for final truth, but prevent the DB update
            console.warn("Deletion would result in 0 rooms. Preventing update.");
            return; // Stop the process if no rooms would remain
        }

         // Confirmation dialog *after* checking it's not the last room
         const confirmDelete = window.confirm(
            `Are you sure you want to remove Room ${roomToDeleteNumber} from this reservation?`
        );

         if (!confirmDelete) {
             console.log("Room removal cancelled.");
             return; // Stop if user cancels
         }


        try {
            const reservationRef = doc(db, "availability", selectedReservation.id);

            // Update reservation in firestore with the UPDATED assignedRooms object
            // We are NOT updating a separate 'roomNumbers' field
            await updateDoc(reservationRef, { assignedRooms: updatedAssignedRooms });


            // If the reservation was checked in, mark the removed room as available
            if (selectedReservation.checkedIn) {
                console.log(`Reservation is checked in. Marking room ${roomToDeleteNumber} as available.`);
                const roomDocRef = doc(db, "rooms", roomToDeleteNumber); // Room ID is the doc ID
                await updateDoc(roomDocRef, { available: true });
                console.log(`Marked room ${roomToDeleteNumber} as available after removal.`);
            }


            alert(`Room ${roomToDeleteNumber} removed successfully!`);

            // State update will be handled by the onSnapshot listener after Firestore update.
            // For immediate feedback in the modal:
             const updatedRoomsDetails = await getRoomsByNumbers(newFlatRoomNumbers);
             setReservationRoomDetails(updatedRoomsDetails);
             setSelectedRoomDetails(null); // Clear single room details

             // Update the selectedReservation state manually for immediate UI update
             setSelectedReservation(prev => ({
                 ...prev,
                 assignedRooms: updatedAssignedRooms,
                 roomNumbersFlat: newFlatRoomNumbers, // Update the derived flat list in state
             }));


        } catch (error) {
            console.error("Error removing room:", error);
            alert("Failed to remove the room. " + error.message);
        }
    }

     // Function to handle the auto room assignment
     const handleReassignRooms = async () => {
         if (!selectedReservation || !reservationRoomDetails) {
             alert("Please select a reservation first.");
             return;
         }

         // Determine the required room types and quantities from the original booking (bookedRooms)
         let bookedRoomsRequirement = selectedReservation.bookedRooms;

         // Fallback: If bookedRooms is missing or empty, calculate from current assigned rooms (as a last resort)
         // This might not accurately reflect the *original* booking if rooms were previously manually changed/deleted.
         if (!bookedRoomsRequirement || Object.keys(bookedRoomsRequirement).length === 0 || Object.values(bookedRoomsRequirement).reduce((sum, qty) => sum + qty, 0) === 0) {
             console.warn("bookedRooms not found or empty on reservation. Calculating requirement from current assigned rooms details.");
             bookedRoomsRequirement = {};
             if (Array.isArray(reservationRoomDetails)) {
                 reservationRoomDetails.forEach(room => {
                     if (room?.roomType) {
                         bookedRoomsRequirement[room.roomType] = (bookedRoomsRequirement[room.roomType] || 0) + 1;
                     }
                 });
             }
         }

         console.log("Calculated room requirement:", bookedRoomsRequirement);

         if (Object.keys(bookedRoomsRequirement).length === 0 || Object.values(bookedRoomsRequirement).reduce((sum, qty) => sum + qty, 0) === 0) {
             alert("Cannot reassign rooms: No room type information or quantity specified for this reservation.");
             return;
         }

         // Get the current assigned room numbers (using the derived flat list from state)
         const oldAssignedRoomNumbersFlat = selectedReservation.roomNumbersFlat || [];
         console.log("Current assigned rooms (flat list):", oldAssignedRoomNumbersFlat);


         try {
             // 1. Get all rooms (available and unavailable)
             const allRooms = await getAllRooms();
             if (allRooms.length === 0) {
                 alert("No rooms found in the database.");
                 return;
             }

             // 2. Find and assign new rooms based on requirement using the utility function
             // This function uses ALL rooms to find the best assignment based on the requirement
             const assignmentResult = findAndAssignRoomsForReassignment(allRooms, bookedRoomsRequirement);

             if (!assignmentResult.success) {
                 alert("Failed to assign rooms for all requested types/quantities. Not enough suitable rooms found.");
                 console.error("Assignment process failed:", assignmentResult);
                 // Optionally show which types/quantities failed
                 return;
             }

             const newAssignedRoomNumbersFlat = assignmentResult.assignedRoomNumbersFlat;
             const newAssignedRoomsStructured = assignmentResult.assignedRooms;

             // Verify the total count of rooms assigned matches the requirement total
             const requiredTotal = Object.values(bookedRoomsRequirement).reduce((sum, qty) => sum + qty, 0);
              if (newAssignedRoomNumbersFlat.length !== requiredTotal) {
                   // This check is also inside findAndAssignRoomsForReassignment, but double-check
                   alert(`Assignment process could not find the correct number of rooms. Required: ${requiredTotal}, Found: ${newAssignedRoomNumbersFlat.length}. Please try manual assignment.`);
                   console.error(`Total assigned rooms mismatch. Required: ${requiredTotal}, Assigned: ${newAssignedRoomNumbersFlat.length}`);
                   // You might want to revert availability changes here if a partial assignment happened before this check
                   // For now, assuming findAndAssignRoomsForReassignment returns success:false if counts don't match
                   return;
              }


             // 3. Update availability in 'rooms' collection
             // Use the utility function that compares old vs new flat lists
             await updateRoomAvailabilityForReassignment(oldAssignedRoomNumbersFlat, newAssignedRoomNumbersFlat);
             console.log("Room availability updated in Firestore.");

             // 4. Update the reservation in 'availability' collection
             const reservationRef = doc(db, "availability", selectedReservation.id);
             await updateDoc(reservationRef, {
                 // IMPORTANT: Update the assignedRooms structure field
                 assignedRooms: newAssignedRoomsStructured,
                 // DO NOT update or use a separate top-level 'roomNumbers' field
                 // Keep other fields like checkedIn, bookedRooms as they were
             });
             console.log("Reservation document updated in Firestore with new assignedRooms structure.");


             // 5. Update local state to reflect changes immediately in the modal
             // Update the assignedRooms structure and the derived flat list in state
             setSelectedReservation(prev => ({
                 ...prev,
                 assignedRooms: newAssignedRoomsStructured,
                 roomNumbersFlat: newAssignedRoomNumbersFlat, // Update derived flat list in state
                 // Ensure other relevant fields are carried over
                 checkedIn: prev.checkedIn,
                 bookedRooms: prev.bookedRooms,
             }));

             // Refetch details for the new rooms to update the modal display
             const newRoomsDetails = await getRoomsByNumbers(newAssignedRoomNumbersFlat);
             setReservationRoomDetails(newRoomsDetails);
             setSelectedRoomDetails(null); // Clear single room selection

             alert("Rooms reassigned successfully!");

         } catch (error) {
             console.error("Error during room reassignment process:", error);
             alert("An error occurred during room reassignment.");
         }
     };


    return (
        <div className="container mt-5">
            <div className="card p-4 shadow-sm">
                {/** Back Button*/}
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}> ⬅Back </button>
                </div>
                <h3 className="text-center mb-3">All Reservations</h3>
                <div className="table-responsive">
                    <table className="table table-bordered table-striped text-center">
                        <thead className="table-header">
                            <tr >
                                {/* Display the derived flat list */}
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
                                    {/* Display the derived flat list from state */}
                                    <td>{Array.isArray(res.roomNumbersFlat) && res.roomNumbersFlat.length > 0 ? res.roomNumbersFlat.join(", ") : 'N/A'}</td>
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
                         {/* Display the derived flat list from state */}
                        <p><strong>Assigned Rooms:</strong> {Array.isArray(selectedReservation.roomNumbersFlat) && selectedReservation.roomNumbersFlat.length > 0 ? selectedReservation.roomNumbersFlat.join(", ") : 'N/A'}</p>
                         {/* Optional: Display assignedRooms structured */}
                         {/* {selectedReservation.assignedRooms && Object.keys(selectedReservation.assignedRooms).length > 0 && (
                             <div>
                                 <p><strong>Assigned Rooms (Structured):</strong></p>
                                 <ul>
                                     {Object.entries(selectedReservation.assignedRooms).map(([type, rooms]) => (
                                         <li key={type}>{type}: {rooms.join(', ')}</li>
                                     ))}
                                 </ul>
                             </div>
                         )} */}
                        <p><strong>Active:</strong> {selectedReservation.active ? "Yes" : "No"}</p>
                        <p><strong>Checked In:</strong> {selectedReservation.checkedIn ? "Yes" : "No"}</p>
                        <p><strong>Email:</strong> {selectedReservation.email}</p>
                        <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
                        <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
                         {/* Display bookedRooms requirement */}
                         {selectedReservation.bookedRooms && Object.keys(selectedReservation.bookedRooms).length > 0 && (
                            <div>
                                <p><strong>Original Booking Request:</strong></p>
                                <ul>
                                    {Object.entries(selectedReservation.bookedRooms).map(([type, quantity]) => (
                                        <li key={type}>{quantity} x {type}</li>
                                    ))}
                                </ul>
                            </div>
                         )}

                        <button onClick={closeViewModal} className="close-btn">Close</button>
                        <button onClick={() => editReservation(selectedReservation)} className="edit-btn">Edit</button>
                    </div>
                </div>

            )}
            {/* Edit Modal Component */}
            {editModalOpen && selectedReservation && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h4>Edit Reservation</h4>
                        <p><strong>Name:</strong> {selectedReservation.userName}</p>

                        {/* List of Assigned Room Numbers (Clickable, with remove button) */}
                        <div>
                            <p><strong>Assigned Rooms:</strong></p>
                            <div className='room-list'>
                                {/* Use the derived flat list from state for display */}
                                {Array.isArray(selectedReservation.roomNumbersFlat) && selectedReservation.roomNumbersFlat.length > 0 ? (
                                    selectedReservation.roomNumbersFlat.map((num) => (
                                        <span key={num} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "5px" }}>
                                            <button
                                                className="room-button"
                                                onClick={() => handleRoomSelection(num)}
                                                style={{ cursor: "pointer", color: selectedRoomDetails?.id === String(num) ? 'white' : "blue", textDecoration: "underline", backgroundColor: selectedRoomDetails?.id === String(num) ? '#007bff' : 'white' }}
                                            >
                                                Room {num}
                                            </button>
                                             {/* Add remove button - disabled if only one room left (check flat list length) */}
                                            <button
                                                className="remove-room-button"
                                                onClick={() => deleteRoom(num)}
                                                 disabled={selectedReservation.roomNumbersFlat.length <= 1} // Disable if only one room
                                                 title={selectedReservation.roomNumbersFlat.length <= 1 ? "Cannot remove the last room" : "Remove this room"}
                                            >
                                                ❌
                                            </button>
                                        </span>
                                    ))
                                ) : <p>No rooms assigned.</p>}
                            </div>
                        </div>

                        {/* Display selected room details */}
                        {selectedRoomDetails && (
                            <div className="room-details-card">
                                <h5>Room {selectedRoomDetails.id} Details:</h5>
                                <p><strong>Type:</strong> {selectedRoomDetails.roomType}</p>
                                <p><strong>Availability:</strong> {selectedRoomDetails.available ? "Available" : "Occupied"}</p>
                                <p><strong>Accessibility:</strong> {selectedRoomDetails.accessibility ? "Yes" : "No"}</p>
                                <p><strong>Smoking:</strong> {selectedRoomDetails.smoking ? "Yes" : "No"}</p>
                            </div>
                        )}

                         {/* Auto Assign Rooms Button */}
                         <button onClick={handleReassignRooms} className="reassign-btn">Auto Assign Rooms (Closest)</button>


                        <p><strong>Active:</strong> {selectedReservation.active ? "Yes" : "No"}</p>
                        <p><strong>Checked In:</strong> {selectedReservation.checkedIn ? "Yes" : "No"}</p>
                        <p><strong>Email:</strong> {selectedReservation.email}</p>
                        <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
                        <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>

                         {/* Display bookedRooms requirement */}
                         {selectedReservation.bookedRooms && Object.keys(selectedReservation.bookedRooms).length > 0 && (
                            <div>
                                <p><strong>Original Booking Request:</strong></p>
                                <ul>
                                    {Object.entries(selectedReservation.bookedRooms).map(([type, quantity]) => (
                                        <li key={type}>{quantity} x {type}</li>
                                    ))}
                                </ul>
                            </div>
                         )}

                        <button onClick={closeEditModal} className="back-btn">Back</button>
                        <button onClick={() => deleteReservation(selectedReservation)} className="delete-btn">Delete Reservation</button>

                    </div>
                </div>

            )}

            {/* Styles remain the same */}
            <style jsx>{`
                /* ... (Your existing styles) ... */

                .back-button-container { position: absolute; top: 20px; right: 20px; }
                .back-button { /* ... styles ... */ }
                .back-button:hover { /* ... styles ... */ }

                .room-list { margin-bottom: 10px; max-height: 150px; overflow-y: auto; padding-right: 10px; }
                .room-button { /* ... styles ... */ flex-grow: 1; text-decoration: underline; }
                 .room-button:hover { background: #e0e0e0; }
                .remove-room-button { /* ... styles ... */ }
                .remove-room-button:hover:not(:disabled) { background-color: #c82333; }
                 .remove-room-button:disabled { opacity: 0.5; cursor: not-allowed; }
                .room-details-card { /* ... styles ... */ }
                .reassign-btn { /* ... styles ... */ }
                .reassign-btn:hover { background-color: #218838; }
                .fixed-top-left { /* ... styles ... */ }
                .table { /* ... styles ... */ }
                .table th, .table td { /* ... styles ... */ }
                .table th { /* ... styles ... */ }
                .table tbody tr:hover { /* ... styles ... */ }
                .table-striped tbody tr:nth-child(odd) { /* ... styles ... */ }
                .table-responsive { /* ... styles ... */ }
                .table-header th { /* ... styles ... */ }
                .card { /* ... styles ... */ }
                .card.p-4 { /* ... styles ... */ }
                .text-center { /* ... styles ... */ }
                .modal-overlay { /* ... styles ... */ }
                .modal-content { /* ... styles ... */ }
                .close-btn, .back-btn { /* ... styles ... */ }
                .close-btn:hover, .back-btn:hover { background: #5a6268; }
                .delete-btn { /* ... styles ... */ }
                .delete-btn:hover { background:#c82333; }
                .edit-btn { /* ... styles ... */ }
                .edit-btn:hover { background:#218838; }

            `}</style>


        </div>
    );
}

export default AdminReservations;