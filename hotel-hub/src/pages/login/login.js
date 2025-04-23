import React, { useState } from 'react';
import{ db, auth, collection, query, where, getDocs} from '../../index.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { useNavigate} from '../../index.js';
//import { useNavigate } from 'react-router-dom';  // Import useNavigate for routing


function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate()
  const [greeting, setGreeting] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(email);
    console.log(password);
    try {
      const userCred = await loginUser(email, password); // Authenticate user
      console.log("User logged in: ", userCred.user.uid);
      setIsLoggedIn(true);
  
      setEmail(""); // Reset form values
      setPassword("");
  
      // Query Firestore to find the document where uid == userCred.user.uid
      const usersRef = collection(db, "users"); 
      const q = query(usersRef, where("uid", "==", userCred.user.uid)); 
      const querySnapshot = await getDocs(q);
  
      if (!querySnapshot.empty) {
        const userDoc = querySnapshot.docs[0]; // Get the first document
        const userData = userDoc.data();
  
        console.log("User Data: ", userData);
        setGreeting(`Hi, ${userData.firstname}`);

        // Redirect based on user role
        if (userData.admin) {
          navigate('/postloginadmin');
        } else {
          navigate('/postloginuser');
        }
      } else {
        console.log("No user document found for UID:", userCred.user.uid);
      }
    } catch (error) {
      console.error("Error during login:", error.message);
    }
  };

  async function loginUser(email, password){ // function to log in user with email and password
    
    try{
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        //optional redirection window.location.href = "homepage"
        alert(`Logged in with email: ${email}`);
        return userCredential

    }catch(error){
      alert('INVALID Email or Password');
      setEmail('')
      setPassword('')
      console.error("Login error: " + error.message);
    }
  }
  onAuthStateChanged(auth, async (user)=> {
    if(user){
        console.log("Logged in User: ", user.email)
        // await fetchUserData(user.uid)
        
    }else{
        console.log("No user is signed in")
    }
  })
 

  return (
    <>
      {!isLoggedIn && ( // Hide login form when logged in
        <div style={styles.container}>
          <div style={styles.formContainer}>
            <h1 style={styles.title}>Login</h1>
            <form onSubmit={handleSubmit} style={styles.form}>
              <label style={styles.label}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Value"
                required
                style={styles.input}
              />
              <label style={styles.label}>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Value"
                required
                style={styles.input}
              />
              <div id="greeting">{greeting && <h2>{greeting}</h2>}</div>
              <button type="submit" style={styles.button}>Sign In</button>
              <div style={styles.links}>
                <span style={styles.link} role="button">Forgot password?</span>
                <span style={styles.link} role="button" onClick={() => navigate("/register")}>Register?</span>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
);
}

export async function logOut(){ // unused logout functionality, needs button and redirectoin back to guest home page
  try{
      await signOut(auth)
      //optional redirection window.location.href = "homepage"
      console.log("User logged out")

  }catch(error){
    console.error("Logout error: " + error.message);
  }
}



// Styles
const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: 'transparent',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  },
  formContainer: {
    width: '360px',
    padding: '2rem',
    borderRadius: '15px',
    backgroundColor: 'rgba(255, 182, 193, 0.25)', // lightpink with transparency
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.2)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    textAlign: 'center',
  },
  

  title: {
    fontSize: '2rem',
    marginBottom: '1.5rem',
    color: '#222',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  label: {
    fontSize: '0.9rem',
    marginBottom: '5px',
    color: '#222',
  },
  input: {
    padding: '10px',
    marginBottom: '15px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    fontSize: '1rem',
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  button: {
    padding: '12px',
    backgroundColor: '#333',
    color: '#fff',
    fontSize: '1rem',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginTop: '10px',
    width: '100%',
    transition: 'background-color 0.3s ease',
  },
  links: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '15px',
  },
  link: {
    fontSize: '0.9rem',
    color: '#222',
    textDecoration: 'none',
    cursor: 'pointer',
  },
};


export default Login;