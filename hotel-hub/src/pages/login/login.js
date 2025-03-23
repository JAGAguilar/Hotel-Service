import React, { useState } from 'react';
import{ db, auth, getDoc, doc } from '../../index.js';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';


function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);


  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(email);
    console.log(password);
    const userCred = await loginUser(email, password) // return userCredentials
    
    console.log("User logged in: ", userCred.user.uid)
    setIsLoggedIn(true);
    //reseting form values
    setEmail("") //
    setPassword("")

    //getting user data for admin status
    try {
      const userDoc = doc(db,"users", userCred.user.uid)
      const userSnap = await getDoc(userDoc)
      if (userSnap.exists()) {
        console.log("User Data: ", userSnap.data());
        console.log("User Snapshot:", userSnap);
        console.log("User Data:", userSnap.data());

        const adminStatus = userSnap._document.data.value.mapValue.fields.admin.booleanValue;
        console.log("Admin Status:", adminStatus);

        // const userData = JSON.parse(JSON.stringify(userSnap.data()));
        // document.getElementById("greeting").innerHTML = "<h2> Hi, " + userData.name + "</h2>"
        // console.log(userData.name)
        
        // console.log("Admin Email: ", userData.email)

        // //const userData = { ...userSnap.data() };
        

        
        

        // Redirect based on user role
      if (adminStatus) {
        // Redirect admin
        window.location.href = "/postloginadmin";
      } else {
        // Redirect regular user
        window.location.href = "/postloginuser";
      }

        //return userSnap.data();  Not currently functional
      //   console.error(`Admin Status: ${String(userData.admin)}`);
      //   if (userData.admin !== undefined) {
      //     console.error(`Admin Status: ${String(userData.admin)}`);
      //     console.error("Admin Status Test: ", true); // Does this show up?

      //   } else {
      //     console.log("Admin Status field missing in Firestore document.");
      //   }
      // } else {
      //   console.log("No user document found for:", userCred.user.uid);
      // 
      }
    }catch(error) {
      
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
  async function logOut(){ // unused logout functionality, needs button and redirectoin back to guest home page
    
    try{
        await signOut(auth)
        //optional redirection window.location.href = "homepage"
        console.log("User logged out")

    }catch(error){
      console.error("Logout error: " + error.message);
    }
  }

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
              <button type="submit" style={styles.button}>Sign In</button>
              <div style={styles.links}>
                <span style={styles.link} role="button">Forgot password?</span>
                <span style={styles.link} role="button">Register?</span>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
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

export default Login;
