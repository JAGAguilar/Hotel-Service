import React, { useState } from 'react';
import{ db, auth, collection, query, where, getDocs} from '../../index.js';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { useNavigate, functions, httpsCallable } from '../../index.js';
//import { useNavigate } from 'react-router-dom';  // Import useNavigate for routing


function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate()
  const [greeting, setGreeting] = useState('');
  const checkAdminStatus = httpsCallable(functions, 'isAdmin')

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

      const isAdminResult = await checkAdminStatus()
      const isAdmin = isAdminResult.data.isAdmin
      console.log("Is Admin: ", isAdmin)
  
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
        if (isAdmin) {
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

export default Login;
