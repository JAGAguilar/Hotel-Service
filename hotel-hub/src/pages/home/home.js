import React, {useState} from 'react';
import { useNavigate } from 'react-router-dom';
import "./home.css"; // Ensure this CSS file exists for styling

function Home() {

  const navigate = useNavigate();

  const handleViewReservationClick = () => {
    navigate('/ViewReservation');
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
          📍 <strong>Location:</strong> 123 Main Street, El Paso, Texas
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
          <h2>Hotel Amenities</h2>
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

      {/* Image Grid */}
      <div className="image-grid">
        <img src="https://i.pinimg.com/736x/86/cc/e0/86cce03e518422fb17a165d64c50e4f6.jpg" alt="Hotel Interior 1" />
        <img src="https://i.pinimg.com/736x/04/72/81/04728176f9f4317d71ef5b2bbb170a4a.jpg" alt="Hotel Interior 2" />
        <img src="https://i.pinimg.com/736x/19/e8/28/19e828326f61f7c274cdbcf863563dd5.jpg" alt="Hotel Interior 3" />
        <img src="https://i.pinimg.com/736x/ff/64/9c/ff649c756429efc9df1e8779555a68ed.jpg" alt="Hotel Interior 4" />
        <img src="https://i.pinimg.com/474x/f8/de/bd/f8debd2da92d10511134c0211b3a0cf7.jpg" alt="Hotel Interior 5" />
      </div>

    </div>
  );
}

export default Home;
