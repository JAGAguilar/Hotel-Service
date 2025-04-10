import React from 'react';
import ReactDOM from 'react-dom/client'; // Use createRoot for React 18
import './index.css'; // Optional global styling
import App from './App';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, deleteDoc, getDocs, getDoc, updateDoc, setDoc,onSnapshot, query, where, doc, Timestamp } from "firebase/firestore";
import { getAuth } from 'firebase/auth';
import { useNavigate,useLocation } from 'react-router-dom';
import { httpsCallable} from 'firebase/functions'

const functions = require('firebase-functions')
const admin = require('firebase-admin')
admin.initializeApp()
exports.isAdmin = functions.https.onCall(async(data,context) =>{
   // Check if the user is authenticated
   if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'You must be authenticated to call this function.');
  }

  try {
    // Get the user's ID token from the client context
    const token = context.auth.token;

    // Verify the ID token and get the user's claims
    const decodedToken = await admin.auth().verifyIdToken(token);

    // Check if the custom claim 'admin' is true
    if (decodedToken.admin === true) {
      return { isAdmin: true };
    } else {
      return { isAdmin: false };
    }
  } catch (error) {
    console.error('Error verifying ID token:', error);
    throw new functions.https.HttpsError('internal', 'Error verifying user token.');
  }
})
const firebaseConfig = { // Firebase config
  apiKey: "AIzaSyB0DQoeUlm0vnSMjk-OSwqIRjnX4zuuU0g",
  authDomain: "team4-d0e20.firebaseapp.com",
  projectId: "team4-d0e20",
  storageBucket: "team4-d0e20.firebasestorage.app",
  messagingSenderId: "975664857316",
  appId: "1:975664857316:web:b4860ed7c18dc24226ecf1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Exporting necessary Firebase functionalities
export { db, getFirestore, collection, addDoc, getDocs, deleteDoc,updateDoc,
  getDoc, setDoc, query, where, doc, Timestamp,onSnapshot, 
  auth, useNavigate,useLocation, admin,functions,httpsCallable};

// Use createRoot to render the app
const root = ReactDOM.createRoot(document.getElementById('root')); // Create the root using createRoot
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);