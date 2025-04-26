import React, { useState } from 'react';
import { db ,addDoc, collection } from '../../index.js';
import { auth } from '../../index.js';
import{createUserWithEmailAndPassword} from 'firebase/auth';
import {  handleEmail } from './emailHandler.js';
import { useNavigate } from 'react-router-dom';
function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Use async/await for handling the form submission asynchronously
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent form from refreshing the page
    const { email, password, name } = formData;
    try {
      //Register user with Firebase Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      // Add user data to Firestore 'users' collection
      await addDoc(collection(db, "users"), {
        uid: user.uid,
        name: formData.name,
        email: formData.email,
        password: formData.password, // Remember: this should be securely hashed in a real app
        admin: false,
      });

      // Show success message after adding the document
      alert(`Registration successful! Welcome, ${formData.name}`);
      /* Send verification email here */
      
      /*handleEmail(formData.name, formData.email);*/

      navigate('/login');
    } catch (error) {
      // Show error message if something goes wrong
      alert("Error: " + error.message);
    }
  };

  return (
    <div style={styles.container}>
      
      <div style={styles.formContainer}>
      <h1 style={styles.title}>Register Page</h1>
      <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Name: </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            style={styles.input}
          />
        
        
          <label style={styles.label}>Email: </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            style={styles.input}
          />
        
        
          <label style={styles.label}>Password: </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            style={styles.input}
          />
       
        <button type="submit" style={styles.button}>Register</button>
      </form>
      </div>
    </div>
  );
}

// Styles
const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: '#f8f8f8'
  },
  formContainer: {
    width: '350px',
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '8px',
    boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.1)',
    textAlign: 'center' // Centers the title
  },
  title: {
    fontSize: '2rem', // Large text for "Login"
    marginBottom: '1rem'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left' // Aligns labels to the left
  },
  label: {
    fontSize: '0.9rem',
    marginBottom: '5px',
    color: '#333'
  },
  input: {
    padding: '10px',
    marginBottom: '15px',
    border: '1px solid #ccc',
    borderRadius: '5px',
    fontSize: '1rem',
    width: '100%',
    backgroundColor: '#f4f4f4'
  },
  button: {
    padding: '12px',
    backgroundColor: '#222',
    color: '#fff',
    fontSize: '1rem',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer',
    marginTop: '10px',
    width: '100%'
  },
  links: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '15px'
  },
  link: {
    fontSize: '0.9rem',
    color: '#333',
    textDecoration: 'none',
    cursor: 'pointer'
  }
};
export default Register;
