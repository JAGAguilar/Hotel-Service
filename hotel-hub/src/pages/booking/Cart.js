import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getFirestore, collection, getDocs, addDoc } from 'firebase/firestore'; // Update Firebase import
import { db } from '../../index.js'; // Ensure correct import path

const Cart = () => {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [selectedCheckboxAddOns, setSelectedCheckboxAddOns] = useState({});
  const [selectedInputAddOns, setSelectedInputAddOns] = useState({});
  const [roomPrices, setRoomPrices] = useState({});

  useEffect(() => {
    const fetchRoomPrices = async () => {
      const prices = {};
      try {
        const querySnapshot = await getDocs(collection(db, "rooms"));
        querySnapshot.forEach(doc => {
          prices[doc.id] = doc.data().price; // Assuming 'price' field exists in each room document
        });
      } catch (error) {
        console.error("Error fetching room prices: ", error);
      }
      setRoomPrices(prices);
    };
    fetchRoomPrices();
  }, []);

  // Early return moved after the hooks
  if (!state) return <p>No cart data found. Please go back to booking.</p>;

  const { selectedRooms, formData } = state;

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

  const handleAddOnToggle = (name) => {
    setSelectedCheckboxAddOns(prev => {
      const updated = { ...prev, [name]: !prev[name] };

      // Mutually exclusive fridge logic
      if (name === "Stocked Mini Fridge (Alcoholic)" && updated[name]) {
        updated["Stocked Mini Fridge (Non-Alcoholic)"] = false;
      } else if (name === "Stocked Mini Fridge (Non-Alcoholic)" && updated[name]) {
        updated["Stocked Mini Fridge (Alcoholic)"] = false;
      }

      return updated;
    });
  };

  const handleInputAddOnChange = (name, value) => {
    const parsedValue = parseInt(value, 10);
    if (parsedValue > 4) return;

    setSelectedInputAddOns(prev => ({
      ...prev,
      [name]: parsedValue || 0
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

  const calculateTotalRoomCost = () => {
    let totalRoomCost = 0;
    selectedRooms.forEach(room => {
      if (roomPrices[room]) {
        totalRoomCost += roomPrices[room]; // Add price of selected room to total
      }
    });
    return totalRoomCost;
  };

  const handleBooking = async () => {
    const curCheckIn = new Date(formData.checkIn);
    curCheckIn.setHours(15, 0, 0, 0);
    const curCheckOut = new Date(formData.checkOut);
    curCheckOut.setHours(13, 0, 0, 0);

    const selectedAddOns = {
      checkbox: Object.keys(selectedCheckboxAddOns).filter(key => selectedCheckboxAddOns[key]),
      input: Object.entries(selectedInputAddOns)
        .filter(([_, value]) => value > 0)
        .map(([name, value]) => ({ name, quantity: value }))
    };

    try {
      const db = getFirestore(); // Initialize Firestore here
      await addDoc(collection(db, "availability"), {
        name: formData.name,
        email: formData.email,
        active: true,
        checkIn: curCheckIn,
        checkOut: curCheckOut,
        roomNumbers: selectedRooms,
        addOns: selectedAddOns
      });

      alert("Booking confirmed!");
      navigate('/');
    } catch (err) {
      console.error("Error submitting booking: ", err);
    }
  };

  const totalRoomCost = calculateTotalRoomCost();
  const totalAddOns = calculateTotalAddOns();
  const grandTotal = totalRoomCost + totalAddOns;

  return (
    <div style={{ padding: '2rem' }}>
      <h2>Your Cart</h2>
      <p><strong>Name:</strong> {formData.name}</p>
      <p><strong>Email:</strong> {formData.email}</p>
      <p><strong>Check-In:</strong> {formData.checkIn}</p>
      <p><strong>Check-Out:</strong> {formData.checkOut}</p>

      <h3>Selected Rooms:</h3>
      <ul>
        {selectedRooms.map((room, idx) => (
          <li key={idx}>Room {room} — ${roomPrices[room] || 'N/A'}</li>
        ))}
      </ul>

      <h3>Optional Add-Ons</h3>

      <h4>Flat-Rate Add-Ons:</h4>
      {checkboxAddOns.map((addOn, idx) => (
        <div key={idx}>
          <label>
            <input
              type="checkbox"
              checked={!!selectedCheckboxAddOns[addOn.name]}
              onChange={() => handleAddOnToggle(addOn.name)}
              disabled={
                (addOn.name === "Stocked Mini Fridge (Alcoholic)" && selectedCheckboxAddOns["Stocked Mini Fridge (Non-Alcoholic)"]) ||
                (addOn.name === "Stocked Mini Fridge (Non-Alcoholic)" && selectedCheckboxAddOns["Stocked Mini Fridge (Alcoholic)"])
              }
            />
            {addOn.name} — ${addOn.price}
          </label>
        </div>
      ))}
      <p style={{ fontStyle: 'italic', color: '#555' }}>
        * Only one mini fridge option can be selected.
      </p>

      <h4>Quantity-Based Add-Ons:</h4>
      {inputAddOns.map((addOn, idx) => (
        <div key={idx}>
          <label>
            {addOn.name} (${addOn.price} each):
            <input
              type="number"
              min="0"
              max="4"
              value={selectedInputAddOns[addOn.name] || ""}
              onChange={(e) => handleInputAddOnChange(addOn.name, e.target.value)}
              style={{ marginLeft: '0.5rem', width: '60px' }}
            />
          </label>
        </div>
      ))}

      <h3>Total Room Cost: ${totalRoomCost}</h3>
      <h3>Total Add-On Cost: ${totalAddOns}</h3>
      <h3>Grand Total: ${grandTotal}</h3>

      <button onClick={handleBooking}>Book Now</button>
    </div>
  );
};

export default Cart;
