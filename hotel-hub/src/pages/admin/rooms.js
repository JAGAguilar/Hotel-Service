import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, setDoc, updateDoc, getDoc, doc } from "../../index.js";

function AdminRooms() {
    const navigate = useNavigate();

    const [roomsList, setRoomsList] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState([]);
    const [roomModalOpen, setRoomModalOpen] = useState(false);
    const [filteredRoomsList, setFilteredRoomsList] = useState([]);
    const [roomNumberFilter, setRoomNumberFilter] = useState("");
    const [roomTypeFilter, setRoomTypeFilter] = useState("");
    const [availabilityFilter, setAvailabilityFilter] = useState("All");

    useEffect(() => {
        const roomsCollection = collection(db, "rooms");
        const unsubscribe = onSnapshot(roomsCollection, async (snapshot) => {
            const newRooms = [];
            for (const doc of snapshot.docs) {
                const data = doc.data();
                if (!data.roomNumber) data.roomNumber = doc.id;
                newRooms.push({
                    id: doc.id,
                    accessibility: data.accessibility,
                    available: data.available,
                    isClean: data.isClean,
                    roomNumber: data.roomNumber,
                    roomType: data.roomType
                });
            }
            setRoomsList(newRooms);
        });

        return () => unsubscribe();
    }, []);

    const closeRoomModal = () => setRoomModalOpen(false);

    const handleRoomClick = async (room) => {
        setSelectedRoom(room);
        setRoomModalOpen(true);
    }

    const handleAvailabilityToggle = async (roomId, newStatus) => {
        try {
            await updateDoc(doc(db, "rooms", roomId), { available: newStatus });
            setSelectedRoom(prev => ({ ...prev, available: newStatus }));
        } catch (err) {
            console.error("Error updating availability:", err);
        }
    };

    const applyFilters = () => {
        let filteredRooms = roomsList;
        if (roomNumberFilter) {
            filteredRooms = filteredRooms.filter(room =>
                String(room.roomNumber).includes(roomNumberFilter)
            );
        }
        if (roomTypeFilter) {
            filteredRooms = filteredRooms.filter(room =>
                room.roomType.toLowerCase() === roomTypeFilter.toLowerCase()
            );
        }
        if (availabilityFilter !== "All") {
            filteredRooms = filteredRooms.filter(room =>
                room.available ? availabilityFilter === "Available" : availabilityFilter === "Unavailable"
            );
        }
        setFilteredRoomsList(filteredRooms);
    };

    return (
        <div className='container mt-5'>
            <div className='card p-4 shadow-sm'>
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>⬅Back</button>
                </div>

                <div className="filter-panel">
                    <h1 className="text-center mb-3">Rooms!</h1>

                    <div className='filter-container'>
                        <div className='filter-item'>
                            <label htmlFor='roomNumber'> Room Number</label>
                            <input type='number' id='roomNumber' value={roomNumberFilter}
                                onChange={(e) => setRoomNumberFilter(e.target.value)} placeholder='Search by Room Number ...' />
                        </div>
                        <div className='filter-item'>
                            <label htmlFor='roomType'> Type</label>
                            <select id='roomType' value={roomTypeFilter} onChange={(e) => setRoomTypeFilter(e.target.value)}>
                                <option value=''> All</option>
                                <option value='single'> Single</option>
                                <option value='standard king'> Standard King</option>
                                <option value='double deluxe'> Double Deluxe</option>
                                <option value='Suite'> Suite</option>
                            </select>
                        </div>
                        <div className='filter-item'>
                            <label htmlFor='availability'> Availability</label>
                            <select id='availability' value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
                                <option value='All'>All</option>
                                <option value='Available'>Available</option>
                                <option value='Unavailable'>Unavailable</option>
                            </select>
                        </div>
                        <button onClick={applyFilters} className='filter-btn'>Apply Filters</button>
                    </div>

                    <h3 className="all-rooms-header">All Rooms</h3>
                </div>

                <div className="container mt-4">
                    <div className='table-responsive'>
                        <table className="table table-bordered table-striped text-center">
                            <thead className='table-header'>
                                <tr>
                                    <th>Number</th>
                                    <th>Type</th>
                                    <th>Accessible?</th>
                                    <th>Clean?</th>
                                    <th>Available</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRoomsList.length > 0 ? (
                                    filteredRoomsList.map((room) => (
                                        <tr key={room.id} onClick={() => handleRoomClick(room)} style={{ cursor: "pointer" }}>
                                            <td>{room.roomNumber}</td>
                                            <td>{room.roomType.replace(/\b\w/g, char => char.toUpperCase())}</td>
                                            <td>{room.accessibility ? "Yes" : "No"}</td>
                                            <td>{room.isClean ? "Yes" : "No"}</td>
                                            <td>{room.available ? "Yes" : "No"}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan='5'> No rooms match the filters</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {roomModalOpen && selectedRoom && (
                    <div className='modal-overlay'>
                        <div className='modal-content'>
                            <h4 className='modal-title'>Room: {selectedRoom.roomNumber}</h4>
                            <p><strong>Type:</strong> {selectedRoom.roomType.replace(/\b\w/g, char => char.toUpperCase())}</p>
                            <p><strong>Accessible:</strong> {selectedRoom.accessibility ? "Yes" : "No"}</p>
                            <p><strong>Clean:</strong> {selectedRoom.isClean ? "Yes" : "No"}</p>
                            <div className="availability-toggle-wrapper">
                                <label className="availability-toggle">
                                    <input
                                        type="checkbox"
                                        checked={selectedRoom.available}
                                        onChange={() => handleAvailabilityToggle(selectedRoom.id, !selectedRoom.available)}
                                    />
                                    <span className="slider"></span>
                                </label>
                                <span className="status-label">{selectedRoom.available ? "Available" : "Unavailable"}</span>
                            </div>
                            <button onClick={closeRoomModal} className="close-btn">Close</button>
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

                    .filter-panel {
                        background-color: #f5e5d6;
                        border-radius: 12px;
                        padding: 20px;
                        margin-bottom: 20px;
                        box-shadow: 0 6px 12px rgba(0, 0, 0, 0.1);
                    }

                    .filter-container {
                        display: flex;
                        gap: 20px;
                        margin-bottom: 20px;
                        justify-content: center;
                        align-items: center;
                        flex-wrap: wrap;
                    }

                    .filter-item {
                        display: flex;
                        flex-direction: column;
                    }

                    .filter-item label {
                        font-weight: bold;
                        margin-bottom: 5px;
                    }

                    .filter-item input,
                    .filter-item select {
                        padding: 8px;
                        font-size: 14px;
                        border: 1px solid #ddd;
                        border-radius: 4px;
                        width: 180px;
                    }

                    .filter-btn {
                        height: 30px;
                        padding: 0px 20px;
                        margin-top: 22px;
                        background-color: #2c3e50;
                        color: white;
                        font-size: 14px;
                        border: none;
                        border-radius: 6px;
                        cursor: pointer;
                    }

                    .filter-btn:hover {
                        background-color: #0056b3;
                    }

                    .all-rooms-header {
                        font-size: 1.5rem;
                        font-weight: bold;
                        color: #2f2f2f;
                        margin-bottom: 0;
                        text-align: center;
                    }

                    .table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-bottom: 20px;
                    }

                    .table th, .table td {
                        padding: 12px 15px;
                        border: 1px solid #ddd;
                        text-align: center;
                    }

                    .table th {
                        background-color:#d4edda;
                        color: #155724;
                        font-weight: bold;
                    }

                    .table tbody tr:hover {
                        background-color:rgb(224, 127, 148) !important;
                        cursor: pointer;
                    }

                    .table-striped tbody tr:nth-child(odd) {
                        background-color: #f9f9f9;
                    }

                    .table-striped tbody tr:nth-child(even) {
                        background-color:rgb(219, 207, 207);
                    }

                    .table-responsive {
                        overflow-x: auto;
                        -webkit-overflow-scrolling: touch;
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

                    .availability-toggle {
                        position: relative;
                        display: inline-block;
                        width: 50px;
                        height: 28px;
                        margin-right: 10px;
                    }

                    .availability-toggle input {
                        opacity: 0;
                        width: 0;
                        height: 0;
                    }

                    .availability-toggle .slider {
                        position: absolute;
                        cursor: pointer;
                        background-color: #e74c3c;
                        border-radius: 28px;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        transition: 0.4s;
                    }

                    .availability-toggle .slider::before {
                        position: absolute;
                        content: "";
                        height: 20px;
                        width: 20px;
                        border-radius: 50%;
                        background-color: white;
                        bottom: 4px;
                        left: 4px;
                        transition: 0.4s;
                    }

                    .availability-toggle input:checked + .slider {
                        background-color: #4caf50;
                    }

                    .availability-toggle input:checked + .slider::before {
                        transform: translateX(22px);
                    }

                    .status-label {
                        font-weight: bold;
                        vertical-align: middle;
                    }
                    `}
                </style>
            </div>
        </div>
    );
}

export default AdminRooms;
