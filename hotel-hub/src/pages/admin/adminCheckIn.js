import { db, collection, getDocs, query, where, onSnapshot } from "../../index.js";
import React, { useState, useEffect } from 'react';
import { format, parse } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { reservationCheckIn } from '../booking/checkIn'


function AdminCheckIn() {
    const navigate = useNavigate();
    const [reservations, setReservationList] = useState(null);
    const [filteredReservations, setFilteredReservations] = useState(null);
    const [selectedReservation, setSelectedReservation] = useState(null);
    const [resModalOpen, setResModalOpen] = useState(false);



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
    const handleCheckIn = async (reservation) => {
        const reservationId = reservation.id;
        console.log("Check In button pressed for this reservation", reservation.id);
        const success = await reservationCheckIn(reservationId);

        if (success) {
            alert("Check-in Successful");
            // navigate(`/reservation-checkedIn/${reservationId}`);
        } else {
            alert("Check-in failed. Please try again.");
        }
    }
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

    const getReservations = () => {

    }


    useEffect(() => {
    const fetchReservations = async () => {
        try {
            const ReservationsCollection = collection(db, "availability");
            const snapshot = await getDocs(ReservationsCollection);

            const newReservations = [];
            const nearbyCheckIns = [];

            for (const docSnapshot of snapshot.docs) {
                const data = docSnapshot.data();
                let userName = "Unknown";

                if (data.name) {
                    userName = data.name;
                } else {
                    const usersRef = collection(db, "users");
                    const q = query(usersRef, where("email", "==", data.email));
                    const querySnapshot = await getDocs(q);
                    if (!querySnapshot.empty) {
                        const userDoc = querySnapshot.docs[0];
                        userName = userDoc.data().name;
                    }
                }

                const assignedRoomNumbersFlat = flattenAssignedRooms(data.assignedRooms);
                if (!data.checkedIn && data.active === true) {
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
                    const checkInDate = data.checkIn?.toDate?.() || new Date(data.checkIn?.seconds * 1000);
                    const now = new Date();
                    const twelveHoursBefore = new Date(now.getTime() - 12 * 60 * 60 * 1000);
                    const twelveHoursAfter = new Date(now.getTime() + 12 * 60 * 60 * 1000);


                    /* chec if the par */
                    if (checkInDate >= twelveHoursBefore && checkInDate <= twelveHoursAfter) {

                        nearbyCheckIns.push({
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
                }
            }
            newReservations.sort((a, b) => {
                const dateA = parseStoredDate(a.checkIn);
                const dateB = parseStoredDate(b.checkIn);
                return (dateA?.getTime() || 0) - (dateB?.getTime() || 0);
            });
            setReservationList(newReservations);
            setFilteredReservations(nearbyCheckIns);
            console.log("Nearby checkins", nearbyCheckIns);
            /* get all reservations for within 24 hours of current time */


        } catch (error) {
            console.error("Error fetching  reservations:", error);
        

        }
    };

    fetchReservations();
 }, []);
    //     const ReservationsCollection = collection(db, "availability");
    //     const unsubscribe = onSnapshot(ReservationsCollection, async (snapshot) => {
    //         const newReservations = [];
    //         const nearbyCheckIns = [];
    //         for (const docSnapshot of snapshot.docs) {
    //             const data = docSnapshot.data();
    //             let userName = "Unknown";

    //             if (data.name) {
    //                 userName = data.name;
    //             } else {
    //                 const usersRef = collection(db, "users");
    //                 const q = query(usersRef, where("email", "==", data.email));
    //                 const querySnapshot = await getDocs(q);
    //                 if (!querySnapshot.empty) {
    //                     const userDoc = querySnapshot.docs[0];
    //                     userName = userDoc.data().name;
    //                 }
    //             }

    //             const assignedRoomNumbersFlat = flattenAssignedRooms(data.assignedRooms);
    //             if (!data.checkedIn && data.active === true) {
    //                 newReservations.push({
    //                     id: docSnapshot.id,
    //                     assignedRooms: data.assignedRooms || {}, // Store the structured assignedRooms
    //                     roomNumbersFlat: assignedRoomNumbersFlat, // Derived flat list (strings)
    //                     active: data.active,
    //                     email: data.email,
    //                     checkIn: formatDate(data.checkIn),
    //                     checkOut: formatDate(data.checkOut),
    //                     _checkInTimestamp: data.checkIn, // Keep original for querying overlaps
    //                     _checkOutTimestamp: data.checkOut, // Keep original for querying overlaps
    //                     userName: userName,
    //                     checkedIn: data.checkedIn || false,
    //                     bookedRooms: data.bookedRooms || {},
    //                 });
    //                 const checkInDate = data.checkIn?.toDate?.() || new Date(data.checkIn?.seconds * 1000);
    //                 const now = new Date();
    //                 const twelveHoursBefore = new Date(now.getTime() - 12 * 60 * 60 * 1000);
    //                 const twelveHoursAfter = new Date(now.getTime() + 12 * 60 * 60 * 1000);


    //                 /* chec if the par */
    //                 if (checkInDate >= twelveHoursBefore && checkInDate <= twelveHoursAfter) {

    //                     nearbyCheckIns.push({
    //                         id: docSnapshot.id,
    //                         assignedRooms: data.assignedRooms || {}, // Store the structured assignedRooms
    //                         roomNumbersFlat: assignedRoomNumbersFlat, // Derived flat list (strings)
    //                         active: data.active,
    //                         email: data.email,
    //                         checkIn: formatDate(data.checkIn),
    //                         checkOut: formatDate(data.checkOut),
    //                         _checkInTimestamp: data.checkIn, // Keep original for querying overlaps
    //                         _checkOutTimestamp: data.checkOut, // Keep original for querying overlaps
    //                         userName: userName,
    //                         checkedIn: data.checkedIn || false,
    //                         bookedRooms: data.bookedRooms || {},
    //                     });
    //                 }
    //             }
    //         }
    //         newReservations.sort((a, b) => {
    //             const dateA = parseStoredDate(a.checkIn);
    //             const dateB = parseStoredDate(b.checkIn);
    //             return (dateA?.getTime() || 0) - (dateB?.getTime() || 0);
    //         });
    //         setReservationList(newReservations);
    //         setFilteredReservations(nearbyCheckIns);
    //         console.log("Nearby checkins", nearbyCheckIns);
    //         /* get all reservations for within 24 hours of current time */
    //     });
    //     return () => unsubscribe();
    // })

    return (
        <div className='container mt-5 position-relative'>
            {/** Back Button*/}
            <div className='back-button-container'>
                <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
            </div>
            <div className='card p-4 shadow-sm'>

                <h2>Check In!</h2>
                {/*View Room Section */}

                {filteredReservations && filteredReservations.length > 0 ? (
                    <div className="container mt-4">
                        <div className="card p--4 shadow-sm">
                            <h3 className="text-center mb-3"> Reservations</h3>
                            <div className='table-responsive'>
                                <table className="table table-bordered table-striped text-center">
                                    <thead className='table-header'>
                                        <tr>
                                            <th>ID</th>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Check-In</th>
                                            <th>Check-Out</th>
                                            <th>Booked Rooms</th>

                                        </tr>
                                    </thead>
                                    <tbody>

                                        {filteredReservations.map((res) => (
                                            <tr key={res.id} onClick={() => setSelectedReservation(res)} style={{ cursor: "pointer" }}>
                                                <td>{res.id}</td>
                                                <td>{res.userName}</td>
                                                <td>{res.email}</td>
                                                <td>{res.checkIn}</td>
                                                <td>{res.checkOut}</td>
                                                <td>
                                                    {Object.entries(res.bookedRooms).map(([roomType, quantity]) => (
                                                        <div key={roomType}>

                                                            {roomType = roomType.split(" ").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}: {quantity}
                                                        </div>
                                                    ))}

                                                </td>
                                            </tr>
                                        )


                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {/* Selected Reservatoin Modal */}
                            {selectedReservation && (
                                <div className="modal-overlay" onClick={() => setSelectedReservation(null)}>
                                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                                        <h4>Reservation Details</h4>
                                        <p><strong>ID:</strong> {selectedReservation.id}</p>
                                        <p><strong>Name:</strong> {selectedReservation.userName}</p>
                                        <p><strong>Email:</strong> {selectedReservation.email}</p>
                                        <p><strong>Check-In:</strong> {selectedReservation.checkIn}</p>
                                        <p><strong>Check-Out:</strong> {selectedReservation.checkOut}</p>
                                        <p><strong>Booked Rooms:</strong></p>
                                        <ul>
                                            {Object.entries(selectedReservation.bookedRooms).map(([roomType, qty]) => (
                                                <li key={roomType}>{roomType}: {qty}</li>
                                            ))}
                                        </ul>
                                        <button className="close-btn" onClick={() => setSelectedReservation(null)}>Close</button>
                                        <button className='check-btn' onClick={() => handleCheckIn(selectedReservation)}> Check In</button>
                                    </div>
                                </div>
                            )}


                        </div>

                    </div>
                ) : (
                    <p className="text-muted">No check-ins found within the past or next 12 hours.</p>
                )}

            </div>
            <style>
                {`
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
            padding: 30px;
            border-radius: 12px;
            width: 300px;
            max-width: 90%;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
            text-align: left;
          }
          .modal-title {
            font-size: 1.25rem;
            font-weight: 600;
            margin-bottom: 20px;
            color: #111827;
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
        background-color: rgb(15, 143, 68);
    }
    .check-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background:rgb(9, 109, 51);
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
          } 
    .check-btn:hover {
        background-color: #666;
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
          background-color:rgb(9, 109, 51);
        color: #fff;
        font-weight: 600;
        text-align: center;
    }
         .table tbody tr:hover {
          background-color: #b7d1eb !important;
          cursor: pointer;
          transition: background-color 0.2s ease;
    } 

        .table-striped tbody tr:nth-child(odd) {
          background-color: #f9f9f9;
    }
        .table-striped tbody tr:nth-child(even) {
          background-color:rgb(200, 219, 204);
    }
          .table-responsive {
          overflow-x: auto;
        -webkit-overflow-scrolling: touch;
    }

        .table-header th {
          text - align: center;
    }
            `}
            </style>
        </div >)
}
export default AdminCheckIn;

/* useEffect(() => {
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
    }, []); */