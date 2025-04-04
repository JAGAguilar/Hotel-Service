import { db, collection, addDoc, getDoc, getDocs, query, where, Timestamp, useNavigate, doc } from "../../index.js";
import React, { useState } from 'react';

function Booking() {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    roomType: 'Standard',
    checkIn: '',
    checkOut: '',
    quantity: 1
  });

  const [selectedRooms, setSelectedRooms] = useState([]);
  const [email, setEmail] = useState("");
  const [reservationId, setReservationCode] = useState("");
  const navigate = useNavigate();

  const roomTypes = [
    {
      type: "standard king",
      name: "Standard King",
      image: "/images/standard.jpg",
      description: "A cozy room with one king-size bed, WiFi, and a city view."
    },
    {
      type: "double deluxe",
      name: "Double Deluxe",
      image: "/images/deluxe.jpg",
      description: "Spacious room with two double beds, balcony, and breakfast included."
    },
    {
      type: "Suite",
      name: "Suite",
      image: "/images/suite.jpg",
      description: "Luxury suite with a living area, spa bath, and ocean view."
    },
    {
      type: "single",
      name: "Single",
      image: "/images/single.jpg",
      description: "Simple room with one bed, perfect for solo travelers."
    }
  ];

  const [roomSelection, setRoomSelection] = useState({
    "standard king": 0,
    "double deluxe": 0,
    "Suite": 0,
    "single": 0
  });

  const updateRoomQuantity = (type, quantity) => {
    setRoomSelection(prev => ({
      ...prev,
      [type]: quantity
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "quantity" ? parseInt(value) : value
    }));
  };

  const handleAddRoom = async (e) => {
    e.preventDefault();

    const curCheckIn = new Date(formData.checkIn);
    curCheckIn.setHours(15, 0, 0, 0);

    const curCheckOut = new Date(formData.checkOut);
    curCheckOut.setHours(13, 0, 0, 0);

    try {
      const roomsQuery = query(collection(db, "rooms"), where("roomType", "==", formData.roomType));
      const roomsSnapshot = await getDocs(roomsQuery);

      if (roomsSnapshot.empty) {
        alert("No rooms available for the selected type.");
        return;
      }

      const rooms = roomsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      let selectedRoom = null;

      for (const room of rooms) {
        const availabilityQuery = query(
          collection(db, "availability"),
          where("roomNumbers", "array-contains", parseInt(room.id)),
          where("checkIn", "<=", Timestamp.fromDate(curCheckOut)),
          where("checkOut", ">=", Timestamp.fromDate(curCheckIn))
        );

        const conflictSnapshot = await getDocs(availabilityQuery);
        const hasActiveReservation = conflictSnapshot.docs.some(doc => doc.data().active !== false);

        if (!hasActiveReservation) {
          selectedRoom = room.id;
          break;
        }
      }

      if (!selectedRoom) {
        alert("No available rooms for the selected type in this for the chosen time.");
        return;
      }

      setSelectedRooms(prevRooms => [...prevRooms, Number(selectedRoom)]);
      alert(`Room ${selectedRoom} added to your selection.`);
    } catch (error) {
      console.error("Error finding rooms available: ", error);
    }
  };

  const handleFinalBooking = async (e) => {
    if (selectedRooms.length === 0) {
      alert("No rooms selected.");
      return;
    }

    const curCheckIn = new Date(formData.checkIn);
    curCheckIn.setHours(15, 0, 0, 0);
    const curCheckOut = new Date(formData.checkOut);
    curCheckOut.setHours(13, 0, 0, 0);

    try {
      const docRef = await addDoc(collection(db, "availability"), {
        name: formData.name,
        email: formData.email,
        active: true,
        checkIn: curCheckIn,
        checkOut: curCheckOut,
        roomNumbers: selectedRooms
      });

      alert("Your booking has been submitted!");
      sendConfirmationEmail(formData.email, docRef.id, selectedRooms);
      setSelectedRooms([]);
    } catch (error) {
      console.error("Error booking rooms: ", error);
    }
  };

  const sendConfirmationEmail = async (email, reservationId, rooms) => {
    // TODO: implement email sending logic
  };

  const fetchReservation = async (e) => {
    try {
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", email.toLowerCase()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        alert("Email is linked to an account. Please sign in to view your reservations.");
        return;
      }

      const reservationRef = doc(db, "availability", reservationId);
      const reservationSnapshot = await getDoc(reservationRef);
      const reservationData = reservationSnapshot.data();

      if (reservationSnapshot.exists() && reservationData.email.trim() === email.trim() && reservationData.active === true) {
        navigate(`/NoLoginReservation/${reservationId}`, { state: { reservation: reservationSnapshot.data() } });
      } else {
        alert("No reservation found with the provided details.");
      }
    } catch (e) {
      console.log(`Error looking up reservation: ${e}`);
    }
  };

  return (
    <div style={{ padding: '1rem' }}>
      {/* 🌟 Room Selection Section */}
      <h2>Select Rooms</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
        {roomTypes.map(room => (
          <div key={room.type} style={{ width: '250px', border: '1px solid #ccc', borderRadius: '10px', padding: '1rem', backgroundColor: '#fff' }}>
            <img src={room.image} alt={room.name} style={{ width: '100%', borderRadius: '8px' }} />
            <h3>{room.name}</h3>
            <p>{room.description}</p>
            <label>Quantity:</label>
            <input
              type="number"
              min="0"
              max="5"
              value={roomSelection[room.type]}
              onChange={(e) => updateRoomQuantity(room.type, parseInt(e.target.value))}
              style={{ width: '60px', marginTop: '0.5rem' }}
            />
          </div>
        ))}
      </div>

      {/* 🔻 Your Original Form Below */}
      <h1>Booking Page</h1>
      <form>
        <div>
          <label>Email:</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Name:</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Room Type:</label>
          <select
            name="roomType"
            value={formData.roomType}
            onChange={handleChange}
          >
            <option value="standard king">Standard</option>
            <option value="double deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
            <option value="single">Single</option>
          </select>
        </div>
        <div>
          <label>Check-In:</label>
          <input
            type="date"
            name="checkIn"
            value={formData.checkIn}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Check-Out:</label>
          <input
            type="date"
            name="checkOut"
            value={formData.checkOut}
            onChange={handleChange}
            required
          />
        </div>
        <button type="button" onClick={handleAddRoom}>Reserve Room</button>
        <button type="button" onClick={handleFinalBooking}>Book Rooms</button>
      </form>

      {/* 🔎 Lookup Section */}
      <div>
        <h2>View Reservations for Users with No Account</h2>
        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="text"
          placeholder="Enter reservation code"
          value={reservationId}
          onChange={(e) => setReservationCode(e.target.value)}
        />
        <button onClick={fetchReservation}>Lookup Reservation</button>
      </div>

      {/* 📋 Selected Room Display */}
      <h3>Selected Rooms:</h3>
      <ul>
        {selectedRooms.map((room, index) => (
          <li key={index}>Room {room}</li>
        ))}
      </ul>
    </div>
  );
}

export default Booking;
