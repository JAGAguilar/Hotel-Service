import React, { useState, useEffect } from 'react';
import { format, parse } from 'date-fns'; // Import parse for date string conversion
import { useNavigate } from 'react-router-dom';
import {
    db,
    collection,
    deleteDoc,
    query,
    where,
    onSnapshot,
    getDocs,
    updateDoc,
    getDoc,
    doc,
    Timestamp // Import Timestamp
} from "../../index.js"; // Adjust path as necessary

import {
    getAllRooms, // Needed for finding replacements
    findAndAssignRoomsForReassignment,
    updateRoomAvailabilityForReassignment,
    // Removed unused imports from reservationReassignments.js if they aren't needed elsewhere
} from "./reservationReassignments.js"; // Adjust the path if necessary


// Helper to convert stored date string back to Date object for comparisons
const parseStoredDate = (dateString) => {
    // Example format: 'yyyy-MM-dd hh:mm a'
    try {
        // Adjust the format string ('yyyy-MM-dd hh:mm a') to match EXACTLY how you store it
        return parse(dateString, 'yyyy-MM-dd hh:mm a', new Date());
    } catch (e) {
        console.error("Error parsing date string:", dateString, e);
        return null; // Handle parsing error
    }
};

// Helper to flatten the assignedRooms structure into a flat list of room numbers (as strings)
const flattenAssignedRooms = (assignedRooms) => {
    if (!assignedRooms) return [];
    // Ensure all elements are treated as strings for consistency
    return Object.values(assignedRooms).flat().filter(num => num !== undefined && num !== null).map(String);
};


