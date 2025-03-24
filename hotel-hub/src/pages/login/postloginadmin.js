import React from 'react';
import { useNavigate } from 'react-router-dom';
import {logOut} from './login'; //importing logout function 

function PostLoginAdmin() {
  const navigate = useNavigate();

  const handleLogout = () => {
    // Perform any logout operations here, like clearing local storage or authentication tokens.
    console.log("Logging out...");
    logOut();
    navigate('/login'); // Redirect to login page
  };

  return (
    <div style={styles.container}>
      <h1>Welcome, Admin!</h1>
      <p>You have admin privileges.</p>
      
      <div style={styles.buttonContainer}>
        <button style={styles.button} onClick={() => navigate('/reservations')}>
          View Reservations
        </button>
        <button style={styles.button} onClick={() => navigate('/service_request')}>
          Service Requests
        </button>
        <button style={styles.button} onClick={() => navigate('/finances')}>
          Finances
        </button>
        <button style={styles.logoutButton} onClick={handleLogout}>
          Logout
        </button> 
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
  },
  buttonContainer: {
    marginTop: '20px',
    display: 'flex',
    gap: '10px',
  },
  button: {
    padding: '10px 20px',
    fontSize: '16px',
    cursor: 'pointer',
  },
  logoutButton: {
    padding: '10px 20px',
    fontSize: '16px',
    cursor: 'pointer',
    backgroundColor: 'red',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
  },
};

export default PostLoginAdmin;
