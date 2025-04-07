import { useNavigate } from 'react-router-dom'; // Import useNavigate
import { db, collection, addDoc, getDocs, query, where, Timestamp } from "../../index.js";
import React, { useState } from 'react';

function Booking() {
  const [formData, setFormData] = useState({
    email: '',
    roomType: 'Standard',
    checkIn: '',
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
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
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
          where("roomNumber", "==", parseInt(room.id)),
          where("checkIn", "<=", Timestamp.fromDate(curCheckOut)),
          where("checkOut", ">=", Timestamp.fromDate(curCheckIn))
        );
        const conflictSnapshot = await getDocs(availabilityQuery);

        if (conflictSnapshot.empty) {
          selectedRoom = room.id;
          break;
        }
      }

      if (!selectedRoom) {
        alert("No available rooms for the selected type at the chosen time.");
        return;
      }

      // Add reservation data to Firestore
      const newBooking = await addDoc(collection(db, "availability"), {
        active: true,
        checkIn: curCheckIn,
        checkOut: curCheckOut,
        email: formData.email,
        roomNumber: Number(selectedRoom),
        addOns: {
          ...selectedCheckboxAddOns,
          ...selectedInputAddOns
        },
        addOnsTotal: calculateTotalAddOns()
      });

      // Store booking details in localStorage
      const bookingData = {
        email: formData.email,
        roomType: formData.roomType,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        addOns: {
          ...selectedCheckboxAddOns,
          ...selectedInputAddOns
        },
        addOnsTotal: calculateTotalAddOns(),
        roomNumber: Number(selectedRoom)
      };
      
      localStorage.setItem('bookingData', JSON.stringify(bookingData));

      alert("Your booking has been submitted!");

      // Redirect to the Cart page after successful booking
      navigate('/cart');  // This will redirect to the Cart page
    } catch (error) {
      console.error("Error submitting booking:", error);
    }
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Booking Page</h1>
      <form onSubmit={handleSubmit}>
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
      </form>
    </div>
  );
}

export default Booking;
