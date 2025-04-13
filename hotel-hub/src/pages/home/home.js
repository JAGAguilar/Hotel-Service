import React, {useState} from 'react';
import { useNavigate } from 'react-router-dom';
import "./home.css"; // Ensure this CSS file exists for styling

function Home() {

  const navigate = useNavigate();

  const handleViewReservationClick = () => {
    navigate('/reservationPage');
  };
  const handleViewResourcesClick = () => {
    navigate('/resources');
  };
  const handleGoToBookingClick = () => {
    navigate('/book');
  };
  const handleGoToAboutUsClick = () => {
    navigate('/aboutus');
  };

  return (
    <div className="home-container">
      <h1 className="title">Hotel Hub</h1>

       {/* About Us Section */}
       <div className="about-us-container">
        <h2></h2>
        <p>
          Welcome to <strong>Hotel Hub</strong>, your perfect destination for comfort and luxury. 
          Our mission is to provide an exceptional stay experience with top-notch service and elegant accommodations.
        </p>
        <p>
          Whether you're here for business or leisure, we ensure a memorable and relaxing stay.
          Explore our booking options, check out resources, or log in to manage your account.
        </p>
      </div>

      {/* Button Container */}
      <div className="button-container">
        <div className="button-item">
          <h2>Book A Room</h2>
          <button onClick={handleGoToBookingClick}>View Booking</button>
        </div>
        <div className="button-item">
          <h2>Check Your Reservation</h2>
          <button onClick={handleViewReservationClick}>View Reservation</button>
        </div>
        <div className="button-item">
          <h2>Hotel Amenities</h2>
          <button onClick={handleViewResourcesClick}>View Amenities</button>
        </div>
        <div className="button-item">
          <h2>About Us</h2>
          <button onClick={handleGoToAboutUsClick}>View About Us</button>
        </div>
      </div>

      {/* Hero Image */}
      <div className="hero">
        <img
          src="https://t4.ftcdn.net/jpg/08/09/07/01/240_F_809070134_Bt1iF04VqGdvopJZ2ho2l4LpdWUgyqps.jpg"
          alt="Main Hotel"
        />
      </div>

      {/* Getting Here Section */}
      <div className="getting-here-container">
        <div className="location-info">
          <h4>OUR LOCATION</h4>
          <h2>GETTING HERE</h2>
          <p>
            Hotel Hub<br />
            Clear Creek Canyon Road,<br />
            Golden, Colorado, USA, 80403<br />
            Tel: <a href="tel:+13032713650">+1 (303) 271-3650</a>
          </p>
          <ul>
            <li>✈️ Denver International Airport - 42 Miles</li>
            <li>✈️ Rocky Mountain Metropolitan Airport - 27 Miles</li>
            <li> Downtown Denver - 23 Miles</li>
            <li> Golden Square - 7 Miles</li>
          </ul>
        </div>
        <div className="map-container">
          <iframe
            title="Google Map"
            src="https://www.google.com/maps?q=Clear+Creek+Canyon+Rd,+Golden,+CO+80403&output=embed"
            width="100%"
            height="350"
            style={{ border: 0, borderRadius: '10px' }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>
      </div>

      <div className="feature-section">
      <div className="feature-text">
        <h2>Get Away from the City</h2>
        <p>
          Nestled in the scenic beauty of Golden, Colorado, our location on Clear Creek Canyon Road offers guests direct access to hiking trails, mountain biking, and the relaxing sounds of nature. It's the perfect place to recharge and reconnect with the great outdoors.
        </p>
      </div>
      <div className="feature-image">
        <img src="https://t3.ftcdn.net/jpg/04/02/63/40/240_F_402634064_pg0TagW2zj2QSai9WVsvNlK0GyMpMOD1.jpg" alt="Clear Creek Escape" />
      </div>
    </div>

    </div>
  );
}

export default Home;
