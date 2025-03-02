import React, { useState } from 'react';

function Booking() {
  const [formData, setFormData] = useState({
    name: '',
    roomType: 'Standard',
    checkIn: '',
    checkOut: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert('Your booking has been submitted!');
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Booking Page</h1>
      <form onSubmit={handleSubmit}>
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
            <option value="Standard">Standard</option>
            <option value="Deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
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
        <button type="submit">Book Now</button>
      </form>
    </div>
  );
}

export default Booking;
