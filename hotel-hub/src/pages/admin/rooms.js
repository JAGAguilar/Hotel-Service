import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, setDoc, updateDoc, getDoc, doc } from "../../index.js";

function AdminRooms() {
    const navigate = useNavigate();
    const [addModalOpen, setAddModalOpen] = useState(false);
    const [floorNum, setFloorNum] = useState('');
    const [roomType, setRoomType] = useState('');
    const [smoking, setSmoking] = useState(false);
    const [accessibility, setAccessibility] = useState(false);

    const handleAddClick = () => {
        setAddModalOpen(true);

    };


    const addRoom = async function () {
        // is clean will be true on default and available will be true on default
        try{
            const roomsRef = doc(doc, "rooms", )

            await setDoc(roomsRef, {
                available: true,
                isClean: true,
                roomType: roomType,
                smoking: smoking,
                accessibility: accessibility
            })

        }catch(error){

        }

    }

    return (
        <div >
            <h1>Rooms!</h1>


            <div >
                <button onClick={handleAddClick}>
                    Add Rooms
                </button>
                <button >
                    View Rooms
                </button>

            </div>
            {/*Add Room Section */}
            {addModalOpen && (

                <div class="container mt-4">
                    <div class="card p--4 shadow-sm">
                        <h3 class="text-center mb-3"> Add Room</h3>
                        <form id="addRoom">
                            <div class="mb-3">
                                <label for="roomFloor" class="form-label">Floor:</label>
                                <select className='fomr-control' id='floor' value={floorNum} onChange={(e) => setFloorNum(e.target.value)} >
                                    <option value="">Select Floor</option>
                                    <option value="1">1</option>
                                    <option value="2">2</option>
                                    <option value="3">3</option>
                                    <option value="4">4</option>
                                </select>

                            </div>
                            <div class="mb-3">
                                <label for="roomType" class="form-label">Type:</label>
                                <select className='fomr-control' id='roomType' value={roomType} onChange={(e) => setRoomType(e.target.value)} >
                                    <option value="">Select Room Type</option>
                                    <option value="Suite">Suite</option>
                                    <option value="double deluxe">Double Deluxe</option>
                                    <option value="single">Single</option>
                                    <option value="standard"> Standard</option>
                                </select>

                            </div>
                            <div className="mb-3 form-check">
                                <input type="checkbox" className="form-check-input" id="smokingCheck" checked={smoking} onChange={(e) => setSmoking(e.target.checked)}
                                />
                                <label className="form-check-label" htmlFor="smokingCheck">
                                    Smoking?
                                </label>
                            </div>
                            <div className="mb-3 form-check">
                                <input type="checkbox" className="form-check-input" id="accessibleCheck" checked={accessibility} onChange={(e) => setAccessibility(e.target.checked)}
                                />
                                <label className="form-check-label" htmlFor="accessibleCheck">
                                    Accessible?
                                </label>
                            </div>
                            
                            <button type="submit" class="btn btn-success w-100" onClick={() => addRoom()}> Add Room</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );

}

export default AdminRooms;




