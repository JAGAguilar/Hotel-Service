import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addDoc,doc, getDoc, collection, getDocs, updateDoc, setDoc, query, where,serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../index.js';

const TEXAS_TAX_RATE = 0.0825;

const CartPage = () => {
  const location = useLocation();
  const bookingId = location.state;
  const [bookingData, setBookingData] = useState(null);
  const [roomTypesData, setRoomTypesData] = useState([]);
  const [loadingBooking, setLoadingBooking] = useState(true);
  const [userPoints, setUserPoints] = useState(0);
  const [pointsToUse, setPointsToUse] = useState(0);

  const navigate = useNavigate();

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [zip, setZip] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [error, setError] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);

  useEffect(() => {
    const fetchBookingAndRooms = async () => {
      if (!bookingId) return;

      try {
        const docRef = doc(db, 'availability', bookingId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) setBookingData(docSnap.data());

        const roomTypesCol = collection(db, 'roomTypes');
        const roomTypesSnap = await getDocs(roomTypesCol);
        const roomTypes = roomTypesSnap.docs.map(doc => ({
          type: doc.id.trim(),
          price: doc.data().price || 0,
        }));
        setRoomTypesData(roomTypes);

        const user = auth.currentUser;
        if (user) {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('email', '==', user.email));
          const querySnapshot = await getDocs(q);
          if (!querySnapshot.empty) {
            const userDoc = querySnapshot.docs[0];
            setUserPoints(userDoc.data().loyaltyPoints || 0);
          }
        }
      } catch (error) {
        console.error('Error fetching booking or room data:', error);
      } finally {
        setLoadingBooking(false);
      }
    };

    fetchBookingAndRooms();
  }, [bookingId]);

  const getPriceForRoomType = (type) => {
    const room = roomTypesData.find(rt => rt.type === type);
    return room?.price || 0;
  };

  const calculateTotals = () => {
    if (!bookingData?.bookedRooms) return { subtotal: 0, discount: 0, tax: 0, grandTotal: 0, loyaltyPoints: 0, appliedPoints: 0 };

    const subtotal = Object.entries(bookingData.bookedRooms).reduce((sum, [type, qty]) => {
      const price = getPriceForRoomType(type);
      return sum + price * qty;
    }, 0);

    const discount = subtotal * (discountPercent / 100);
    const discountedSubtotal = subtotal - discount;
    const appliedPoints = Math.min(pointsToUse, userPoints, discountedSubtotal);
    const taxedSubtotal = discountedSubtotal - appliedPoints;
    const tax = taxedSubtotal * TEXAS_TAX_RATE;
    const grandTotal = taxedSubtotal + tax;
    const loyaltyPoints = Math.round(subtotal * 0.10);

    return { subtotal, discount, tax, grandTotal, loyaltyPoints, appliedPoints };
  };

  const handleApplyCoupon = async () => {
    const code = coupon.trim().toUpperCase();
    if (!code) return;

    try {
      const couponRef = doc(db, 'coupons', code);
      const couponSnap = await getDoc(couponRef);
      if (couponSnap.exists()) {
        const data = couponSnap.data();
        setDiscountPercent(data.discount);
        setCouponMessage(`✅ Coupon applied! ${data.discount}% off`);
      } else {
        setDiscountPercent(0);
        setCouponMessage('❌ Invalid coupon code');
      }
    } catch (error) {
      console.error('Error applying coupon:', error);
      setCouponMessage('❌ Error checking coupon');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
  
    if (cardNumber.length !== 16) return setError('Card number must be 16 digits.');
    if (!/\d{2}\/\d{2}/.test(expiry)) return setError('Expiration must be in MM/YY format.');
    if (cvv.length < 3 || cvv.length > 4) return setError('CVV must be 3 or 4 digits.');
    if (zip.length !== 5) return setError('Billing ZIP must be 5 digits.');
  
    try {
      const user = auth.currentUser; // Check if user is logged in
      let updatedPointsMessage = '';
  
      if (user) {
        // User is logged in — update loyalty points
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('email', '==', user.email));
        const querySnapshot = await getDocs(q);
  
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userRef = doc(db, 'users', userDoc.id);
          const userSnap = await getDoc(userRef);
  
          let currentPoints = 0;
          if (userSnap.exists()) {
            currentPoints = userSnap.data().loyaltyPoints || 0;
          }
  
          const { loyaltyPoints, appliedPoints } = calculateTotals();
          const updatedPoints = currentPoints - appliedPoints + loyaltyPoints;
  
          await setDoc(userRef, {
            loyaltyPoints: updatedPoints,
          }, { merge: true });
  
          updatedPointsMessage = ` You now have ${updatedPoints} loyalty points.`;
        }
      }
  
      // Add invoice document (store all data, including ReservationID)
      await addDoc(collection(db, 'invoice'), {
        ReservationID: bookingId, // Link with the BookingID
        cardInfo: {
          cardNumber: cardNumber,
          cardCVV: cvv,
          cardExp: expiry,
          cardZip: zip,
        },
        date: serverTimestamp(),
        discountTotal: discount,
        email: bookingData.email,
        subTotal: subtotal,
        tax: tax,
        total: grandTotal,
      });
  
      alert(`✅ Payment submitted successfully!${updatedPointsMessage}`);
      navigate('/');
  
    } catch (err) {
      console.error('Error during payment processing:', err);
      setError('Something went wrong during payment.');
    }
  };
  
  
  

  const handleCancel = async () => {
    const confirmCancel = window.confirm('Are you sure you want to cancel and go back to the booking page?');
    if (confirmCancel) {
      try {
        await updateDoc(doc(db, 'availability', bookingId), { active: false });
        navigate('/book');
      } catch (error) {
        console.error('Error updating booking status:', error);
        alert('Something went wrong while canceling the booking.');
      }
    }
  };

  const handleCardNumberChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 16) setCardNumber(value);
  };

  const handleExpiryChange = (e) => setExpiry(e.target.value);
  const handleCvvChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 4) setCvv(value);
  };
  const handleZipChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 5) setZip(value);
  };

  if (loadingBooking) {
    return <div style={{ textAlign: 'center', marginTop: '40px', fontSize: '18px' }}>Loading booking details...</div>;
  }

  const { subtotal, discount, tax, grandTotal, loyaltyPoints, appliedPoints } = calculateTotals();

  const inputStyle = {
    padding: '12px',
    borderRadius: '10px',
    border: '1px solid #ccc',
    fontSize: '16px',
    backgroundColor: '#fff',
    width: '100%',
  };

  const buttonStyle = {
    padding: '12px 16px',
    borderRadius: '10px',
    color: '#fff',
    fontWeight: 'bold',
    fontSize: '16px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.3s ease'
  };

  return (
    <>
    <div className="text-center text-sm text-gray-600 mb-4">
      <p><strong>Booking ID:</strong>{bookingId}</p>
  </div>
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'flex-start',
      padding: '40px',
    }}>
      <div style={{
        display: 'flex',
        gap: '20px',
        maxWidth: '1300px',
        width: '100%',
        justifyContent: 'space-between'
      }}>
       {/* Panel 1: Booking Information */}
