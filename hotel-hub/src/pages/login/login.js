import React, { useState } from 'react';
import{ db, collection, addDoc, getDocs, query, where } from '../../index.js';




function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');


  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(email);
    console.log(password);
    alert(`Logged in with email: ${email}`);
    loginUser();

    const query = query(collection(db, "rooms"), where)
  
  };

  async function loginUser(){
    const userID = document.getElementById("userID").value // useremal
    const userEmail =  document.getElementById("")
    try{
      const userCol = collection(db, "admin")
     
  

    }catch(error){

    }
  }

  return (
    <div style={{ padding: '1rem' }}>
      <h1>Login Page</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Email:</label>
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        <div>
          <label>Password:</label>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        <button type="submit">Login</button>
      </form>
    </div>
  );
}
//
export default Login;
