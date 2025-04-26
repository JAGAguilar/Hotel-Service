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
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '40px',
    }}>
      {/* Back Button */}
      <div className='back-button-container' style={{ alignSelf: 'flex-start' }}>
        <button className='back-button' onClick={() => navigate(-1)}>⬅Back</button>
      </div>
  
      <h2 style={{
        fontSize: '1.5rem',
        fontWeight: 'bold',
        marginTop: '2rem',
        marginBottom: '1rem',
        color: '#333',
        textAlign: 'center'
      }}>
        View Reservations
      </h2>
  
      {/* Light Brown Panel */}
      <div style={{
        backgroundColor: '#D5BDAF',
        padding: '30px',
        borderRadius: '15px',
        boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
        width: '100%',
        maxWidth: '500px',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
      }}>
        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{
            padding: '0.5rem',
            borderRadius: '8px',
            border: '1px solid #ccc',
            fontSize: '1rem'
          }}
        />
        <input
          type="text"
          placeholder="Enter reservation code"
          value={reservationId}
          onChange={(e) => setReservationId(e.target.value)}
          style={{
            padding: '0.5rem',
            borderRadius: '8px',
            border: '1px solid #ccc',
            fontSize: '1rem'
          }}
        />
        <button
          onClick={fetchReservation}
          style={{
            backgroundColor: '#2c3e50',
            color: '#fff',
            padding: '0.75rem',
            fontSize: '1rem',
            border: 'none',
            borderRadius: '8px',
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