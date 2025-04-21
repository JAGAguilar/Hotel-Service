import { db, collection, getDoc, query, where, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid'
import QRCode from 'qrcode.react'

function ReservationCheckedIn() {
    const { reservationId } = useParams(); /* Get ID from the url; */
    const [reservation, setReservation] = useState(null);
    const [loading, setLoading] = useState(null);
    const [keyModalOpen, setKeyModalOpen] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState(null);

    useEffect(() => {
        async function fetchReservation() {
            try {
                const reservationRef = doc(db, "availability", reservationId.trim());
                const reservationSnapshot = await getDoc(reservationRef);

                if (!reservationSnapshot.exists()) {
                    alert('No reservation found for that code');
                } else {
                    setReservation(reservationSnapshot.data());
                    console.log("Fetched reservation", reservationSnapshot.data());
                }
            } catch (error) {
                console.error("Error fetching reservation:", error);
            }
        }
        fetchReservation();
    }, [reservationId]);

    const handleRoomKey = (roomNumber) => {
        console.log(`Generating room key for room ${roomNumber}`);

    }

    if (loading) return <p>Loading reservation details...</p>;
    if (!reservation) return <p>Reservation not found.</p>;



    return (
        <div>
            <h1>You're all checked in!</h1>
            <p><strong>Reservation ID:</strong> {reservationId}</p>
            <p><strong>Name:</strong> {reservation.name}</p>
            <p><strong>Check Out Date </strong> {new Date(reservation.checkOut.toDate()).toLocaleDateString()}</p>

            <h3> Assigned Rooms</h3>
            {reservation.assignedRooms ? (
                <div>
                    {Object.entries(reservation.assignedRooms).map(([roomType, roomList]) => (
                        <div key={roomType} style={{ marginBottom: '1rem' }}>
                            <strong>{roomType}:</strong>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                                {roomList.map((roomNumber) => (
                                    <div key={roomNumber} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                        <span>Room {roomNumber}</span>
                                        <button
                                            onClick={() => handleRoomKey(roomNumber)}
                                            style={{ padding: '0.3rem 0.75rem', fontSize: '0.9rem', cursor: 'pointer' }}
                                        >
                                            🗝️
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p>No rooms assigned.</p>
            )}
            {/* You can show assignedRooms info here using params */}
        </div>
    );
}

export default ReservationCheckedIn;