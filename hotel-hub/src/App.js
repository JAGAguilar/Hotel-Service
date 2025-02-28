import React, { useState } from "react";
import "./App.css"; // Ensure you have styles



function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="launch-page">
      {/* Sidebar */}
      <aside className={`sidebar ${isMenuOpen ? "open" : ""}`}>
        {/* Hotel Logo */}
        <div className="logo-container">
          <img 
          className="logo" 
          src="https://i.pinimg.com/736x/de/f7/b6/def7b694904830d5804ee5975b69e9ed.jpg" 
          alt="Hotel Logo"
          />
        </div>

        {/* Hamburger Menu */}
        <button className="menu-button" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          ☰
        </button>

        {/* Navigation Links */}
        <nav className={`nav-links ${isMenuOpen ? "show" : ""}`}>
          <ul>
          <li><a href="#home"> Home</a></li>
            <li><a href="#login"> Login</a></li>
            <li><a href="#register"> Register</a></li>
            <li><a href="#book"> Booking Page</a></li>
            <li><a href="#resources"> Resources</a></li>
            <li><a href="#admin"> Administration Page</a></li>

          </ul>
        </nav>
      </aside>


      {/* Main Content */}
      <main className="main-content">
      <h1 className="title">Welcome to Hotel Hub</h1>
 
        <div className="hero">
          <img
            src="https://i.pinimg.com/736x/cf/ac/5a/cfac5a9621b75915922aabf962cae8fa.jpg"
            alt="Main Hotel"
          />
        </div>
        
        <div className="image-grid">
          <img src="https://i.pinimg.com/736x/86/cc/e0/86cce03e518422fb17a165d64c50e4f6.jpg" alt="Hotel Interior 1" />
          <img src="https://i.pinimg.com/736x/04/72/81/04728176f9f4317d71ef5b2bbb170a4a.jpg" alt="Hotel Interior 2" />
          <img src="https://i.pinimg.com/736x/19/e8/28/19e828326f61f7c274cdbcf863563dd5.jpg" alt="Hotel Interior 3" />
          <img src="https://i.pinimg.com/736x/ff/64/9c/ff649c756429efc9df1e8779555a68ed.jpg" alt="Hotel Interior 4" />
          <img src="https://i.pinimg.com/474x/f8/de/bd/f8debd2da92d10511134c0211b3a0cf7.jpg" alt="Hotel Interior 5" />
        </div>
      </main>
    </div>

  );
}

export default App;
