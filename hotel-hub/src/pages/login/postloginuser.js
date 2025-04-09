// Import necessary libraries and components from React and Firebase
import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth } from '../../index.js';
// Import specific icons from the react-icons library to display visual icons on the UI
//import { FaSignInAlt, FaSignOutAlt, FaStar, FaConciergeBell, FaKey, FaEdit, FaEllipsisH, FaBell, FaCog } from 'react-icons/fa';

// Define the main React functional component
function PostLoginUser() {

  // State to hold user's availability information from Firestore
  const [availability, setAvailability] = useState([]);

  // State to store current logged-in user's email
  const [userEmail, setUserEmail] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});

  // State to display dummy information upon clicking icons
  const [displayInfo, setDisplayInfo] = useState(null);

  // useEffect hook runs once when the component first mounts
  useEffect(() => {
    // Retrieve the currently authenticated user from Firebase Auth
    const user = auth.currentUser;
    if (user) {
      // Store user's email into state
      setUserEmail(user.email);
      // Fetch user's availability data based on email
      fetchAvailability(user.email);
    }
  }, []);

  // Async function to fetch availability data from Firestore for the logged-in user
  const fetchAvailability = async (email) => {
    try {
      // Reference the 'availability' collection in Firestore
      const availabilityRef = collection(db, "availability");

      // Create a query to filter availability data based on user's email
      const availabilityQuery = query(availabilityRef, where("email", "==", email));

      // Execute the query and get the documents
      const availabilitySnapshot = await getDocs(availabilityQuery);

      // Check if documents are found
      if (!availabilitySnapshot.empty) {
        // Map and set the availability data from Firestore into state
        const availabilityData = availabilitySnapshot.docs.map(doc => doc.data());
        setAvailability(availabilityData);
      } else {
        // Log message if no data is found
        console.log("No availability found for this user.");
      }
    } catch (error) {
      // Catch and log any errors during the fetch operation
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

  // Function to handle clicks on icons, displaying dummy information
  const handleClick = (info) => {
    setDisplayInfo(info);
  };

  // Return the JSX layout of the component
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

// Inline CSS styles used throughout the component for layout and design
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
