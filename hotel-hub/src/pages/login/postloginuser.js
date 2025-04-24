import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth } from '../../index.js';

function PostLoginUser() {
  const [availability, setAvailability] = useState([]);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [displayInfo, setDisplayInfo] = useState(null);
  const [totalPoints, setTotalPoints] = useState(0); // ✅ New state for total loyalty points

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
        setUserName(availabilityData[0].name || 'User');
        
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
                <button style={styles.actionButton}>Check-In</button>
                <button style={styles.actionButton}>Check-Out</button>
                <button style={styles.serviceButton}>Request Service</button>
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
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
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
    fontSize: '1rem'
  },
  buttonGroup: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '1.5rem',
    gap: '1rem'
  },
  actionButton: {
    backgroundColor: '#2c3e50',
    color: '#fff',
    border: 'none',
    padding: '0.6rem 1.4rem',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600'
  },
  serviceButton: {
    backgroundColor: '#16a085',
    color: '#fff',
    border: 'none',
    padding: '0.6rem 1.4rem',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600'
  }
};

export default PostLoginUser;
