import React from 'react';
import { useNavigate } from 'react-router-dom';

function PostLoginAdmin() {
  const navigate = useNavigate();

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
};

export default PostLoginAdmin;
