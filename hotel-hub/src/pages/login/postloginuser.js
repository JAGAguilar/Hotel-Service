import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth, getDoc, doc } from '../../index.js';
import { submitServiceRequest } from './user_service_request.js';
import { reservationCheckIn, reservationCheckOut } from '../booking/checkIn'
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
// Import specific icons from the react-icons library to display visual icons on the UI
//import { FaSignInAlt, FaSignOutAlt, FaStar, FaConciergeBell, FaKey, FaEdit, FaEllipsisH, FaBell, FaCog } from 'react-icons/fa';

function PostLoginUser() {
  const [availability, setAvailability] = useState([]);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [selectedRoom, setSelectedRoom] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [requestType, setRequestType] = useState('');

  // State to display dummy information upon clicking icons
  const [displayInfo, setDisplayInfo] = useState(null);
  const [totalPoints, setTotalPoints] = useState(0); // ✅ New state for total loyalty points

  const navigate = useNavigate();

  const roomTypes = {
    "standard king": {
      name: "Standard King",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6520-hor-wide.jpg"
    },
    "double deluxe": {
      name: "Double Deluxe",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestroom-6523-hor-wide.jpg"
    },
    "suite": {
      name: "Suite",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0009-hor-wide.jpg"
    },
    "single": {
      name: "Single",
      image: "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single3_0423.jpg"
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserEmail(user.email);
        fetchAvailability(user.email);
  
        // This actually finds the names and sets them accordingly
        const q = query(collection(db, "users"), where("uid", "==", user.uid));
        const querySnapshot = await getDocs(q);
  
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0]; 
          const userData = userDoc.data();
          console.log("Found user data:", userData);
          setUserName(userData.name || "User");
        } else {
          console.log("No matching user document found.");
          setUserName("User");
        }
      } else {
        console.log("No user is signed in.");
        setUserEmail(null);
        setUserName("User");
      }
    });
  
    return () => unsubscribe();
  }, []);
  

  const fetchAvailability = async (email) => {
    try {
      const availabilityRef = collection(db, "availability");

      // Create a query to filter availability data based on user's email
      const availabilityQuery = query(
        availabilityRef,
        where("email", "==", email),
        where("active", "==", true)
      );

      // Execute the query and get the documents. {edited to include doc.id}
      const availabilitySnapshot = await getDocs(availabilityQuery);
      if (!availabilitySnapshot.empty) {
        const availabilityData = availabilitySnapshot.docs.map(doc => ({
          id: doc.id, ...doc.data()
        }));
        setAvailability(availabilityData);

        // ✅ Calculate total loyalty points
        const total = availabilityData.reduce((sum, item) => sum + (item.loyaltyPoints || 0), 0);
        setTotalPoints(total);
      } else {
        console.log("No availability found for this user.");
      }
    } catch (error) {
      console.error("Error fetching availability:", error);
    }
  };

  const addOns = [
    { name: "Extra Pillows", price: 5, image: "https://imgur.com/ojXxdWz.png" },
    { name: "Extra Towels", price: 5, image: "https://images.ctfassets.net/9hll0m1ctx1b/5p97qIDMvVFN99YHtud40T/79b3ec2e3ba73f57dae4dafaf37fefae/white-towels.jpg?w=1000&h=667&q=80&fm=webp" },
    { name: "Extra Blankets", price: 10, image: "https://imgur.com/xq77vtV.png" },
    { name: "Breakfast per Day", price: 20, image: "https://imgur.com/ZPZLIp8.png" },
    { name: "Valet Parking", price: 30, image: "https://imgur.com/3Etcssf.png" },
    { name: "Memory Foam Mattress", price: 75, image: "https://m.media-amazon.com/images/I/81q5HqHdu4L._AC_SL1500_.jpg" },
    { name: "Stocked Mini Fridge (Non-Alcoholic) per Day", price: 50, image: "https://imgur.com/T709O13.png" },
    { name: "Stocked Mini Fridge (Alcoholic) per Day", price: 75, image: "https://imgur.com/jg7SMzC.png" }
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

  const handleCheckIn = async (reservation) => {
    const reservationId = reservation.id;
    console.log("Check In button pressed for this reservation", reservation.id);
    const success = await reservationCheckIn(reservationId);

    if (success) {
      navigate(`/reservation-checkedIn/${reservationId}`);
    } else {
      alert("Check-in failed. Please try again.");
    }
  }

  const handleCheckOut = async (reservation) => {
    console.log("Check Out button pressed for this reservation", reservation.id);
    const success = await reservationCheckOut(reservation);
  }

  return (
    <div style={styles.container}>
      {/* ✅ Floating panel for total loyalty points */}
      <div style={styles.loyaltyPanel}>
        <p style={styles.loyaltyText}><strong>Total Loyalty Points:</strong> {totalPoints}</p>
      </div>

      <div style={styles.wrapper}>
        <h1 style={styles.welcome}>Welcome, {userName}!</h1>

        <div style={styles.tabContainer}>
          <button onClick={() => setSelectedTab('availability')} style={styles.tabButton}>
            Availability
          </button>
          <button onClick={() => setSelectedTab('addons')} style={styles.tabButton}>
            Add-Ons
          </button>
        </div>

        {selectedTab === 'availability' ? (
          <div style={styles.headingBox}>
<h2 style={styles.heading}>Your Availability</h2>          </div>
        ) : (
          <h2 style={styles.heading}>Hotel Room Add-Ons & Pricing</h2>
        )}
      </div>

      {selectedTab === 'availability' ? (
        availability.length > 0 ? (
          availability.map((avail, index) => (
            <div key={index} style={styles.card}>
              <p><strong>Room Number:</strong> {avail.roomNumber}</p>
              {avail.image && (
                <img src={avail.image} alt="Room" style={styles.roomImage} />
              )}
              {avail.bookedRooms && (
                <div style={{ marginTop: '1rem' }}>
                  <p><strong>Room(s) Booked:</strong></p>
                  {Object.entries(avail.bookedRooms).map(([type, quantity]) => {
                    const roomInfo = roomTypes[type.trim().toLowerCase()];
                    return (
                      <div key={type} style={{ marginBottom: '1rem' }}>
                        {roomInfo?.image && (
                          <img src={roomInfo.image} alt={roomInfo.name} style={styles.roomImage} />
                        )}
                        <p><strong>Type:</strong> {roomInfo?.name || type}</p>
                        <p><strong>Quantity:</strong> {quantity}</p>
                      </div>
                    );
                  })}
                </div>
              )}
              <p><strong>Loyalty Points:</strong> {avail.loyaltyPoints || 0}</p>
              <p><strong>Active:</strong> {avail.active ? 'Yes' : 'No'}</p>
              <p><strong>Check-In:</strong> {avail.checkIn.toDate().toString()}</p>
              <p><strong>Check-Out:</strong> {avail.checkOut.toDate().toString()}</p>

              <div style={styles.buttonGroup}>
                <button onClick={() => handleCheckIn(avail)} style={styles.actionButton}>Check-In</button>
                <button onClick={() => handleCheckOut(avail)} style={styles.actionButton}>Check-Out</button>
                <button onClick={handleHousekeepingClick} style={styles.actionButton}>Housekeeping</button>
                <button onClick={handleMaintenanceClick} style={styles.actionButton}>Maintenance</button>
              </div>
            </div>
          ))
        ) : (
          <p style={{ fontStyle: 'italic' }}>No availability found for this user.</p>
        )
      ) : (
        <div>
          {addOns.map((addOn, index) => (
            <div key={index} style={styles.card}>
              <img
                src={addOn.image}
                alt={addOn.name}
                style={styles.addOnImage}
              />
              <label style={styles.addOnLabel}>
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
          <h3 style={{ marginTop: '1.5rem', fontWeight: '600' }}>
            Total: ${calculateTotal()}
          </h3>
        </div>
      )}

    {/* This is the pop-up for when you click on the request maintenance/housekeeping */}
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

const styles = {
  container: {
    position: 'relative',
    padding: '2rem',
    textAlign: 'center',
    fontFamily: 'Arial, sans-serif',
    backgroundImage: 'url("https://images.unsplash.com/photo-1501117716987-c8e1ecb0e76c?auto=format&fit=crop&w=1950&q=80")',
    backgroundSize: 'cover',
    minHeight: '100vh'
  },
  loyaltyPanel: {
    position: 'absolute',
    top: '1.5rem',
    right: '2rem',
    backgroundColor: '#D8C3A5',
    padding: '0.75rem 1.25rem',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    fontWeight: '600',
    zIndex: 10
  },
  loyaltyText: {
    margin: 0,
    fontSize: '1.15rem',
    color: '#2c3e50',
    fontWeight: '700',
    letterSpacing: '0.5px'
  },
  wrapper: {
    maxWidth: '700px',
    margin: '0 auto',
    textAlign: 'left',
  },
  welcome: {
    fontSize: '3.5rem',
    fontWeight: '800',
    color: '#FFC0CB',
    textShadow: '2px 2px 8px rgba(0,0,0,0.5)',
    marginBottom: '2.5rem'
  },
  tabContainer: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
  },
  tabButton: {
    padding: '0.75rem 1.5rem',
    fontWeight: '600',
    fontSize: '1rem',
    border: '1px solid #aaa',
    borderRadius: '10px',
    backgroundColor: '#ffffffdd',
    cursor: 'pointer',
    transition: 'all 0.3s ease-in-out',
  },
  heading: {
    backgroundColor: '#EAD8C0',
    padding: '2rem',
    borderRadius: '40px',
    display: 'inline-block',
    marginBottom: '2rem',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
    textAlign: 'center'
    
  },
  card: {
    backgroundColor: '#f2e4cf',
    backdropFilter: 'blur(8px)',
    padding: '1.5rem',
    margin: '1rem auto',
    borderRadius: '16px',
    maxWidth: '700px',
    boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
    textAlign: 'left'
  },
  roomImage: {
    width: '100%',
    height: '200px',
    objectFit: 'cover',
    borderRadius: '12px',
    margin: '1rem 0'
  },
  addOnImage: {
    width: '100%',
    height: '180px',
    objectFit: 'cover',
    borderRadius: '12px',
    marginBottom: '1rem'
  },
  addOnLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: '500',
    fontSize: '1rem'
  },
  inputField: {
    marginLeft: '10px',
    width: '60px',
    height: '30px',
    borderRadius: '6px',
    border: '1px solid #ccc',
    textAlign: 'center',
  },
  buttonGroup: {
    display: 'flex',
    height: '50px',
    marginTop: '2rem',
    gap: '1rem',
  },
  actionButton: {
    backgroundColor: '#d4edda',
    color: '#155724',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  serviceButton: {
    backgroundColor: '#2c3e50',
    color: '#fff',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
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