<div style={{
  flex: '1',
  backgroundColor: '#f2e4cf',
  borderRadius: '20px',
  padding: '20px',
  boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
}}>
  <h2 style={{ fontSize: '24px', fontWeight: 'bold', textAlign: 'center', borderBottom: '1px solid #ccc', paddingBottom: '10px' }}>
    📘 Booking Information
  </h2>

  <p><strong>Name:</strong> {bookingData.name}</p>
  <p><strong>Email:</strong> {bookingData.email}</p>
  <p><strong>Check-In:</strong> {bookingData.checkIn.toDate().toLocaleDateString()}</p>
  <p><strong>Check-Out:</strong> {bookingData.checkOut.toDate().toLocaleDateString()}</p>

  {/* Booking Summary Content (no heading) */}
  <ul style={{ listStyle: 'disc', paddingLeft: '20px', marginTop: '20px' }}>
    {Object.entries(bookingData.bookedRooms).map(([type, qty]) => {
      const price = getPriceForRoomType(type);
      return (
        <li key={type}>{type} (x{qty}) — ${price} × {qty} = <strong>${price * qty}</strong></li>
      );
    })}
  </ul>

  <div style={{ marginTop: '20px', fontSize: '16px' }}>
    <p>Subtotal: ${subtotal.toFixed(2)}</p>
    {discount > 0 && <p>Coupon Discount: -${discount.toFixed(2)} ({discountPercent}%)</p>}
    {appliedPoints > 0 && <p>Loyalty Points Used: -${appliedPoints.toFixed(2)}</p>}
    <p>Tax (8.25%): ${tax.toFixed(2)}</p>
    <p style={{ fontWeight: 'bold', color: '#2a4365' }}>Grand Total: ${grandTotal.toFixed(2)}</p>
    <p style={{ color: 'green', fontWeight: 'bold' }}>🎁 Points Earned: {loyaltyPoints}</p>
  </div>
</div>

  
        {/* Panel 2: Secure Checkout */}
        <form onSubmit={handleSubmit} style={{
          flex: '1',
          backgroundColor: '#f2e4cf',
          borderRadius: '20px',
          padding: '30px',
          boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '15px'
        }}>
          <h2 style={{ fontSize: '24px', fontWeight: 'bold', textAlign: 'center', borderBottom: '1px solid #ccc', paddingBottom: '10px' }}>💳 Secure Checkout</h2>
          <input type="text" value={cardNumber} onChange={handleCardNumberChange} placeholder="Card Number" style={inputStyle} />
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="text" value={expiry} onChange={handleExpiryChange} placeholder="MM/YY" style={{ ...inputStyle, flex: 1 }} />
            <input type="text" value={cvv} onChange={handleCvvChange} placeholder="CVV" style={{ ...inputStyle, flex: 1 }} />
          </div>
          <input type="text" value={zip} onChange={handleZipChange} placeholder="Billing ZIP" style={inputStyle} />
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="text" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon Code" style={{ ...inputStyle, flex: 1 }} />
            <button type="button" onClick={handleApplyCoupon} style={{ ...buttonStyle, backgroundColor: '#3182ce' }}>Apply</button>
          </div>
          {couponMessage && (
            <p style={{ color: couponMessage.includes('✅') ? 'green' : 'red', fontWeight: 'bold' }}>{couponMessage}</p>
          )}
          <label style={{ fontWeight: 'bold', marginBottom: '2px', display: 'block', textAlign: 'left' }}>Loyalty Points</label>
          <input type="number" min="0" max={userPoints} value={pointsToUse} onChange={(e) => setPointsToUse(Number(e.target.value))} placeholder={`Loyalty Points to Use (You have ${userPoints})`} style={inputStyle} />
          {error && <p style={{ color: 'red', textAlign: 'center', fontWeight: 'bold' }}>{error}</p>}
          <button type="submit" style={{ ...buttonStyle, backgroundColor: '#38a169' }}>Submit Payment</button>
          <button type="button" onClick={handleCancel} style={{ ...buttonStyle, backgroundColor: '#718096' }}>Cancel</button>
        </form>
      </div>
    </div>
    </>
  );
}

export default CartPage;
