// import React from 'react';

// function PostLoginUser() {
//   return (
//     <div style={styles.container}>
//       <h1>Welcome, User!</h1>
//       <p>You have successfully logged in.</p>
//     </div>
//   );
// }

// const styles = {
//   container: {
//     display: 'flex',
//     flexDirection: 'column',
//     justifyContent: 'center',
//     alignItems: 'center',
//     height: '100vh',
//     backgroundColor: '#f0f0f0',
//   },
// };

// export default PostLoginUser;
import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs } from '../../index.js';
import { auth } from '../../index.js';  // If needed for getting current user email

function PostLoginUser() {
  const [availability, setAvailability] = useState([]);
  const [userEmail, setUserEmail] = useState('');

  // This will run once when the component is mounted
  useEffect(() => {
    // Assuming the user is logged in and email is available from auth
    const user = auth.currentUser;
    if (user) {
      setUserEmail(user.email);
      fetchAvailability(user.email);  // Fetch availability based on user email
    }
  }, []);

  // Function to fetch availability data
  //03-24-25 Comment
  const fetchAvailability = async (email) => {
    try {
      const availabilityRef = collection(db, "availability");
      const availabilityQuery = query(availabilityRef, where("email", "==", email));
      const availabilitySnapshot = await getDocs(availabilityQuery);

      if (!availabilitySnapshot.empty) {
        const availabilityData = availabilitySnapshot.docs.map(doc => doc.data());
        setAvailability(availabilityData);
      } else {
        console.log("No availability found for this user.");
      }
    } catch (error) {
      console.error("Error fetching availability:", error);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Your Availability</h2>
      {availability.length > 0 ? (
        availability.map((avail, index) => (
          <div key={index} style={styles.availabilityCard}>
            <p><strong>Room Number:</strong> {avail.roomNumber}</p>
            <p><strong>Active:</strong> {avail.active ? 'Yes' : 'No'}</p>
            <p><strong>Check-In:</strong> {avail.checkIn.toDate().toString()}</p>
            <p><strong>Check-Out:</strong> {avail.checkOut.toDate().toString()}</p>
          </div>
        ))
      ) : (
        <p>No availability found for this user.</p>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '2rem',
    textAlign: 'center',
  },
  availabilityCard: {
    backgroundColor: '#f8f8f8',
    padding: '1rem',
    marginBottom: '1rem',
    borderRadius: '8px',
    boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.1)',
  },
};

export default PostLoginUser;

