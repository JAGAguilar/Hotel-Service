import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, setDoc, updateDoc, getDoc, doc } from "../../index.js";

function AdminRooms() {
    const navigate = useNavigate();
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [roomsList, setRoomsList] = useState([]);
    const [filteredRoomsList, setFilteredRoomsList] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState([]);
    const [roomModalOpen, setRoomModalOpen] = useState(false);


    useEffect(() => {
        const roomsCollection = collection(db, "rooms");

        const unsubscribe = onSnapshot(roomsCollection, async (snapshot) => {
            const newRooms = [];
            for (const doc of snapshot.docs) {
                const data = doc.data();
                
                if(!data.roomNumber){
                    data.roomNumber = doc.id;
                }

                newRooms.push({
                    id: doc.id,
                    accessibility: data.accessibility,
                    available: data.available,
                    isClean: data.isClean,
                    roomNumber: data.roomNumber,
                    roomType: data.roomType

                });
            }
            setRoomsList(newRooms)
        });

        return () => unsubscribe();
    }, []);

    const openViewModel = () => {
        setViewModalOpen(true);
    }
    const closeViewModal = () =>{
        setViewModalOpen(true);
    }
    const closeRoomModal = () =>{
        setRoomModalOpen(false);
    }

    const handleRoomClick = async (room) =>
    {
        console.log("Selected Room: ", room);
        setSelectedRoom(room);
        setRoomModalOpen(true);

    }
    



    return (
        <div className='container mt-5'>
            <div className='card p-4 shadow-sm'>
                {/** Back Button*/}
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
                </div>

                <h1>Rooms!</h1>

                <div >
                    <button >
                        Search Rooms
                    </button>
                    <button onClick={openViewModel}>
                        View Rooms
                    </button>

                </div>
                {/*View Room Section */}
                {viewModalOpen && (

                    <div className="container mt-4">
                        <div className="card p--4 shadow-sm">
                            <h3 className="text-center mb-3"> All Rooms</h3>
                            <div className='table-responsive'>
                                <table className="table table-bordered table-striped text-center">
                                    <thead className='table-header'>
                                        <tr>
                                            <th>Number</th>
                                            <th>Type</th>
                                            <th>Accessibility</th>
                                            <th>Clean?</th>
                                            <th>Available</th>

                                        </tr>
                                    </thead>
                                    <tbody>
                                        {roomsList.map((room) => (
                                            <tr key={room.id} onClick={() => handleRoomClick(room) } style={{ cursor: "pointer" }}>
                                                <td>{room.roomNumber}</td>
                                                <td>{room.roomType.replace(/\b\w/g, char => char.toUpperCase())}</td>
                                                <td>{room.accessibility ? "Yes" : "No"}</td>
                                                <td>{room.isClean ? "Yes" : "No"}</td>
                                                <td>{room.available ? "Yes" : "No"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>


                        </div>
                        
                    </div>
                )}
                {/* Room Modal  */}
                {roomModalOpen && selectedRoom && (
                            <div className='modal-overlay'>
                                <div className='modal-content'>
                                    <h4 className='modal-title'>Room:  {selectedRoom.roomNumber} </h4>

                                    <button onClick={closeRoomModal} className="close-btn">Back</button>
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
          background-color:rgb(9, 109, 51);
        color: #fff;
        font-weight: bold;
        text-align: center;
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
          overflow - x: auto;
        -webkit-overflow-scrolling: touch;
    }

        .table-header th {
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
            padding: 30px;
            border-radius: 12px;
            width: 500px;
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

      
      
      `}
                </style>
            </div>
        </div>

    );

}

export default AdminRooms;




