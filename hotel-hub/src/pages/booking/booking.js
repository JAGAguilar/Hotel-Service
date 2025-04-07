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
  const [roomImageIndexes, setRoomImageIndexes] = useState({});

  const roomTypes = [
    {
      type: "standard king",
      name: "Standard King",
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6520-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6517-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guest-bathroom-6519-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645"
      ],
      description: "A cozy room with one king-size bed, WiFi, and a city view."
    },
    {
      type: "double deluxe",
      name: "Double Deluxe",
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestroom-6523-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestbathroom-6524-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guest-bathroom-6519-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
      ],
      description: "Spacious room with two double beds, balcony, and breakfast included."
    },
    {
      type: "Suite",
      name: "Suite",
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0009-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0008-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-balcony-8076-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:396",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-bathroom-0010-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:396",
      ],
      description: "Luxury suite with a living area, spa bath, and ocean view."
    },
    {
      type: "single",
      name: "Single",
      image: [
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single3_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450*",
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single5_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450",
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_double_bathroom_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450",
      ],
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

    checkOut: ''
  });

  const [selectedCheckboxAddOns, setSelectedCheckboxAddOns] = useState({});
  const [selectedInputAddOns, setSelectedInputAddOns] = useState({});

  const checkboxAddOns = [
    { name: "Breakfast", price: 50 },
    { name: "Valet Parking", price: 30 },
    { name: "Memory Foam Mattress", price: 75 },
    { name: "Stocked Mini Fridge (Non-Alcoholic)", price: 50 },
    { name: "Stocked Mini Fridge (Alcoholic)", price: 75 }
  ];

  const inputAddOns = [
    { name: "Extra Pillows", price: 5 },
    { name: "Extra Towels", price: 5 },
    { name: "Extra Blankets", price: 10 }
  ];

  const navigate = useNavigate(); // Initialize navigate

  const handleAddOnToggle = (name) => {
    setSelectedCheckboxAddOns(prev => ({
      ...prev,
      [name]: !prev[name]
    }));
  };

  const handleInputAddOnChange = (name, value) => {
    setSelectedInputAddOns(prev => ({
      ...prev,
      [name]: value ? parseInt(value, 10) : 0
    }));
  };

  const calculateTotalAddOns = () => {
    let total = 0;
    checkboxAddOns.forEach(addOn => {
      if (selectedCheckboxAddOns[addOn.name]) {
        total += addOn.price;
      }
    });
    inputAddOns.forEach(addOn => {
      total += (selectedInputAddOns[addOn.name] || 0) * addOn.price;
    });
    return total;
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

  const handleFinalBooking = async () => {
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

  const fetchReservation = async () => {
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

  const handleImageChange = (roomType, direction) => {
    const room = roomTypes.find(r => r.type === roomType);
    const imageCount = Array.isArray(room.image) ? room.image.length : 1;

    setRoomImageIndexes(prev => {
      const currentIndex = prev[roomType] || 0;
      const newIndex = (currentIndex + direction + imageCount) % imageCount;
      return { ...prev, [roomType]: newIndex };
    });
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h2>Select Rooms</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem' }}>
        {roomTypes.map((room) => {
          const images = Array.isArray(room.image) ? room.image : [room.image];
          const currentIndex = roomImageIndexes[room.type] || 0;

          return (
            <div key={room.type} style={{ width: '500px', border: '1px solid #ccc', borderRadius: '10px', padding: '1rem', backgroundColor: '#fff' }}>
              <img
                src={images[currentIndex]}
                alt={room.name}
                style={{ width: '100%', borderRadius: '8px', height: '160px', objectFit: 'cover' }}
              />
              {images.length > 1 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '0.5rem 0' }}>
                  <button onClick={() => handleImageChange(room.type, -1)}>◀</button>
                  <button onClick={() => handleImageChange(room.type, 1)}>▶</button>
                </div>
              )}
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
          );
        })}
      </div>

      <h1>Booking Page</h1>
      <form>
        <div>
          <label>Email:</label>
          <input type="email" name="email" value={formData.email} onChange={handleChange} required />
        </div>
        <div>
          <label>Name:</label>
          <input type="text" name="name" value={formData.name} onChange={handleChange} required />
        </div>
        <div>
          <label>Room Type:</label>
          <select name="roomType" value={formData.roomType} onChange={handleChange}>
            <option value="standard king">Standard</option>
            <option value="double deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
            <option value="single">Single</option>
          </select>
        </div>
        <div>
          <label>Check-In:</label>
          <input type="date" name="checkIn" value={formData.checkIn} onChange={handleChange} required />
        </div>
        <div>
          <label>Check-Out:</label>
          <input type="date" name="checkOut" value={formData.checkOut} onChange={handleChange} required />
        </div>

        <div style={{ marginTop: '1rem' }}>
          <h3>Select Add-Ons</h3>

          <h4>Flat Rate Options</h4>
          {checkboxAddOns.map((addOn, index) => (
            <div key={index} style={{ marginBottom: '0.5rem' }}>
              <label>
                <input
                  type="checkbox"
                  checked={!!selectedCheckboxAddOns[addOn.name]}
                  onChange={() => handleAddOnToggle(addOn.name)}
                  style={{ marginRight: '8px' }}
                />
                {addOn.name} - ${addOn.price}
              </label>
            </div>
          ))}

          <h4>Quantity Based Options</h4>
          {inputAddOns.map((addOn, index) => (
            <div key={index} style={{ marginBottom: '0.5rem' }}>
              <label>
                {addOn.name} - ${addOn.price} each
                <input
                  type="number"
                  min="0"
                  value={selectedInputAddOns[addOn.name] || ''}
                  onChange={(e) => handleInputAddOnChange(addOn.name, e.target.value)}
                  style={{ marginLeft: '10px', width: '60px' }}
                />
              </label>
            </div>
          ))}

          <p><strong>Total Add-On Cost:</strong> ${calculateTotalAddOns()}</p>
        </div>

        <button type="submit" style={{ marginTop: '1rem' }}>Book Now</button>
        <button type="button" onClick={handleAddRoom}>Reserve Room</button>
        <button type="button" onClick={handleFinalBooking}>Book Rooms</button>
      </form>

      <h2>View Reservations for Users with No Account</h2>
      <input type="email" placeholder="Enter Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="text" placeholder="Enter reservation code" value={reservationId} onChange={(e) => setReservationCode(e.target.value)} />
      <button onClick={fetchReservation}>Lookup Reservation</button>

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
