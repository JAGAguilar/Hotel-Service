import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Suspense } from 'react';
import { onAuthStateChanged } from "firebase/auth";
import { auth, query, collection, db, where, getDocs } from './index.js'; // make sure this points to your firebase config
import { logOut } from './pages/login/login.js'; //importing logout function 
import './App.css';

// Lazy loading pages
const HomePage = React.lazy(() => import('./pages/home/home.js'));
const LoginPage = React.lazy(() => import('./pages/login/login.js'));
const RegisterPage = React.lazy(() => import('./pages/register/register.js'));
const BookingPage = React.lazy(() => import('./pages/booking/booking.js'));
const ResourcesPage = React.lazy(() => import('./pages/resources/resources.js'));
const AdminReservations = React.lazy(() => import('./pages/admin/reservations.js'));
const PostLoginAdmin = React.lazy(() => import('./pages/login/postloginadmin.js'));
const PostLoginUser = React.lazy(() => import('./pages/login/postloginuser.js'));
const CartPage = React.lazy(() => import('./pages/booking/Cart.js')); // Make sure this file exists
const NoLoginReservation = React.lazy(() => import('./pages/booking/reservationDetails.js')); // potentially edit this
const AdminFinances = React.lazy(() => import('./pages/admin/finances.js'));
const AdminRooms = React.lazy(() => import('./pages/admin/rooms.js'));
const AboutUsPage = React.lazy(() => import('./pages/aboutus/aboutUs.js'));
const ReservationPage = React.lazy(() => import('./pages/booking/viewReservationGuest.js'));
const CheckInPage = React.lazy(() => import('./pages/booking/checkIn.js'));
const ReservationCheckedIn = React.lazy(() => import('./pages/booking/reservationCheckedIn.js'));
const AdminCheckInPage = React.lazy(() => import('./pages/admin/adminCheckIn.js'));
const AdminCheckOutPage = React.lazy(() => import('./pages/admin/adminCheckOut.js'));

function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(false);
 
  useEffect(() => {
    if (!auth) {
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const q = query(collection(db, "users"), where("uid", "==", currentUser.uid));
        const querySnapshot = await getDocs(q);
  
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          console.log("Found user data:", userData);
          setUser(userData); // userData should contain the `admin` field
          setAdmin(userData.admin);
        }
      } else {
        setUser(null); // Clear user if logged out
        setAdmin(false);
      }
    });
    


    return () => unsubscribe(); // cleanup listener on unmount
  }, []);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <Router>
      <div className="launch-page">
        {/* Sidebar */}
        <aside className={`sidebar ${isMenuOpen ? "open" : ""}`}>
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
             
              <li>
                {admin ? (
                  <Link to="/postloginadmin" onClick={closeMenu}>Home</Link>
                ) : (
                  <Link to="/" onClick={closeMenu}>Home</Link>
                )}
              </li>
              
              {!user && (
                  <li><Link to="/login" onClick={closeMenu}>Login</Link></li>
              )}
              {user &&  (
                <li>
                  <Link
                    to="/login"
                    onClick={() => {
                      logOut();
                      closeMenu();
  }}
                  >
                    Logout
                  </Link>
                </li>
              )}
              <li><Link to="/book" onClick={closeMenu}>Booking</Link></li>
              <li><Link to="/resources" onClick={closeMenu}>More Information</Link></li>
              <li>
                {user ? (
                  <Link to="/postloginuser" onClick={closeMenu}>View Reservation</Link>
                ) : (
                  <Link to="/reservationPage" onClick={closeMenu}>View Reservation</Link>
                )}
              </li>
              <li><Link to="/aboutus" onClick={closeMenu}>About Us</Link></li>
              <li><Link to="/cart" onClick={closeMenu}>Cart</Link></li>
            </ul>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="main-content">
          <Suspense fallback={<div>Loading...</div>}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/book" element={<BookingPage />} />
              <Route path="/resources" element={<ResourcesPage />} />
              <Route path="/reservations" element={<AdminReservations />} />
              <Route path="/postloginadmin" element={<PostLoginAdmin />} />
              <Route path="/postloginuser" element={<PostLoginUser />} />
              <Route path="/cart" element={<CartPage />} /> {/* Route to Cart page */}
              <Route path="/NoLoginReservation/:id" element={<NoLoginReservation />} />
              <Route path="/finances" element={<AdminFinances />} />
              <Route path="/adminRooms" element={<AdminRooms />} />
              <Route path="/aboutus" element={<AboutUsPage />} />
              <Route path="/reservationPage" element={<ReservationPage />} />
              <Route path='/checkIn' element={<CheckInPage />} />
              <Route path='/reservation-checkedIn/:reservationId' element={<ReservationCheckedIn />} />
              <Route path='/admin-checkIn' element={<AdminCheckInPage />} />
              <Route path='/admin-checkOut' element={<AdminCheckOutPage />} />
            </Routes>
          </Suspense>
        </div>
      </div>
    </Router>
  );
}

export default App;
