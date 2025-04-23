import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addDoc,doc, getDoc, collection, getDocs, updateDoc, setDoc, query, where,serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../../index.js';

const TEXAS_TAX_RATE = 0.0825;

const CheckoutForm = () => {
  const location = useLocation();
  const bookingId = location.state;
  const [bookingData, setBookingData] = useState(null);
  const [roomTypesData, setRoomTypesData] = useState([]);
  const [loadingBooking, setLoadingBooking] = useState(true);
  const [userPoints, setUserPoints] = useState(0);
  const [pointsToUse, setPointsToUse] = useState(0);

  const navigate = useNavigate();

  // Payment and UI states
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
        if (docSnap.exists()) {
          setBookingData(docSnap.data());
        }

        const roomTypesCol = collection(db, 'roomTypes');
        const roomTypesSnap = await getDocs(roomTypesCol);
        const roomTypes = roomTypesSnap.docs.map(doc => ({
          type: doc.id.trim(),
          price: doc.data().price || 0,
        }));

        setRoomTypesData(roomTypes);

        // Fetch user's loyalty points
        const user = auth.currentUser;
        if (user) {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('email', '==', user.email));
          const querySnapshot = await getDocs(q);

          if (!querySnapshot.empty) {
            const userDoc = querySnapshot.docs[0];
            const userData = userDoc.data();
            setUserPoints(userData.loyaltyPoints || 0);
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
    if (!bookingData?.bookedRooms) return { subtotal: 0, discount: 0, tax: 0, grandTotal: 0, loyaltyPoints: 0 };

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
        const discount = data.discount;
        setDiscountPercent(discount);
        setCouponMessage(`✅ Coupon applied! ${discount}% off`);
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
      const user = auth.currentUser;
      let updatedPointsMessage = '';
  
      if (user) {
        // 🔄 Update loyalty points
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
  
      // 🧾 Write invoice to Firestore
      const invoiceData = {
        ReservationID: bookingId,
        cardInfo: {
          Cardnumber: cardNumber,
          cardCVV: Number(cvv),
          cardExp: expiry,
          cardZip: Number(zip),
        },
        date: serverTimestamp(),
        discountTotal: discount,
        email: bookingData?.email || "",
        subTotal: subtotal,
        tax: tax,
        total: grandTotal,
      };
  
      await addDoc(collection(db, "invoice"), invoiceData);
  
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
    return <div className="text-center text-lg mt-10">Loading booking details...</div>;
  }

  const { subtotal, discount, tax, grandTotal, loyaltyPoints, appliedPoints } = calculateTotals();

  return (
    <>
    <div className="text-center text-sm text-gray-600 mb-4">
      <p><strong>Booking ID:</strong>{bookingId}</p>
  </div>
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-300 px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col md:flex-row gap-8">
        {/* Booking Summary */}
        <div className="flex-1 bg-white/70 backdrop-blur-xl shadow-2xl rounded-3xl p-8 space-y-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">🛏️ Booked Rooms</h2>
          {bookingData ? (
            <>
              <p><strong>Name:</strong> {bookingData.name}</p>
              <p><strong>Email:</strong> {bookingData.email}</p>
              <p><strong>Check-In:</strong> {bookingData.checkIn.toDate().toLocaleDateString()}</p>
              <p><strong>Check-Out:</strong> {bookingData.checkOut.toDate().toLocaleDateString()}</p>
              <div>
                <strong>Booked Rooms:</strong>
                <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                  {Object.entries(bookingData.bookedRooms).map(([type, qty]) => {
                    const price = getPriceForRoomType(type);
                    return (
                      <li key={type}>
                        {type} (x{qty}) — ${price} × {qty} = <strong>${price * qty}</strong>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="mt-4 border-t pt-4 text-xl font-semibold space-y-1">
                <p>Subtotal: ${subtotal.toFixed(2)}</p>
                {discount > 0 && <p>Coupon Discount: -${discount.toFixed(2)} ({discountPercent}%)</p>}
                {appliedPoints > 0 && <p>Loyalty Points Used: -${appliedPoints.toFixed(2)}</p>}
                <p>Tax (8.25%): ${tax.toFixed(2)}</p>
                <p className="text-2xl mt-2">Grand Total: <span className="text-blue-700">${grandTotal.toFixed(2)}</span></p>
                <p className="text-lg text-green-600 font-medium">🎁 Loyalty Points Earned: {loyaltyPoints}</p>
              </div>
            </>
          ) : (
            <p className="text-red-600">⚠️ Failed to load booking info.</p>
          )}
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit} className="flex-1 w-full max-w-md bg-white/70 backdrop-blur-xl shadow-2xl rounded-3xl p-8 space-y-6">
          <h2 className="text-3xl font-extrabold text-center text-gray-800">Secure Checkout</h2>

          <div>
            <label className="block text-base font-semibold text-gray-700 mb-1">Card Number</label>
            <input type="text" value={cardNumber} onChange={handleCardNumberChange} placeholder="1234 5678 9012 3456" className="w-full px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-base font-semibold text-gray-700 mb-1">Expiration (MM/YY)</label>
              <input type="text" value={expiry} onChange={handleExpiryChange} placeholder="MM/YY" className="w-full px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
            </div>
            <div>
              <label className="block text-base font-semibold text-gray-700 mb-1">CVV</label>
              <input type="text" value={cvv} onChange={handleCvvChange} placeholder="123" className="w-full px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold text-gray-700 mb-1">Billing ZIP</label>
            <input type="text" value={zip} onChange={handleZipChange} placeholder="90210" className="w-full px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
          </div>

          <div>
            <label className="block text-base font-semibold text-gray-700 mb-1">Coupon Code</label>
            <div className="flex gap-2">
              <input type="text" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Enter code" className="flex-1 px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
              <button type="button" onClick={handleApplyCoupon} className="bg-blue-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-blue-700 transition">Apply</button>
            </div>
            {couponMessage && (
              <p className={`mt-1 text-sm font-medium ${couponMessage.includes('✅') ? 'text-green-600' : 'text-red-600'}`}>{couponMessage}</p>
            )}
          </div>

          <div>
            <label className="block text-base font-semibold text-gray-700 mb-1">Loyalty Points to Use (You have {userPoints})</label>
            <input type="number" min="0" max={userPoints} value={pointsToUse} onChange={(e) => setPointsToUse(Number(e.target.value))} className="w-full px-4 py-3 rounded-xl bg-gray-100 text-lg font-medium" />
          </div>

          {error && <p className="text-red-600 font-semibold text-center">{error}</p>}

          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 transition text-white font-bold py-3 rounded-xl text-lg">Submit Payment</button>

          <button type="button" onClick={handleCancel} className="w-full bg-gray-400 hover:bg-gray-500 transition text-white font-bold py-3 rounded-xl text-lg mt-2">Cancel</button>
        </form>
      </div>
    </div>
    </>
  );
};

export default CheckoutForm;
