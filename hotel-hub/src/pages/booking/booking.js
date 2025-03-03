import { db, collection, addDoc, getDocs, query, where} from "../../index.js";//index.js is our config file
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

  const handleSubmit = async (e) => {

    e.preventDefault();

    const curCheckIn = new Date(formData.checkIn)
    curCheckIn.setHours(15,0,0,0)//hardcoding the checkin hour at 3 pm
    const compCheckIn = curCheckIn.getTime()

    const curCheckOut = new Date(formData.checkOut)
    curCheckOut.setHours(13,0,0,0)//hardcoding the checkout hour at 1 pm
    const compCheckOut = curCheckOut.getTime()

    try{
      //Finding existing reservations
      const roomRef = Number(formData.roomNumber)
      const availableRoom = query(
        collection(db,"availability"), where("roomNumber", "==", roomRef)
      )
      const availableSnapshot = await getDocs(availableRoom)
      const reservations = availableSnapshot.docs.map(doc =>({
        id: doc.id,
        ...doc.data()
      }))
      const conflict = reservations.some(reservation => {
        const existingCheckIn = reservation.checkIn.toDate().getTime()
        const existingCheckOut = reservation.checkOut.toDate().getTime()
        const isActive = reservation.active;

        return(isActive ||(compCheckIn<existingCheckOut && compCheckOut>existingCheckIn))
      })
      if(conflict){
        alert("Room is already reserved. Please choose another.")
        return
      }
      alert(conflict)
      //if the checks pass this sets the reservation
      await addDoc(collection(db,'availability'),{
        active: true,
        checkIn: curCheckIn,
        checkOut: curCheckOut,
        email: null, // No authentication yet
        roomNumber: 1, // hardcoded room
      })
      alert('Your booking has been submitted!');

    }catch(error){
      alert('Booking failed: ',error)
    }
  };

  return (// This is the form (front end) I plan to make changes here
    // Changes will be made to the fields being inputed and I plan to add links to registration and login on this page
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
