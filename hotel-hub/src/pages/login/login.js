import React, { useState } from 'react';
import{ db, auth, collection, addDoc, getDocs, query, where } from '../../index.js';
import { signInWithEmailAndPassword } from 'firebase/auth';




function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');


  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(email);
    console.log(password);
    alert(`Logged in with email: ${email}`);
    loginUser();

    const userQuery = query(collection(db, "admin"), where("email","==", email), where("password", "==", password))
    const userSnapshot = await getDocs(userQuery);

    if (userSnapshot.empty){
      alert("Invalid username or password")
      return
    }
    const user =  userSnapshot.docs.map(doc=>({
      id: doc.id, 
      ... doc.data()
    }))
    console.log("User: ", user.email, " logged in");

  
  };

  async function loginUser(email, password){
    
    try{
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
     
  

    }catch(error){
      console.error("Login error: " + error.message);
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
