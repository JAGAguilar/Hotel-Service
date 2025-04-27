import React, { useState, useEffect } from 'react';
import { db, collection, query, where, getDocs, auth} from '../../index.js';
// Import specific icons from the react-icons library to display visual icons on the UI
import { FaSignInAlt, FaSignOutAlt, FaConciergeBell, FaEdit, FaCog, FaMoneyBill } from 'react-icons/fa';
import { TbReportAnalytics } from "react-icons/tb";
import {logOut} from './login'; //importing logout function 
import { useNavigate } from 'react-router-dom';
import { getAllServiceRequests, updateServiceRequest, deleteServiceRequest } from './admin_service_request.js';
import { generateInvoiceReport } from '../booking/generateReports.js';


// Define the main React functional component
function PostLoginAdmin(){

  // State to hold user's availability information from Firestore
  const [availability, setAvailability] = useState([]);
  // State to store current logged-in admin's email
  const [userEmail, setUserEmail] = useState('');
  // State to display dummy information upon clicking icons
  const [displayInfo, setDisplayInfo] = useState(null);
  const [filteredRequests, setFilteredRequests] = useState([]);  
  const [reportData, setReportData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();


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

  const handleEdit = async (req) => {
    const newDesc = prompt('Edit description:', req.description);
    if (newDesc !== null) {
      await updateServiceRequest(req.id, { description: newDesc });
      // Refresh whichever list is showing
      const filterType = req.housekeeping ? 'housekeeping' : 'maintenance';
      fetchAndShowRequests(filterType);
    }
  };
  
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this request?")) {
      await deleteServiceRequest(id);
      const updatedList = filteredRequests.filter(r => r.id !== id);
      setFilteredRequests(updatedList);
    }
  };  

  const fetchAndShowRequests = async (filterType) => {
    try {
      const allRequests = await getAllServiceRequests();
  
      let filtered = [];
      if (filterType === 'housekeeping') {
        filtered = allRequests.filter(req => req.housekeeping);
      } else if (filterType === 'maintenance') {
        filtered = allRequests.filter(req => req.maintenance);
      }
  
      setFilteredRequests(filtered);
      setDisplayInfo(
        filterType === 'housekeeping' ? 'Housekeeping Requests' : 'Maintenance Requests'
      );
    } catch (error) {
      console.error('Error fetching service requests:', error);
    }
  };

  const handleGenerateReport = async () => {
    const data = await generateInvoiceReport();
    setReportData(data);
    setShowModal(true);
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
          <button style={styles.iconItem} onClick={() => navigate('/admin-checkIn')}>
            <FaSignInAlt style={styles.iconCircle} />
            <span>Check In</span>
          </button>

          {/* Button for Check Out icon */}
          <button style={styles.iconItem} onClick={() => navigate('/admin-checkOut')}>
            <FaSignOutAlt style={styles.iconCircle} />
            <span>Check Out</span>
          </button>

          {/* Button for Loyalty Program icon */}
          <button style={styles.iconItem} onClick={() => fetchAndShowRequests('maintenance')}>
            <FaCog style={styles.iconCircle} />
            <span>Maintenance</span>
          </button>

          {/* Button for House Keepings icon */}
          <button style={styles.iconItem} onClick={() => fetchAndShowRequests('housekeeping')}>
            <FaConciergeBell style={styles.iconCircle} />
            <span>House Keeping</span>
          </button>

          {/* Button for Financial Information */}
          <button style={styles.iconItem} onClick={handleGenerateReport}>
            <FaMoneyBill style={styles.iconCircle} />
            <span>Finances</span>
          </button>

          {/* Button for Modify Reservation icon */}
          <button style={styles.iconItem} onClick={() => navigate('/reservations') }>
            <FaEdit style={styles.iconCircle} />
            <span>Modify Reservation</span>
          </button>

          {/* Button for More icon
          */}
           <button style={styles.iconItem} onClick={() => handleClick('Analytics: Dummy more options details')}>
            <TbReportAnalytics  style={styles.iconCircle} />
            <span>Anayltics</span>
          </button>
          
        </div>

        {/* Section to display dummy data when an icon is clicked */}
        {displayInfo && (
          <div style={styles.displaySection}>
            <h3>{displayInfo}</h3>
            {filteredRequests.map(req => (
              <div key={req.id} style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '6px', marginBottom: '10px' }}>
                <p><strong>Room:</strong> {req.reservations}</p>
                <p><strong>Description:</strong> {req.description}</p>
                <button onClick={() => handleEdit(req)}>Edit</button>
                <button onClick={() => handleDelete(req.id)} style={{ marginLeft: '10px', color: 'red' }}>Complete</button>
              </div>
            ))}
            <button style={styles.closeButton} onClick={() => setDisplayInfo(null)}>Close</button>
          </div>
        )}

        {/* Invoice Report Modal */}
        {showModal && ( // Only render the modal if showModal is true
          <div style={styles.modalOverlay}> {/* Modal overlay with dark background */}
            <div style={styles.modalContent}> {/* The actual white modal box */}
              <h2>Invoice Report</h2>

              {/* Table to display invoice data */}
              <table border="1" cellPadding="8" style={{ width: '100%', marginBottom: '30px' }}>
                <thead>
                  <tr> {/* Table header row */}
                    <th>Reservation ID</th>
                    <th>Email</th>
                    <th>Date</th>
                    <th>Subtotal</th>
                    <th>Tax</th>
                    <th>Discount</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {/* Check if there is no data to display */}
                  {reportData.length === 0 ? (
                    <tr>
                      <td colSpan="10" style={{ textAlign: 'center' }}>
                        No invoices found.
                      </td>
                    </tr>
                  ) : (
                    // If there is data, map through each invoice
                    reportData.map(inv => {
                      // Convert Firestore Timestamp to readable string if available
                      const dateStr = inv.date && inv.date.toDate
                        ? inv.date.toDate().toLocaleString()
                        : inv.date || 'N/A';

                      return (
                        <tr key={inv.id}> {/* Render each invoice as a table row */}
                          <td>{inv.ReservationID}</td>
                          <td>{inv.email}</td>
                          <td>{dateStr}</td>
                          <td>${(inv.subTotal || 0).toFixed(2)}</td>
                          <td>${(inv.tax || 0).toFixed(2)}</td>
                          <td>${(inv.discountTotal || 0).toFixed(2)}</td>
                          <td>${(inv.total || 0).toFixed(2)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {/* Close button to hide the modal */}
              <button onClick={() => setShowModal(false)} style={styles.closeButton}>
                Close
              </button>
            </div>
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
  },
  modalOverlay: {
    position: 'fixed',
    top: 0, left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    paddingTop: '40px',           
    overflowY: 'auto',            
  },
  modalContent: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    width: '90%',                 
    maxWidth: '1200px',           
    maxHeight: '90%',             
    overflow: 'auto',             
  },
};


export default PostLoginAdmin;