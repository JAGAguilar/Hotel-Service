// Import necessary libraries and components from React and Firebase
import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth, functions,} from '../../index.js';
// Import specific icons from the react-icons library to display visual icons on the UI
import { FaSignInAlt, FaSignOutAlt, FaConciergeBell, FaEdit, FaEllipsisH, FaBell, FaCog, FaMoneyBill } from 'react-icons/fa';
import {logOut} from './login'; //importing logout function 
import { useNavigate } from 'react-router-dom';


// Define the main React functional component
function PostLoginAdmin(){

  // State to hold user's availability information from Firestore
  const [availability, setAvailability] = useState([]);

  // State to store current logged-in admin's email
  const [userEmail, setUserEmail] = useState('');

  // State to display dummy information upon clicking icons
  const [displayInfo, setDisplayInfo] = useState(null);

  const navigate = useNavigate();

  const isAdminCheck = httpsCallable(functions, 'isAdmin')


  // useEffect hook runs once when the component first mounts
  useEffect(() => {
    // Retrieve the currently authenticated user from Firebase Auth
    const user = auth.currentUser
    if (user) {
      // Store user's email into state
      setUserEmail(user.email)
      // Fetch user's availability data based on email
      fetchAvailability(user.email)

      isAdminCheck().then((result)=> {
        setIsAdmin(result.data.isAdmin)
      }).catch((error)=>{
        console.log("Error checking admin status: ", error)
      })
    }
  }, [isAdminCheck]);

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

  // Function to handle clicks on icons, displaying dummy information
  const handleClick = (info) => {
    setDisplayInfo(info);
  };

  const handleLogout = () => {
    // Perform any logout operations here, like clearing local storage or authentication tokens.
    console.log("Logging out...");
    logOut();
    navigate('/login'); // Redirect to login page
  };

  return (
    // Main container div
    <div style={styles.page}>
      {/* Inner container div */}
      <div style={styles.main}>
        {/* Header section with welcome text and icons */}
        <div style={styles.header}>
          <h2 style={{ margin: 0 }}>Welcome, Admin</h2>
          <div>
            <FaBell style={styles.topIcon} />
            <FaCog style={styles.topIcon} />
            <button style={styles.logoutButton} onClick={handleLogout}>Logout</button>
          </div>
        </div>

        {/* Icons/buttons section */}
        <div style={styles.iconsSection}>
          {/* Button for Checking Rooms */}
          <button style={styles.iconItem} onClick={() => navigate('/adminRooms')}>
            <FaEdit style={styles.iconCircle} />
            <span>Rooms</span>
          </button>
          
          {/* Button for Check In icon */}
          <button style={styles.iconItem} onClick={() => handleClick('Check In details: Dummy check-in data')}>
            <FaSignInAlt style={styles.iconCircle} />
            <span>Check In</span>
          </button>

          {/* Button for Check Out icon */}
          <button style={styles.iconItem} onClick={() => handleClick('Check Out details: Dummy check-out data')}>
            <FaSignOutAlt style={styles.iconCircle} />
            <span>Check Out</span>
          </button>

          {/* Button for Loyalty Program icon */}
          <button style={styles.iconItem} onClick={() => handleClick('Maintenance: Dummy loyalty program details')}>
            <FaCog style={styles.iconCircle} />
            <span>Maintenance</span>
          </button>

          {/* Button for Room Service icon */}
          <button style={styles.iconItem} onClick={() => handleClick('Room Service: Dummy room service details')}>
            <FaConciergeBell style={styles.iconCircle} />
            <span>Room Service</span>
          </button>

          {/* Button for Digital Room Key icon */}
          <button style={styles.iconItem} onClick={() => navigate('/finances') }>
            <FaMoneyBill style={styles.iconCircle} />
            <span>Finances</span>
          </button>

          {/* Button for Modify Reservation icon */}
          <button style={styles.iconItem} onClick={() => navigate('/reservations') }>
            <FaEdit style={styles.iconCircle} />
            <span>Modify Reservation</span>
          </button>

          {/* Button for More icon */}
          <button style={styles.iconItem} onClick={() => handleClick('More: Dummy more options details')}>
            <FaEllipsisH style={styles.iconCircle} />
            <span>More</span>
          </button>
        </div>

        {/* Section to display dummy data when an icon is clicked */}
        {displayInfo && (
          <div style={styles.displaySection}>
            <p>{displayInfo}</p>
            <button style={styles.closeButton} onClick={() => setDisplayInfo(null)}>Close</button>
          </div>
        )}


        </div>
      </div>
  );
}

const styles = {
  page: {
    display: 'flex',
    justifyContent: 'center',
    fontFamily: 'Arial, sans-serif',
    minHeight: '100vh',
    backgroundColor: '#ececec',
    padding: '30px'
  },
  main: {
    width: '100%',
    maxWidth: '1200px',
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    padding: '20px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '10px',
    borderBottom: '1px solid #ddd',
    marginBottom: '20px'
  },
  topIcon: {
    fontSize: '20px',
    cursor: 'pointer',
    marginLeft: '15px'
  },
  iconsSection: {
    display: 'flex',
    justifyContent: 'space-around',
    padding: '20px 0',
    flexWrap: 'wrap',
    gap: '10px'
  },
  logoutButton: {
    padding: '8px 12px',
    fontSize: '14px',
    cursor: 'pointer',
    backgroundColor: 'red',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    marginLeft: '15px'
  },
  iconItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '120px',
    cursor: 'pointer',
    background: 'none',
    border: 'none'
  },
  iconCircle: {
    fontSize: '30px',
    padding: '15px',
    backgroundColor: '#fff8b8',
    borderRadius: '50%',
    marginBottom: '5px'
  },
  availability: {
    marginTop: '20px'
  },
  availabilityCard: {
    backgroundColor: '#f8f8f8',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '10px',
    boxShadow: '0px 2px 6px rgba(0,0,0,0.1)'
  },
  displaySection: {
    margin: '20px auto',
    padding: '15px',
    backgroundColor: '#e1f5fe',
    borderRadius: '8px',
    textAlign: 'center'
  },
  closeButton: {
    marginTop: '10px',
    padding: '8px 12px',
    cursor: 'pointer',
    backgroundColor: '#29b6f6',
    color: '#fff',
    border: 'none',
    borderRadius: '4px'
  }
};

// Export the component as default to be used elsewhere
export default PostLoginAdmin;