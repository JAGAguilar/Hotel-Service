import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth } from '../../index.js';
import { submitServiceRequest } from './user_service_request.js';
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
  const [selectedRoom, setSelectedRoom] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [requestType, setRequestType] = useState('');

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
      const availabilityQuery = query(
        availabilityRef,
        where("email", "==", email),
        where("active", "==", true)
      );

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

  // Function to handle click for Room Service button
  const handleRoomServiceClick = () => {
    openModel("room service");
  };

  // Function to handle click for housekeeping button
  const handleHousekeepingClick = () => {
    openModel("housekeeping");
  };
  
  // Function to handle click for Maintenance button
  const handleMaintenanceClick = () => {
    openModel("maintenance");
  };

  const openModel = (type) => {
    setRequestType(type);
    setShowModel(true);
  };  

  // Handle service request submission
  const handleServiceRequest = async (type) => {
    if (!selectedRoom || !serviceDescription) {
      alert("Please select a room and enter a description.");
      return;
    }
  
    const requestData = {
      description: serviceDescription,
      housekeeping: type === 'housekeeping',
      maintenance: type === 'maintenance',
      roomService: type === 'room service',
      reservations: selectedRoom,
      email: userEmail,
      timestamp: new Date()
    };
  
    try {
      const docId = await submitServiceRequest(requestData);
      alert(`Service request submitted! ID: ${docId}`);
      setServiceDescription('');
      setSelectedRoom(null);
    } catch (error) {
      console.error("Failed to submit service request:", error);
      alert("Failed to submit service request.");
    }
  };  

  // Return the JSX layout of the component
  return (
    <div style={styles.container}>
      <div style={styles.tabContainer}>
        <button onClick={() => setSelectedTab('availability')} style={styles.tabButton}>Availability</button>
        <button onClick={() => setSelectedTab('addons')} style={styles.tabButton}>Add-Ons</button>
        <button onClick={handleHousekeepingClick} style={styles.tabButton}>Request Housekeeping</button>
        <button onClick={handleMaintenanceClick} style={styles.tabButton}>Request Maintenance</button>
        <button onClick={() => handleRoomServiceClick()} style={styles.tabButton}>Request Room Service</button>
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

      { /* This is the pop-up for when you click on the request maintenance/housekeeping */}
      {showModel && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h3>Request {requestType.charAt(0).toUpperCase() + requestType.slice(1)}</h3>
            <label>
              Room Number:
              <input 
                type="text" 
                value={selectedRoom || ''} 
                onChange={(e) => setSelectedRoom(e.target.value)} 
                style={styles.inputField}
              />
            </label>
            <br />
            <label>
              Description:
              <textarea 
                value={serviceDescription} 
                onChange={(e) => setServiceDescription(e.target.value)} 
                rows="4" 
                style={{ ...styles.inputField, width: '80%' }} 
              />
            </label>
            <br />
            <button 
              onClick={() => handleServiceRequest(requestType)} 
              style={styles.serviceButton}
            >
              Submit Request
            </button>
            <button 
              onClick={() => setShowModel(false)} 
              style={styles.cancelButton}
            >
              Cancel
            </button>
          </div>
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
  },
  serviceButton: {
    margin: '0.5rem',
    padding: '0.75rem 1.5rem',
    backgroundColor: '#007BFF',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  modelOverlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modelContent: {
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '10px',
    width: '400px',
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: '1rem',
    padding: '0.5rem 1rem',
    backgroundColor: '#dc3545',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  }  
};

export default PostLoginUser;
