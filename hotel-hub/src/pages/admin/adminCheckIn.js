import { db, collection, getDoc, getDocs, query, where, Timestamp, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

function AdminCheckIn() {
    const navigate= useNavigate();
    const [reservations, setReservationList] = useState(null);
    const [filteredReservations, setFilteredReservations] = useState(null);


    /* get all reservations for within 24 hours of current time */

    return (
        <div className='container mt-5'>
            <div className='card p-4 shadow-sm'>
                {/** Back Button*/}
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
                </div><div>HI CHeck IN</div>
            </div>
        </div>)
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