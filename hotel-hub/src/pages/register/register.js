import React, { useState } from 'react';
import { db ,addDoc, collection } from '../../index.js';
import { auth } from '../../index.js';
import{createUserWithEmailAndPassword} from 'firebase/auth';
function Register() {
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
    } catch (error) {
      // Show error message if something goes wrong
      alert("Error: " + error.message);
    }
  };

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Register Page</h1>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '0.5rem' }}>
          <label>Name: </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div style={{ marginBottom: '0.5rem' }}>
          <label>Email: </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div style={{ marginBottom: '0.5rem' }}>
          <label>Password: </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </div>
        <button type="submit">Register</button>
      </form>
    </div>
  );
}

export default Register;
