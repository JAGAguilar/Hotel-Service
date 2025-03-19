import React from 'react';
import ReactDOM from 'react-dom';
import './index.css'; // Optional global styling
import App from './App';
import { initializeApp } from 'firebase/app';

// Import the functions you need from the SDKs you need
//import { getFirestore } from 'firebase/firestore';
import { getAuth } from "firebase/auth";
import { getFirestore, collection, addDoc } from 'firebase/firestore';

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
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

export {db, collection, addDoc}
export const auth = getAuth(app)
export default app



ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);
