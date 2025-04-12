import React from 'react';
import ReactDOM from 'react-dom/client'; // Use createRoot for React 18
import './index.css'; // Optional global styling
import App from './App';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, deleteDoc,
   getDocs, getDoc, updateDoc, setDoc,onSnapshot, 
   query, where, doc, Timestamp } from "firebase/firestore";
import { getAuth } from 'firebase/auth';
import { useNavigate,useLocation } from 'react-router-dom';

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
  auth, useNavigate,useLocation};

// Use createRoot to render the app
const root = ReactDOM.createRoot(document.getElementById('root')); // Create the root using createRoot
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);