function AdminReservations() {
    const navigate = useNavigate();
    const [reservations, setReservations] = useState([]);
    const [selectedReservation, setSelectedReservation] = useState(null);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);

    // --- State for displaying room details (assigned and selected) ---
    const [reservationRoomDetails, setReservationRoomDetails] = useState([]); // Details of rooms currently assigned [{id: '101', ...}, {id: '102', ...}]
    const [selectedRoomDetails, setSelectedRoomDetails] = useState(null); // Details of a single selected room in the Edit modal {id: '101', ...}

    // --- State for Manual Room Replacement ---
    const [selectedRoomToReplace, setSelectedRoomToReplace] = useState(null); // { id: '101', roomType: 'single', ...original details }
    const [availableReplacementRooms, setAvailableReplacementRooms] = useState([]); // [{ id: '105', roomType: 'single', ... }, ...]
    const [isLoadingReplacements, setIsLoadingReplacements] = useState(false);
    // --- End State for Manual Room Replacement ---


    // Function to format timestamps or date strings consistently
    const formatDate = (timestampOrString) => {
        // ...(keep the robust formatDate function from the previous response)...
        if (!timestampOrString) return "Invalid date";
        if (typeof timestampOrString.toDate === 'function') {
            const date = timestampOrString.toDate();
            return isNaN(date) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
        }
        if (typeof timestampOrString === 'object' && timestampOrString !== null && timestampOrString.seconds !== undefined) {
            const date = new Date(timestampOrString.seconds * 1000 + (timestampOrString.nanoseconds || 0) / 1000000);
            return isNaN(date.getTime()) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
        }
        if (typeof timestampOrString === 'string') {
            if (/\d{4}-\d{2}-\d{2} \d{2}:\d{2} [ap]m/i.test(timestampOrString)) {
                return timestampOrString;
            } else {
                try {
                    const date = new Date(timestampOrString);
                    return isNaN(date.getTime()) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
                } catch { return "Invalid date"; }
            }
        }
        if (timestampOrString instanceof Date) {
            return isNaN(timestampOrString.getTime()) ? "Invalid date" : format(timestampOrString, 'yyyy-MM-dd hh:mm a');
        }
        return "Invalid date";
    };


    // Fetch Reservations on mount and listen for updates
    useEffect(() => {
        const ReservationsCollection = collection(db, "availability");

        const unsubscribe = onSnapshot(ReservationsCollection, async (snapshot) => {
            const newReservations = [];
            // ...(keep the logic for fetching/processing reservations from the previous response)...
            for (const docSnapshot of snapshot.docs) {
                const data = docSnapshot.data();
                let userName = "Unknown";

                if (data.name) {
                    userName = data.name;
                } else if (data.email) {
                    const usersRef = collection(db, "users");
                    const q = query(usersRef, where("email", "==", data.email));
                    const querySnapshot = await getDocs(q);
                    if (!querySnapshot.empty) {
                        const userDoc = querySnapshot.docs[0];
                        userName = userDoc.data().name;
                    }
                }

                const assignedRoomNumbersFlat = flattenAssignedRooms(data.assignedRooms);

                newReservations.push({
                    id: docSnapshot.id,
                    assignedRooms: data.assignedRooms || {}, // Store the structured assignedRooms
                    roomNumbersFlat: assignedRoomNumbersFlat, // Derived flat list (strings)
                    active: data.active,
                    email: data.email,
                    checkIn: formatDate(data.checkIn),
                    checkOut: formatDate(data.checkOut),
                    _checkInTimestamp: data.checkIn, // Keep original for querying overlaps
                    _checkOutTimestamp: data.checkOut, // Keep original for querying overlaps
                    userName: userName,
                    checkedIn: data.checkedIn || false,
                    bookedRooms: data.bookedRooms || {},
                });
            }
            newReservations.sort((a, b) => {
                const dateA = parseStoredDate(a.checkIn);
                const dateB = parseStoredDate(b.checkIn);
                return (dateA?.getTime() || 0) - (dateB?.getTime() || 0);
            });
            setReservations(newReservations);

        }, (error) => {
            console.error("Error fetching reservations:", error);
        });

        return () => unsubscribe();
    }, []);

    // Fetch details for a list of room numbers
    const getRoomsByNumbers = async (roomNumbers) => {
        // ...(keep the getRoomsByNumbers function from the previous response)...
        try {
            const stringRoomNumbers = roomNumbers.map(String);
            if (!Array.isArray(stringRoomNumbers) || stringRoomNumbers.length === 0) {
                return [];
            }
            const roomPromises = stringRoomNumbers.map(async (roomNum) => {
                const roomRef = doc(db, "rooms", roomNum);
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

    // Handle clicking a reservation row in the table
    const handleRowClick = async (reservation) => {
        setSelectedReservation(reservation);
        // Fetch details for the rooms assigned to THIS reservation
        const roomsData = await getRoomsByNumbers(reservation.roomNumbersFlat || []);
        setReservationRoomDetails(roomsData); // Set details for modal display
        setViewModalOpen(true);
        setEditModalOpen(false);
        // Clear state from other modals/actions
        setSelectedRoomDetails(null);
        setSelectedRoomToReplace(null);
        setAvailableReplacementRooms([]);
        setIsLoadingReplacements(false);
    }

    // Handle clicking a specific room number *within the Edit Modal* to show its details
    const handleRoomSelection = async (roomNumber) => {
        // Prevent re-fetching if already selected
        if (selectedRoomDetails?.id === String(roomNumber)) {
            setSelectedRoomDetails(null); // Click again to deselect
            return;
        }
        try {
            const roomRef = doc(db, "rooms", String(roomNumber));
            const roomSnap = await getDoc(roomRef);
            if (roomSnap.exists()) {
                setSelectedRoomDetails({ id: roomSnap.id, ...roomSnap.data() });
            } else {
                console.warn(`Room details not found for room number: ${roomNumber}`);
                setSelectedRoomDetails(null);
            }
        } catch (error) {
            console.error("Error fetching room details:", error);
            setSelectedRoomDetails(null);
        }
    };

    // --- Modal Control Functions ---
    const closeViewModal = () => {
        setViewModalOpen(false);
        setSelectedReservation(null);
        setReservationRoomDetails([]); // Clear details when closing
        // Clear other states too
        setSelectedRoomDetails(null);
        setSelectedRoomToReplace(null);
        setAvailableReplacementRooms([]);
    }

    const closeEditModal = () => {
        setEditModalOpen(false);
        setSelectedReservation(null);
        setReservationRoomDetails([]); // Clear details when closing
        // Clear other states too
        setSelectedRoomDetails(null);
        setSelectedRoomToReplace(null);
        setAvailableReplacementRooms([]);
        setIsLoadingReplacements(false);
    }

    const editReservation = (reservation) => {
        // Ensure room details for the *reservation* are loaded before opening edit modal
        const loadDetailsAndOpenEdit = async () => {
            if (!reservationRoomDetails || reservationRoomDetails.length === 0 || selectedReservation?.id !== reservation.id) {
                const roomsData = await getRoomsByNumbers(reservation.roomNumbersFlat || []);
                setReservationRoomDetails(roomsData);
            }
            setSelectedReservation(reservation); // Set selected reservation
            setViewModalOpen(false); // Close view modal if open
            setEditModalOpen(true); // Open edit modal
            // Clear specific edit modal states
            setSelectedRoomDetails(null); // Clear single room detail view
            setSelectedRoomToReplace(null); // Clear room replacement state
            setAvailableReplacementRooms([]);
            setIsLoadingReplacements(false);
        };
        loadDetailsAndOpenEdit();
    }
    // --- End Modal Control ---

    // --- Manual Room Replacement Functions ---
    const handleInitiateReplacement = async (roomToReplace) => {
        // ...(keep the handleInitiateReplacement function from the previous response)...
        console.log("Initiating replacement for room:", roomToReplace);
        if (!selectedReservation) return;

        setSelectedRoomToReplace(roomToReplace);
        setAvailableReplacementRooms([]);
        setIsLoadingReplacements(true);
        setSelectedRoomDetails(null); // Hide single room details view during replacement

        try {
            let checkInTime = selectedReservation._checkInTimestamp;
            let checkOutTime = selectedReservation._checkOutTimestamp;

            if (!checkInTime) {
                const parsedCheckIn = parseStoredDate(selectedReservation.checkIn);
                if (parsedCheckIn) checkInTime = Timestamp.fromDate(parsedCheckIn);
            }
            if (!checkOutTime) {
                const parsedCheckOut = parseStoredDate(selectedReservation.checkOut);
                if (parsedCheckOut) checkOutTime = Timestamp.fromDate(parsedCheckOut);
            }

            if (!checkInTime || !checkOutTime) {
                throw new Error("Could not determine valid check-in/check-out times.");
            }

            // 1. Find all rooms of the same type
            const allRoomsOfTypeQuery = query(collection(db, "rooms"), where("roomType", "==", roomToReplace.roomType));
            const allRoomsOfTypeSnapshot = await getDocs(allRoomsOfTypeQuery);
            const potentialRooms = allRoomsOfTypeSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            // 2. Find conflicting reservations
            const availabilityRef = collection(db, "availability");
            const overlappingQuery = query(
                availabilityRef,
                where("active", "==", true),
                where("checkOut", ">", checkInTime),
            );
            const overlappingSnapshot = await getDocs(overlappingQuery);
            const bookedDuringOverlap = new Set();

            overlappingSnapshot.forEach(docSnapshot => {
                const reservationData = docSnapshot.data();
                const reservationId = docSnapshot.id;
                if (reservationId === selectedReservation.id) return; // Skip self

                const resCheckIn = reservationData.checkIn;
                if (resCheckIn && resCheckIn < checkOutTime) { // Actual overlap
                    const flatRooms = flattenAssignedRooms(reservationData.assignedRooms);
                    flatRooms.forEach(roomNum => bookedDuringOverlap.add(String(roomNum)));
                }
            });

            // 3. Filter potential rooms
            const availableRooms = potentialRooms.filter(room => {
                const roomIdStr = String(room.id);
                return roomIdStr !== String(roomToReplace.id) && !bookedDuringOverlap.has(roomIdStr);
            });

            console.log("Available replacement rooms:", availableRooms);
            setAvailableReplacementRooms(availableRooms);

        } catch (error) {
            console.error("Error fetching available replacement rooms:", error);
            alert(`Failed to find replacement rooms: ${error.message}`);
            setAvailableReplacementRooms([]);
        } finally {
            setIsLoadingReplacements(false);
        }
    };

    const handleConfirmReplacement = async (newRoom) => {
        // ...(keep the handleConfirmReplacement function from the previous response)...
        if (!selectedReservation || !selectedRoomToReplace || !newRoom) {
            alert("Error: Missing information to confirm replacement.");
            return;
        }

        const oldRoomId = String(selectedRoomToReplace.id);
        const newRoomId = String(newRoom.id);
        const roomType = selectedRoomToReplace.roomType;

        console.log(`Confirming replacement: Room ${oldRoomId} with Room ${newRoomId}`);

        // Update assignedRooms structure (DEEP COPY NEEDED)
        const updatedAssignedRooms = JSON.parse(JSON.stringify(selectedReservation.assignedRooms));
        let foundAndReplaced = false;
        if (updatedAssignedRooms[roomType]) {
            const index = updatedAssignedRooms[roomType].findIndex(id => String(id) === oldRoomId);
            if (index !== -1) {
                // Ensure consistency (store as number or string based on how they are stored)
                // Assuming Firestore stores them as numbers, but we use strings internally
                updatedAssignedRooms[roomType][index] = isNaN(Number(newRoomId)) ? newRoomId : Number(newRoomId);
                foundAndReplaced = true;
            }
        }

        if (!foundAndReplaced) {
            console.error("Could not find old room in structure:", oldRoomId, updatedAssignedRooms);
            alert("Error: Could not update reservation structure.");
            return;
        }

        const newFlatRoomNumbers = flattenAssignedRooms(updatedAssignedRooms);

        try {
            // 1. Update reservation doc
            const reservationRef = doc(db, "availability", selectedReservation.id);
            await updateDoc(reservationRef, { assignedRooms: updatedAssignedRooms });
            console.log("Reservation document updated.");

            // 2. Update room availability
            const oldFlatList = selectedReservation.roomNumbersFlat;
            await updateRoomAvailabilityForReassignment(oldFlatList, newFlatRoomNumbers)
            console.log(`Room availability updated.`);

            // 3. Update local state
            const updatedSelectedReservation = {
                ...selectedReservation,
                assignedRooms: updatedAssignedRooms,
                roomNumbersFlat: newFlatRoomNumbers,
            };
            setSelectedReservation(updatedSelectedReservation);

            // Refresh reservation room details list
            const newRoomsDetails = await getRoomsByNumbers(newFlatRoomNumbers);
            setReservationRoomDetails(newRoomsDetails); // Update list displayed

            // 4. Clear replacement state
            setSelectedRoomToReplace(null);
            setAvailableReplacementRooms([]);
            setIsLoadingReplacements(false);
            updateRoomsAvailabilityStatus(newFlatRoomNumbers, true)
            alert(`Room ${oldRoomId} successfully replaced with Room ${newRoomId}.`);

        } catch (error) {
            console.error("Error confirming room replacement:", error);
            alert(`Failed to replace room: ${error.message}`);
        }
    };

    const handleCancelReplacement = () => {
        setSelectedRoomToReplace(null);
        setAvailableReplacementRooms([]);
        setIsLoadingReplacements(false);
    };
    // --- End Manual Room Replacement Functions ---


    // --- Utility and Action Functions (Delete Res, Delete Room, Reassign) ---
    async function updateRoomsAvailabilityStatus(roomNumbers, availableStatus) {
        // ...(keep the updateRoomsAvailabilityStatus function from the previous response)...
        const stringRoomNumbers = roomNumbers.map(String); // Ensure strings
        if (!Array.isArray(stringRoomNumbers) || stringRoomNumbers.length === 0) {
            console.log(`No rooms to update status to ${availableStatus}.`);
            return;
        }
        try {
            const updates = stringRoomNumbers.map(roomNumber => {
                const roomDocRef = doc(db, "rooms", roomNumber);
                return updateDoc(roomDocRef, { available: availableStatus });
            });
            await Promise.all(updates);
            console.log(`Updated availability to ${availableStatus} for rooms: ${stringRoomNumbers.join(', ')}`);
        } catch (error) {
            console.error(`Error updating availability to ${availableStatus} for rooms ${stringRoomNumbers.join(', ')}:`, error);
            throw error;
        }
    }

    const deleteReservation = async (reservationToDelete) => {
        // ...(keep the deleteReservation function logic from the previous response)...
        if (!reservationToDelete?.id) {
            alert("Invalid reservation to delete."); return;
        }
        const confirmDelete = window.confirm(`Delete reservation for ${reservationToDelete.userName}?`);
        if (confirmDelete) {
            try {
                const roomsToUpdate = reservationToDelete.roomNumbersFlat || [];
                if (reservationToDelete.checkedIn && roomsToUpdate.length > 0) {
                    console.log("Making rooms available:", roomsToUpdate);
                    await updateRoomsAvailabilityStatus(roomsToUpdate, true);
                }
                await deleteDoc(doc(db, "availability", reservationToDelete.id));
                alert("Reservation deleted!");
                if (selectedReservation?.id === reservationToDelete.id) {
                    if (editModalOpen) closeEditModal();
                    if (viewModalOpen) closeViewModal();
                }
            } catch (error) {
                console.error("Error deleting reservation:", error);
                alert("Failed to delete reservation. " + error.message);
            }
        }
    }

    const deleteRoom = async (roomNumToDelete) => {
        // ...(keep the deleteRoom function logic from the previous response, ensuring it uses assignedRooms)...
        if (!selectedReservation) { alert("No reservation selected."); return; }
        const roomToDeleteStr = String(roomNumToDelete);

        // DEEP COPY assignedRooms before modification
        const currentAssignedRooms = selectedReservation.assignedRooms || {};
        let updatedAssignedRooms = JSON.parse(JSON.stringify(currentAssignedRooms));
        let roomTypeFound = null;

        for (const roomType in updatedAssignedRooms) {
            const initialLength = updatedAssignedRooms[roomType].length;
            updatedAssignedRooms[roomType] = updatedAssignedRooms[roomType].filter(num => String(num) !== roomToDeleteStr);
            if (updatedAssignedRooms[roomType].length < initialLength) {
                roomTypeFound = roomType;
                // Optional: Remove type if array becomes empty
                // if (updatedAssignedRooms[roomType].length === 0) {
                //    delete updatedAssignedRooms[roomType];
                // }
                break;
            }
        }

        if (!roomTypeFound) {
            alert(`Error: Room ${roomToDeleteStr} not found in assigned rooms structure.`); return;
        }

        const newFlatRoomNumbers = flattenAssignedRooms(updatedAssignedRooms);

        if (newFlatRoomNumbers.length === 0) {
            alert("Cannot delete the last room!"); return;
        }

        const confirmDelete = window.confirm(`Remove Room ${roomToDeleteStr}?`);
        if (!confirmDelete) { return; }

        try {
            const reservationRef = doc(db, "availability", selectedReservation.id);
            await updateDoc(reservationRef, { assignedRooms: updatedAssignedRooms });

            if (selectedReservation.checkedIn) {
                await updateRoomsAvailabilityStatus([roomToDeleteStr], true);
            }
            alert(`Room ${roomToDeleteStr} removed!`);

            // Update local state immediately
            const updatedSelectedReservation = {
                ...selectedReservation,
                assignedRooms: updatedAssignedRooms,
                roomNumbersFlat: newFlatRoomNumbers,
            };
            setSelectedReservation(updatedSelectedReservation);

            // Refresh the list of room details shown in the modal
            const updatedRoomsDetails = await getRoomsByNumbers(newFlatRoomNumbers);
            setReservationRoomDetails(updatedRoomsDetails);

            // Clear single selected room detail if it was the one deleted
            if (selectedRoomDetails?.id === roomToDeleteStr) {
                setSelectedRoomDetails(null);
            }
            // Ensure replacement mode is cancelled if the deleted room was being replaced
            if (selectedRoomToReplace?.id === roomToDeleteStr) {
                handleCancelReplacement();
            }

        } catch (error) {
            console.error("Error removing room:", error);
            alert("Failed to remove room. " + error.message);
        }
    }

    const handleReassignRooms = async () => {
        // ...(keep the handleReassignRooms function logic from the previous response)...
        if (!selectedReservation) { alert("Please select a reservation."); return; }

        let bookedRoomsRequirement = selectedReservation.bookedRooms;
        if (!bookedRoomsRequirement || Object.keys(bookedRoomsRequirement).length === 0) {
            console.warn("bookedRooms empty. Calculating from current assignment.");
            bookedRoomsRequirement = {};
            (reservationRoomDetails || []).forEach(room => { // Use reservationRoomDetails state
                if (room?.roomType) {
                    bookedRoomsRequirement[room.roomType] = (bookedRoomsRequirement[room.roomType] || 0) + 1;
                }
            });
        }
        if (Object.keys(bookedRoomsRequirement).length === 0) {
            alert("Cannot reassign: No room requirements found."); return;
        }

        const oldAssignedRoomNumbersFlat = selectedReservation.roomNumbersFlat || [];
        console.log("Current flat list:", oldAssignedRoomNumbersFlat);

        try {
            const allRooms = await getAllRooms();
            if (allRooms.length === 0) { alert("No rooms found in DB."); return; }

            const assignmentResult = findAndAssignRoomsForReassignment(allRooms, bookedRoomsRequirement);
            if (!assignmentResult.success) {
                alert("Failed to find suitable rooms for reassignment."); return;
            }

            const newAssignedRoomNumbersFlat = assignmentResult.assignedRoomNumbersFlat.map(String);
            const newAssignedRoomsStructured = assignmentResult.assignedRooms;

            const requiredTotal = Object.values(bookedRoomsRequirement).reduce((sum, qty) => sum + qty, 0);
            if (newAssignedRoomNumbersFlat.length !== requiredTotal) {
                alert(`Assignment count mismatch.`); return;
            }

            await updateRoomAvailabilityForReassignment(oldAssignedRoomNumbersFlat, newAssignedRoomNumbersFlat);
            const reservationRef = doc(db, "availability", selectedReservation.id);
            await updateDoc(reservationRef, { assignedRooms: newAssignedRoomsStructured });

            // Update local state
            const updatedSelectedReservation = {
                ...selectedReservation,
                assignedRooms: newAssignedRoomsStructured,
                roomNumbersFlat: newAssignedRoomNumbersFlat,
            };
            setSelectedReservation(updatedSelectedReservation);

            // Refresh details list
            const newRoomsDetails = await getRoomsByNumbers(newAssignedRoomNumbersFlat);
            setReservationRoomDetails(newRoomsDetails);

            // Clear other states
            setSelectedRoomDetails(null);
            handleCancelReplacement(); // Clear replacement state

            alert("Rooms reassigned successfully!");

        } catch (error) {
            console.error("Error during room reassignment:", error);
            alert("Error during reassignment.");
        }
    };
    // --- End Utility and Action Functions ---


    // --- JSX Rendering ---
    return (
        <div className="container mt-5 position-relative'">
            {/* Back Button (Positioned Top Right) */}
            <div className='back-button-container' style={{ position: 'absolute', top: '15px', right: '15px' }}>
                    <button className='back-button' onClick={() => navigate(-1)}>⬅ Back</button>
                </div>
            <div className="card p-4 shadow-sm" style={{ position: 'relative' }}> {/* Added relative positioning */}
                

                <h3 className="text-center mb-4">All Reservations</h3>
                <div className="table-responsive">
                    <table className="table table-bordered table-striped table-hover text-center"> {/* Added table-hover */}
                        <thead className="table-dark"> {/* Changed to table-dark for better contrast */}
                            <tr>
                                <th>User Name</th>
                                <th>Email</th>
                                <th>Check-In</th>
                                <th>Check-Out</th>
                                <th>Assigned Rooms</th>
                                <th>Checked In</th>
                                <th>Active</th>
                                {/* Removed Active column as per original JSX */}
                            </tr>
                        </thead>
                        <tbody>
                            {reservations.map((res) => (
                                <tr key={res.id} onClick={() => handleRowClick(res)} style={{ cursor: "pointer" }}>
                                    <td>{res.userName}</td>
                                    <td>{res.email}</td>
                                    <td>{res.checkIn}</td>
                                    <td>{res.checkOut}</td>
                                    {/* Display the derived flat list */}
                                    <td>{Array.isArray(res.roomNumbersFlat) && res.roomNumbersFlat.length > 0 ? res.roomNumbersFlat.join(", ") : 'N/A'}</td>
                                    <td>{res.checkedIn ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</td>
                                    <td>{res.active ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</td>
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
                        <span className="close-btn" onClick={closeViewModal} style={{ position: 'absolute', top: '10px', right: '15px', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</span>
                        <h4>Reservation Details</h4>
                        <hr />
                        <p><strong>Name:</strong> {selectedReservation.userName}</p>
                        <p><strong>Email:</strong> {selectedReservation.email}</p>
                        <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
                        <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
                        <p><strong>Checked In:</strong> {selectedReservation.checkedIn ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</p>

                        {/* Display derived flat list */}
                        <p><strong>Assigned Rooms:</strong> {Array.isArray(selectedReservation.roomNumbersFlat) && selectedReservation.roomNumbersFlat.length > 0 ? selectedReservation.roomNumbersFlat.join(", ") : 'N/A'}</p>

                        {/* Optional: Display structured list for clarity */}
                        {selectedReservation.assignedRooms && Object.keys(selectedReservation.assignedRooms).length > 0 && (
                            <div>
                                <p><strong>Assigned Rooms (by Type):</strong></p>
                                <ul>
                                    {Object.entries(selectedReservation.assignedRooms).map(([type, rooms]) => (
                                        <li key={type}>{type}: {rooms.join(', ')}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Display original booking requirement */}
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

                        <hr />
                        <div className="text-end"> {/* Align buttons to the right */}
                            <button onClick={closeViewModal} className="btn btn-secondary me-2">Close</button>
                            <button onClick={() => editReservation(selectedReservation)} className="btn btn-primary">Edit</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal Component */}
            {editModalOpen && selectedReservation && (
                <div className="modal-overlay">
                    {/* Increased width potential with modal-lg */}
                    <div className="modal-content modal-lg">
                        <span className="close-btn" onClick={closeEditModal} style={{ position: 'absolute', top: '10px', right: '15px', fontSize: '1.5rem', cursor: 'pointer' }}>&times;</span>
                        <h4>Edit Reservation</h4>
                        <hr />
                        <p><strong>Name:</strong> {selectedReservation.userName}</p>
                        <p><strong>Check-in:</strong> {selectedReservation.checkIn}</p>
                        <p><strong>Check-out:</strong> {selectedReservation.checkOut}</p>
                        <p><strong>Checked In Status:</strong> {selectedReservation.checkedIn ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</p>

                        {/* List of Assigned Room Numbers */}
                        <div>
                            <p><strong>Assigned Rooms:</strong> (Click number to see details, use buttons to manage)</p>
                            {/* Use reservationRoomDetails state for displaying full details */}
                            <div className='room-list mb-3' style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
                                {(reservationRoomDetails || []).length > 0 ? (
                                    reservationRoomDetails.map((room) => (
                                        <div key={room.id} style={{ display: "flex", alignItems: "center", justifyContent: 'space-between', gap: "10px", marginBottom: "10px", paddingBottom: '10px', borderBottom: '1px solid #eee' }}>
                                            {/* Clickable Room Number/Info */}
                                            <span
                                                onClick={() => handleRoomSelection(room.id)} // Use room.id here
                                                style={{ cursor: "pointer", textDecoration: "underline", color: selectedRoomDetails?.id === String(room.id) ? 'blue' : 'inherit' }}
                                                title="Click to view room details"
                                            >
                                                Room {room.id} ({room.roomType})
                                            </span>

                                            {/* Action Buttons */}
                                            <div>
                                                <button
                                                    className="btn btn-sm btn-warning me-2" // Bootstrap classes
                                                    onClick={(e) => { e.stopPropagation(); handleInitiateReplacement(room); }}
                                                    disabled={selectedRoomToReplace !== null} // Disable during another replacement
                                                    title="Replace this room"
                                                >
                                                    Replace
                                                </button>
                                                <button
                                                    className="btn btn-sm btn-danger" // Bootstrap classes
                                                    onClick={(e) => { e.stopPropagation(); deleteRoom(room.id); }} // Use room.id
                                                    disabled={selectedReservation.roomNumbersFlat.length <= 1 || selectedRoomToReplace !== null} // Disable if last room or during replacement
                                                    title={selectedReservation.roomNumbersFlat.length <= 1 ? "Cannot remove last room" : "Remove this room"}
                                                >
                                                    Remove <i className="bi bi-trash"></i> {/* Optional: Bootstrap Icon */}
                                                </button>
                                            </div>

                                            {/* --- Section for Replacing THIS specific room --- */}
                                            {selectedRoomToReplace?.id === room.id && (
                                                <div className="alert alert-info mt-2 w-100" style={{ marginLeft: '0px' }}> {/* Adjusted styling */}
                                                    <h5>Replacing Room {selectedRoomToReplace.id} ({selectedRoomToReplace.roomType})</h5>
                                                    {isLoadingReplacements ? (
                                                        <p>Loading available replacements...</p>
                                                    ) : (
                                                        availableReplacementRooms.length > 0 ? (
                                                            <div>
                                                                <p>Select a replacement:</p>
                                                                <ul className="list-group" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                                                                    {availableReplacementRooms.map(replaceRoom => (
                                                                        <li key={replaceRoom.id} className="list-group-item d-flex justify-content-between align-items-center">
                                                                            Room {replaceRoom.id} ({replaceRoom.roomType})
                                                                            <button
                                                                                className="btn btn-sm btn-success"
                                                                                onClick={() => handleConfirmReplacement(replaceRoom)}
                                                                            >
                                                                                Select
                                                                            </button>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        ) : (
                                                            <p className="text-warning">No suitable replacement rooms found.</p>
                                                        )
                                                    )}
                                                    <button onClick={handleCancelReplacement} className="btn btn-sm btn-secondary mt-2">Cancel Replacement</button>
                                                </div>
                                            )}
                                            {/* --- End Section for Replacing THIS specific room --- */}
                                        </div>
                                    ))
                                ) : <p>No rooms assigned.</p>}
                            </div>
                        </div>

                        {/* Display selected room details */}
                        {selectedRoomDetails && !selectedRoomToReplace && ( // Only show if not in replacement mode
                            <div className="card bg-light p-3 my-3"> {/* Bootstrap card style */}
                                <h5>Room {selectedRoomDetails.id} Details:</h5>
                                <p><strong>Type:</strong> {selectedRoomDetails.roomType}</p>
                                {/* Add other details as needed */}
                                <p><strong>Beds:</strong> {selectedRoomDetails.beds}</p>
                                <p><strong>Description:</strong> {selectedRoomDetails.description || 'N/A'}</p>
                                <p><strong>Availability:</strong> {selectedRoomDetails.available ? "Technically Available" : "Occupied/Reserved"}</p>
                                {/* <p><strong>Accessibility:</strong> {selectedRoomDetails.accessibility ? "Yes" : "No"}</p> */}
                                {/* <p><strong>Smoking:</strong> {selectedRoomDetails.smoking ? "Yes" : "No"}</p> */}
                            </div>
                        )}

                        <hr />

                        {/* Auto Assign Rooms Button */}
                        <div className="my-3">
                            <button
                                onClick={handleReassignRooms}
                                className="btn btn-success me-2"
                                disabled={selectedRoomToReplace !== null} // Disable during manual replacement
                                title="Automatically find and assign the best fit rooms based on original booking requirements."
                            >
                                Auto Re-assign Rooms
                            </button>
                            <small className="text-muted">Attempts to fulfill original booking request ({Object.entries(selectedReservation.bookedRooms || {}).map(([t, q]) => `${q}x ${t}`).join(', ') || 'N/A'}). May change all rooms.</small>
                        </div>

                        <hr />
                        {/* Bottom Buttons */}
                        <div className="text-end">
                            <button onClick={closeEditModal} className="btn btn-secondary me-2">Close</button>
                            <button onClick={() => deleteReservation(selectedReservation)} className="btn btn-danger">Delete Reservation</button>
                        </div>

                    </div>
                </div>
            )}

            {/* Styles using <style jsx> - Adapt or move to a CSS file */}
            <style jsx>{`
            .back-button-container {
            position: absolute;
            top: 20px;
            right: 20px;
            z-index: 1000;
        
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
        background-color: #ff6a3c;
        color: #fff;
        transform: translateY(-1px);
        box-shadow: 0 4px 1px rgba(0, 0, 0, 0.2);
      }
        .table {
          width: 100%;
        border-collapse: collapse;
        margin-bottom: 20px;
        font-size: 14px;
        background-color: #fff;
        border-radius: 8px;
        overflow: hidden;
    }

        .table th, .table td {
          padding: 12px 15px;
        border: 1px solid #ddd;
        text-align: left;
        vertical-align: middle;
    }
        .table th {
          background-color:rgb(24, 18, 114);
        color: #fff;
        font-weight: 600;
        text-align: center;
    }
         .table tbody tr:hover {
          background-color:rgb(183, 227, 235) !important;
          cursor: pointer;
          transition: background-color 0.2s ease;
    } 

        .table-striped tbody tr:nth-child(odd) {
          background-color: #f9f9f9;
    }
        .table-striped tbody tr:nth-child(even) {
          background-color:rgb(208, 218, 233);
    }
          .table-responsive {
          overflow-x: auto;
        -webkit-overflow-scrolling: touch;
    }

        .table-header th {
          text - align: center;
    }
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: rgba(0, 0, 0, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1050; /* Ensure it's above other content */
                }
                .modal-content {
                    background: white;
                    padding: 25px;
                    border-radius: 8px;
                    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
                    max-height: 90vh; /* Limit height */
                    overflow-y: auto; /* Allow scrolling */
                    position: relative; /* Needed for absolute positioning of close button */
                    min-width: 500px; /* Minimum width */
                }
                .modal-content.modal-lg {
                    min-width: 700px; /* Wider modal */
                }
                .room-list { /* Style for the scrollable room list in edit modal */
                     border: 1px solid #dee2e6;
                     border-radius: .25rem;
                     padding: 1rem;
                     background-color: #f8f9fa;
                }
                /* Add any other specific styles needed */
                .table-hover tbody tr:hover {
                    background-color: #f1f1f1; /* Example hover color */
                }
             `}</style>
        </div>
    );
}

export default AdminReservations;