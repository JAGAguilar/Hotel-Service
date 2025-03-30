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
import { auth } from '../../index.js';

function PostLoginUser() {
  const [availability, setAvailability] = useState([]);
  const [userEmail, setUserEmail] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
      setUserEmail(user.email);
      fetchAvailability(user.email);
    }
  }, []);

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

  const addOns = [
    { name: "Extra Pillows", price: 5 },
    { name: "Extra Towels", price: 5 },
    { name: "Extra Blankets", price: 10 },
    { name: "Breakfast per Day", price: 20 },
    { name: "Valet Parking", price: 30 },
    { name: "Memory Foam Mattress", price: 75 },
    { name: "Stocked Mini Fridge (Non-Alcoholic) per Day", price: 50 },
    { name: "Stocked Mini Fridge (Alcoholic) per Day", price: 75 }
  ];

  const handleAddOnChange = (name, value) => {
    setSelectedAddOns(prev => ({
      ...prev,
      [name]: value ? parseInt(value, 10) : 0
    }));
  };

  const calculateTotal = () => {
    return addOns.reduce((total, addOn) => {
      return total + (selectedAddOns[addOn.name] || 0) * addOn.price;
    }, 0);
  };

  return (
    <div style={styles.container}>
      <div style={styles.tabContainer}>
        <button onClick={() => setSelectedTab('availability')} style={styles.tabButton}>Availability</button>
        <button onClick={() => setSelectedTab('addons')} style={styles.tabButton}>Add-Ons</button>
      </div>

      {selectedTab === 'availability' ? (
        <div>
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
      ) : (
        <div>
          <h2>Hotel Room Add-Ons & Pricing</h2>
          {addOns.map((addOn, index) => (
            <div key={index} style={styles.addOnCard}>
              <label>
                {addOn.name} - ${addOn.price} each
                <input 
                  type="number" 
                  min="0" 
                  value={selectedAddOns[addOn.name] || ''} 
                  onChange={(e) => handleAddOnChange(addOn.name, e.target.value)} 
                  style={styles.inputField}
                />
              </label>
            </div>
          ))}
          <h3>Total: ${calculateTotal()}</h3>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '2rem',
    textAlign: 'center',
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '1rem',
  },
  tabButton: {
    margin: '0 1rem',
    padding: '0.5rem 1rem',
    cursor: 'pointer',
  },
  availabilityCard: {
    backgroundColor: '#f8f8f8',
    padding: '1rem',
    marginBottom: '1rem',
    borderRadius: '8px',
    boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.1)',
  },
  addOnCard: {
    backgroundColor: '#e8e8e8',
    padding: '1rem',
    marginBottom: '0.5rem',
    borderRadius: '8px',
    boxShadow: '0px 2px 5px rgba(0, 0, 0, 0.1)',
  },
  inputField: {
    marginLeft: '10px',
    width: '50px',
    textAlign: 'center',
  }
};

export default PostLoginUser;
