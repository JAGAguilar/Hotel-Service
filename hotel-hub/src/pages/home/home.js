import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from "../../index.js";
import { collection, addDoc, getDocs } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from '../../index.js'; // make sure this points to your firebase config

function Home() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleViewReservationClick = () => {
    if (user) {
      navigate('/postloginuser');
    } else {
      navigate('/reservationPage');
    }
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

  const [review, setReview] = useState({
    name: '',
    email: '',
    comments: '',
    rating: 0,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setReview((prev) => ({ ...prev, [name]: value }));
  };

  const handleRatingClick = (value) => {
    setReview({ ...review, rating: value });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (review.rating === 0) {
      alert("Please select a star rating before submitting.");
      return;
    }

    try {
      await addDoc(collection(db, 'reviews'), {
        name: review.name,
        email: review.email,
        comments: review.comments,
        rating: review.rating,
        timestamp: new Date()
      });
      alert("Thank you for your review!");
      setReview({ name: '', email: '', comments: '', rating: 0 });
    } catch (error) {
      console.error("Error submitting review: ", error);
      alert("Something went wrong. Please try again later.");
    }
  };

  // --- new state for live rating ---
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  // fetch reviews once on component mount
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const snapshot = await getDocs(collection(db, "reviews"));
        const reviews = snapshot.docs.map((doc) => doc.data().rating);
        const count = reviews.length;
        const total = reviews.reduce((sum, r) => sum + r, 0);
        setReviewCount(count);
        setAvgRating(count > 0 ? (total / count).toFixed(1) : 0);
      } catch (err) {
        console.error("Error fetching reviews:", err);
      }
    };
    fetchReviews();
  }, []);

  return (
    <div className="home-container">

      {/* Top-right Rating Display */}
      <div style={{
        position: 'absolute',
        top: 20,
        right: 20,
        background: '#EBDCCB',
        padding: '1rem',
        borderRadius: '10px',
        boxShadow: '0 0 10px rgba(0,0,0,0.2)'
      }}>
        <h3 style={{ margin: 0 }}>⭐ Hotel Rating</h3>
        <p style={{ fontSize: '1.2rem', fontWeight: 'bold', margin: 0 }}>
          {avgRating} / 5
        </p>
        <p style={{ fontSize: '0.85rem', margin: 0 }}>
          Based on {reviewCount} review{reviewCount === 1 ? '' : 's'}
        </p>
      </div>

      <h1 className="title">Hotel Hub</h1>

      {/* About Us Section with light blue background */}
      <div style={{
        backgroundColor: '#e6f7ff',
        padding: '2rem',
        borderRadius: '15px',
        maxWidth: '800px',
        margin: '2rem auto',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
        textAlign: 'center'
      }}>
        <p>
          Welcome to <strong>Hotel Hub</strong>, your perfect destination for comfort and luxury. 
          Our mission is to provide an exceptional stay experience with top-notch service and elegant accommodations.
        </p>
        <p>
          Whether you're here for business or leisure, we ensure a memorable and relaxing stay.
          Explore our booking options, check out resources, or log in to manage your account.
        </p>
      </div>

      {/* Button Container with light blue background */}
      <div style={{
         display: 'flex',
         justifyContent: 'center',
         flexWrap: 'wrap',
         gap: '2rem',
         padding: '2rem',
         marginTop: '1rem',
         backgroundColor: '#e6f7ff',
         borderRadius: '15px',
         boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
         maxWidth: '800px',        // ✅ matches About Us width
         marginLeft: 'auto',       // ✅ center horizontally
         marginRight: 'auto'   
      }}>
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
      <div className="hero"style={{ marginTop: '2rem' }}>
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

      {/* Feedback Section */}
      <div style={{
        marginTop: '2rem',
        marginBottom: '2rem',
        backgroundColor: '#EAD8C0',
        padding: '0rem 8rem',
        maxWidth: '600px',
        marginLeft: 'auto',
        marginRight: 'auto',
        borderRadius: '12px',
        border: '1px solid rgba(255, 255, 255, 0.3)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)'
      }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
          We Value Your Review
        </h2>

        <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '2rem'
          }}>
            <div style={{ flex: '1 1 45%' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600', fontSize: '0.95rem' }}>Name</label>
              <input
                type="text"
                name="name"
                value={review.name}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  border: '1px solid black',
                  fontSize: '0.95rem',
                  backgroundColor: '#fff',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ flex: '1 1 45%' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600', fontSize: '0.95rem' }}>Email</label>
              <input
                type="email"
                name="email"
                value={review.email}
                onChange={handleInputChange}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  border: '1px solid black',
                  fontSize: '0.95rem',
                  backgroundColor: '#fff',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600', fontSize: '0.95rem' }}>Comments</label>
            <textarea
              name="comments"
              value={review.comments}
              onChange={handleInputChange}
              rows={3}
              required
              style={{
                width: '100%',
                padding: '0.6rem 0.8rem',
                borderRadius: '8px',
                border: '1px solid black',
                fontSize: '0.95rem',
                backgroundColor: '#fff',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: '600', fontSize: '0.95rem' }}>Rating</label>
            <div style={{
              border: '1px solid #ccc',
              borderRadius: '6px',
              padding: '0.5rem 0.75rem',
              display: 'inline-block',
              backgroundColor: '#fff',
              boxShadow: '0 1px 4px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ fontSize: '1.6rem' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    onClick={() => handleRatingClick(star)}
                    onMouseOver={(e) => e.target.style.cursor = 'pointer'}
                    style={{
                      color: star <= review.rating ? '#f0c420' : '#ccc',
                      marginRight: '0.25rem',
                      transition: 'color 0.2s ease'
                    }}
                  >
                    ★
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <button
              type="submit"
              style={{
                padding: '0.6rem 1.5rem',
                backgroundColor: 'white',
                color: 'black',
                border: '2px solid black',
                borderRadius: '8px',
                fontSize: '0.95rem',
                cursor: 'pointer',
                fontWeight: 'bold',
                transition: 'all 0.2s ease'
              }}
            >
              Submit Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Home;
