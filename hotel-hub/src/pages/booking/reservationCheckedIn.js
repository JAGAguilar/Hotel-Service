import { db, collection, getDoc, query, where, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QRCode from "react-qr-code";

function ReservationCheckedIn() {
    const { reservationId } = useParams(); // Get ID from the URL
    const [reservation, setReservation] = useState(null);
    const [loading, setLoading] = useState(null);
    const [keyModalOpen, setKeyModalOpen] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const navigate = useNavigate();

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
    };

    if (loading) return <p>Loading reservation details...</p>;
    if (!reservation) return <p>Reservation not found.</p>;

    const QRCodeDisplay = ({ reservationId, roomNumber }) => {
        if (!reservationId || !roomNumber) return null;

        const token = `${reservationId}-${roomNumber}`;
        return (
            <div style={{ background: 'white', padding: '1rem', width: 'fit-content' }}>
                <QRCode value={token} />
                <p style={{ marginTop: '0.5rem', fontSize: '0.9rem' }}></p>
            </div>
        );
    };

    return (
        <div>

            <div className="checkin-wrapper">
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
                </div>
                <h1>You're all checked in!</h1>
                <p><strong>Reservation ID:</strong> {reservationId}</p>
                <p><strong>Name:</strong> {reservation.name}</p>
                <p><strong>Check Out Date:</strong> {new Date(reservation.checkOut.toDate()).toLocaleDateString()}</p>

                <h3>Assigned Rooms</h3>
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
                                                onClick={() => handleRoomKey(roomNumber)}
                                                className="key-btn"
                                            >🗝️</button>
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
                            <button
                                className='close-btn'
                                onClick={() => setKeyModalOpen(false)}
                                style={{ marginTop: '1rem' }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}

                <style>
                    {`
.checkin-wrapper {
  position: relative;
  background-color: #F5E5D6;
  padding: 2rem 2.5rem;
  border-radius: 16px;
  margin: 2rem auto;
  width: fit-content;
  max-width: 90vw;
  text-align: left;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border: 1px solid #e0cfc0;
}

.checkin-wrapper h1 {
  font-size: 2rem;
  color: #4a3b2f;
  margin-bottom: 1rem;
  border-bottom: 2px solid #d4b49b;
  padding-bottom: 0.5rem;
}

.checkin-wrapper p {
  margin: 0.5rem 0;
  font-size: 1rem;
  color: #333;
}

.checkin-wrapper h3 {
  font-size: 1.3rem;
  color: #3a2e24;
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
  border-bottom: 1px solid #ccb09a;
  padding-bottom: 0.3rem;
}
  .back-button-container {
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 1000;
        
}
        .back-button {
        padding: 10px 20px;
        background-color: #6d4c41;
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
        background-color: #8d6e63;
        color: #fff;
        transform: translateY(-1px);
        box-shadow: 0 4px 1px rgba(0, 0, 0, 0.2);
      }
.room-type-group {
  margin-bottom: 2rem; /* Space between different room types */
}
  .room-type-group strong {
  display: block;
  margin-bottom: 1rem; /* Space between the room label and the card */
  font-size: 1rem;
  color: #3a2e24;
}

.room-card {
 display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  background-color: #d4edda;       /* light green background */
  color: #155724;                  /* dark green text */
  border: 1px solid #c3e6cb;       /* matching green border */
  border-radius: 12px;
  padding: 0.6rem 1rem;
  min-width: 150px;
  font-weight: 500;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}

.room-card:hover {
  transform: translateY(-2px);
}

.key-btn {
  background-color: #6d4c41;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 0.6rem 0.6rem;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s ease;
}

.key-btn:hover {
  background-color: #8d6e63;
  transform: scale(1.05);
}

.close-btn {
  margin-top: 15px;
  padding: 8px 16px;
  background: #4b6584;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.close-btn:hover {
  background: #34495e;
}

.modal-content {
  background: #fff;
  padding: 30px;
  border-radius: 12px;
  width: 320px;
  max-width: 90%;
  text-align: left;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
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
                `}
                </style>
            </div>
        </div>
    );
}

export default ReservationCheckedIn;
