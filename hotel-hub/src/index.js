import React from 'react'
import ReactDOM from 'react-dom'
import './index.css' // Optional global styling
import App from './App'
import { initializeApp } from "firebase/app"
import { getFirestore, collection, addDoc, getDocs, getDoc, setDoc, query, where, doc, Timestamp}  from "firebase/firestore"//long list of shit I'm 
import { getAuth } from 'firebase/auth'

const firebaseConfig = {//the database connection
  apiKey: "AIzaSyB0DQoeUlm0vnSMjk-OSwqIRjnX4zuuU0g",
  authDomain: "team4-d0e20.firebaseapp.com",
  projectId: "team4-d0e20",
  storageBucket: "team4-d0e20.firebasestorage.app",
  messagingSenderId: "975664857316",
  appId: "1:975664857316:web:b4860ed7c18dc24226ecf1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)
const auth = getAuth(app);

export { db, getFirestore, collection, addDoc, getDocs, getDoc, setDoc, query, where, doc, Timestamp, auth} //same long ass list exported
ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
)