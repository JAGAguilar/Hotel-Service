import React from 'react';
import './App.css'; // Optional CSS import

function App() {
  return (
    <div className="launch-page">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>Hotel Hub</h2>
        <nav>
          <ul>
            <li><a href="#login">Login</a></li>
            <li><a href="#book">Book</a></li>
            <li><a href="#policy">Policy Page</a></li>
            <li><a href="#resources">Resources</a></li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <h1>Welcome to Hotel Hub</h1>
        <p>
          Visit our official site:{" "}
          <a
            href="https://www.hotelhub.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            HotelHub.com
          </a>
        </p>
        <div className="hero">
          <img
            src="https://via.placeholder.com/800x400"
            alt="Main Hotel Lobby"
          />
        </div>
        <div className="image-grid">
          <img src="https://via.placeholder.com/200x200" alt="Hotel Interior 1" />
          <img src="https://via.placeholder.com/200x200" alt="Hotel Interior 2" />
          <img src="https://via.placeholder.com/200x200" alt="Hotel Interior 3" />
          <img src="https://via.placeholder.com/200x200" alt="Hotel Interior 4" />
          <img src="https://via.placeholder.com/200x200" alt="Hotel Interior 5" />
        </div>
      </main>
    </div>
  );
}

export default App;
