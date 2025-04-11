// Don't export `useNavigate` from here anymore
import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, getDoc, updateDoc, setDoc, query, where, Timestamp, onSnapshot } from "firebase/firestore";
import { getAuth } from 'firebase/auth';

const firebaseConfig = { 
  apiKey: "AIzaSyB0DQoeUlm0vnSMjk-OSwqIRjnX4zuuU0g",
  authDomain: "team4-d0e20.firebaseapp.com",
  projectId: "team4-d0e20",
  storageBucket: "team4-d0e20.appspot.com", 
  messagingSenderId: "975664857316",
  appId: "1:975664857316:web:b4860ed7c18dc24226ecf1"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { db, collection, addDoc, getDocs, deleteDoc, doc, getDoc, updateDoc, setDoc, query, where, Timestamp, onSnapshot, auth };

// Use createRoot to render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
