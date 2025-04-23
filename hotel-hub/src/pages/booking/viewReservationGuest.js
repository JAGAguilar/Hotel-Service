import { db, collection, getDoc, getDocs, query, where, Timestamp, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';


function ViewReservationGuest() {
  const [email, setEmail] = useState('');
  const [reservationId, setReservationId] = useState('');
  const navigate = useNavigate();

  const fetchReservation = async () => {
    if (!email || !reservationId) {
      alert("Please enter both email and reservation code.")
      return
    }
    try {
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", email.toLowerCase()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        alert("Email is linked to an account. Please sign in to view your reservations.");
        return;
      }

      const reservationRef = doc(db, "availability", reservationId.trim());
      const reservationSnapshot = await getDoc(reservationRef);

      if (reservationSnapshot.exists()) {
        const reservationData = reservationSnapshot.data()
        if (reservationData.email.toLowerCase().trim() === email.toLowerCase().trim() &&
          reservationData.active === true) {
          navigate(`/NoLoginReservation/${reservationId.trim()}`, {
            state: { reservation: reservationData }
          })
        } else {
          alert("No active reservation found matching email or reservation code.")
        }
      } else {
        alert("No reservation found with the provided code.")
      }
    } catch (e) {
      console.error(`Error looking up reservation: ${e}`)
      alert("Error occured looking up reservation")
    }
  }

  return (
    <div>
       {/** Back Button*/}
       <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
                </div>
      <h2 style={{ fontSize: '1.2rem', marginTop: '2rem', color: '#333' }}>View Reservations</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
        />
        <input
          type="text"
          placeholder="Enter reservation code"
          value={reservationId}
          onChange={(e) => setReservationId(e.target.value)}
          style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
        />
        <button
          onClick={fetchReservation}
          style={{
            backgroundColor: '#6f42c1',
            color: '#fff',
            padding: '0.5rem',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Lookup Reservation
        </button>
      </div>
    </div>

  )

}
export default ViewReservationGuest;