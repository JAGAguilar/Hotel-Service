import { db, collection, getDoc, query, where, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid'
import QRCode from "react-qr-code";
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
        setSelectedRoom(roomNumber);
        setKeyModalOpen(true);

    }

    if (loading) return <p>Loading reservation details...</p>;
    if (!reservation) return <p>Reservation not found.</p>;

    const QRCodeDisplay = ({ reservationId, roomNumber }) => {
        if (!reservationId || !roomNumber) return null;

        const token = `${reservationId}-${roomNumber}`; // simple token
        return (
            <div style={{ background: 'white', padding: '1rem', width: 'fit-content' }}>
                <QRCode value={token} />
                <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}>

                </p>
            </div>
        );
    };



    return (
        <div>
            <h1>You're all checked in!</h1>
            <p><strong>Reservation ID:</strong> {reservationId}</p>
            <p><strong>Name:</strong> {reservation.name}</p>
            <p><strong>Check Out Date </strong> {new Date(reservation.checkOut.toDate()).toLocaleDateString()}</p>

            <h3> Assigned Rooms</h3>
            {reservation.assignedRooms ? (
                <div className="room-type-section">
                    {Object.entries(reservation.assignedRooms).map(([roomType, roomList]) => (
                        <div key={roomType} className="room-type-group">
                            <strong>{roomType}:</strong>
                            <div className="room-list">
                                {roomList.map((roomNumber) => (
                                    <div key={roomNumber} className="room-card">
                                        <span>Room {roomNumber}</span>
                                        <button
                                            onClick={() => handleRoomKey(roomNumber)} className="key-btn">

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
            {/* QR Key Modal */}
            {keyModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2 className="modal-title">Room Key for {selectedRoom}</h2>
                        <QRCodeDisplay reservationId={reservationId} roomNumber={selectedRoom} />
                        <button className='close-btn' onClick={() => setKeyModalOpen(false)} style={{ marginTop: '1rem' }}>
                            Close
                        </button>
                    </div>
                </div>
            )}

            <style>
                {`
                .modal-title {
            font-size: 1.25rem;
            font-weight: 600;
            margin-bottom: 20px;
            color: #111827;
          }
            .room-type-section {
                 margin-top: 1rem;
            }

.room-type-group {
  margin-bottom: 1.5rem;
}
            
.room-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
 .room-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  min-width: 120px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
} 
  .room-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 0.5rem 0.75rem;
  min-width: 120px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
.key-btn {
  background: none;
  border: none;
  padding: 0;
  font-size: 1.2rem;
  cursor: pointer;
  line-height: 1;
  color: inherit;
}

.key-btn:focus {
  outline: none;
}

.key-btn:hover {
  transform: scale(1.2);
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
                `}
            </style>
        </div>
    );
}

export default ReservationCheckedIn;