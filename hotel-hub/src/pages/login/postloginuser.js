import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth } from '../../index.js';

function PostLoginUser() {
  const [availability, setAvailability] = useState([]);
  const [userEmail, setUserEmail] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [displayInfo, setDisplayInfo] = useState(null);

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
      <div style={styles.tabContainer}>
        <button onClick={() => setSelectedTab('availability')} style={styles.tabButton}>
          Availability
        </button>
        <button onClick={() => setSelectedTab('addons')} style={styles.tabButton}>
          Add-Ons
        </button>
      </div>

      {selectedTab === 'availability' ? (
        <div>
          <h2 style={styles.heading}>Your Availability</h2>
          {availability.length > 0 ? (
            availability.map((avail, index) => (
              <div key={index} style={styles.card}>
                <p><strong>Room Number:</strong> {avail.roomNumber}</p>
                <p><strong>Active:</strong> {avail.active ? 'Yes' : 'No'}</p>
                <p><strong>Check-In:</strong> {avail.checkIn.toDate().toString()}</p>
                <p><strong>Check-Out:</strong> {avail.checkOut.toDate().toString()}</p>
              </div>
            ))
          ) : (
            <p style={{ fontStyle: 'italic' }}>No availability found for this user.</p>
          )}
        </div>
      ) : (
        <div>
          <h2 style={styles.heading}>Hotel Room Add-Ons & Pricing</h2>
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
    padding: '2rem',
    textAlign: 'center',
    fontFamily: 'Arial, sans-serif',
    backgroundImage: 'url("https://images.unsplash.com/photo-1501117716987-c8e1ecb0e76c?auto=format&fit=crop&w=1950&q=80")',
    backgroundSize: 'cover',
    minHeight: '100vh'
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'center',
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
    fontSize: '1.8rem',
    fontWeight: '700',
    marginBottom: '1.5rem',
    color: '#222',
    textShadow: '0 1px 2px rgba(0,0,0,0.1)'
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    padding: '1.5rem',
    margin: '1rem auto',
    borderRadius: '16px',
    maxWidth: '700px',
    boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
    textAlign: 'left'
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
  }
};

export default PostLoginUser;
