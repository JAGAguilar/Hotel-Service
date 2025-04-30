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
  const [selectedAddOns, setSelectedAddOns] = useState({});
  //const [fridgeSelection, setFridgeSelection] = useState({ nonAlcoholic: false, alcoholic: false });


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

    let subtotal = 0;
    let totalAddOns = 0;
    const checkInDate = bookingData.checkIn.toDate();
    const checkOutDate = bookingData.checkOut.toDate();
    const numOfDays = Math.ceil((checkOutDate - checkInDate) / (1000 * 3600 * 24)); // Calculate number of days the user is staying

    Object.entries(bookingData.bookedRooms).forEach(([type, qty]) => {
        const price = getPriceForRoomType(type);
        subtotal += price * qty;

        // Add-ons per room type
        const selectedAddOnsForRoom = selectedAddOns[type] || {};
        Object.entries(selectedAddOnsForRoom).forEach(([addOnName, value]) => {
            const addOn = addOns.find(addOn => addOn.name === addOnName);
            if (addOn) {
                if (addOn.type === "input") {
                    // Multiply the input value by the price
                    totalAddOns += addOn.price * value;
                } else if (addOn.type === "checkbox" && value) {
                    if (addOnName === "Breakfast per Day") {
                        // Multiply breakfast add-on by number of days if selected
                        totalAddOns += addOn.price * numOfDays;
                    } else {
                        totalAddOns += addOn.price; // Flat rate for checked items
                    }
                }
            }
        });
    });
    
  
    const discount = subtotal * (discountPercent / 100);
    const discountedSubtotal = subtotal + totalAddOns - discount;
    const appliedPoints = Math.min(pointsToUse, userPoints, discountedSubtotal);
    const taxedSubtotal = discountedSubtotal - appliedPoints;
    const tax = taxedSubtotal * TEXAS_TAX_RATE;
    const grandTotal = taxedSubtotal + tax;
    const loyaltyPoints = Math.round(subtotal * 0.10);

    return { subtotal: subtotal + totalAddOns, discount, tax, grandTotal, loyaltyPoints, appliedPoints };
};
  
  const addOns = [
    { name: "Extra Pillows", price: 5, image: "https://imgur.com/ojXxdWz.png", type: "input", max: 4 },
    { name: "Extra Towels", price: 5, image: "https://images.ctfassets.net/9hll0m1ctx1b/5p97qIDMvVFN99YHtud40T/79b3ec2e3ba73f57dae4dafaf37fefae/white-towels.jpg?w=1000&h=667&q=80&fm=webp", type: "input", max: 4 },
    { name: "Extra Blankets", price: 10, image: "https://imgur.com/xq77vtV.png", type: "input", max: 4 },
    { name: "Breakfast per Day", price: 20, image: "https://imgur.com/ZPZLIp8.png", type: "checkbox" },
    { name: "Valet Parking", price: 30, image: "https://imgur.com/3Etcssf.png", type: "checkbox" },
    { name: "Memory Foam Mattress", price: 75, image: "https://m.media-amazon.com/images/I/81q5HqHdu4L._AC_SL1500_.jpg", type: "checkbox" },
    { name: "Stocked Mini Fridge (Non-Alcoholic)", price: 50, image: "https://imgur.com/T709O13.png", type: "checkbox", mutualExclusive: true },
    { name: "Stocked Mini Fridge (Alcoholic)", price: 75, image: "https://imgur.com/jg7SMzC.png", type: "checkbox", mutualExclusive: true }
  ];
  

  const handleAddOnChange = (roomType, addOnName, value) => {
    setSelectedAddOns(prevState => {
      const updatedState = { ...prevState };
      if (!updatedState[roomType]) updatedState[roomType] = {};
  
      const addOn = addOns.find(addon => addon.name === addOnName);
  
      // For input-based add-ons (Pillows, Towels, Blankets)
      if (addOn.type === "input") {
        updatedState[roomType][addOnName] = Math.min(4, Math.max(0, value)); // Ensure value is between 0 and 4
      }
      // For checkbox-based add-ons
      else {
        if (value) {
          updatedState[roomType][addOnName] = true;
      
          // If mini fridge is selected, ensure the other is deselected
          if (addOnName === "Stocked Mini Fridge (Non-Alcoholic)" || addOnName === "Stocked Mini Fridge (Alcoholic)") {
            const otherFridge = addOnName === "Stocked Mini Fridge (Non-Alcoholic)" ? "Stocked Mini Fridge (Alcoholic)" : "Stocked Mini Fridge (Non-Alcoholic)";
            updatedState[roomType][otherFridge] = false;
          }
        } else {
          updatedState[roomType][addOnName] = false;
        }
      }
  
      return updatedState;
    });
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
    
    if (cardNumber.length !== 16) {
      return setError('❌ Card number must be exactly 16 digits.');
    }
    
    if (!/^\d{2}\/\d{2}$/.test(expiry)) {
      return setError('❌ Expiration must be in MM/YY format.');
    }
    
    // Check if expiration date is in the future
    const [expMonthStr, expYearStr] = expiry.split('/');
    const expMonth = parseInt(expMonthStr, 10);
    const expYear = parseInt('20' + expYearStr, 10); // Assume 20xx
    
    if (isNaN(expMonth) || isNaN(expYear) || expMonth < 1 || expMonth > 12) {
      return setError('❌ Invalid expiration date.');
    }
    
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    if (expYear < currentYear || (expYear === currentYear && expMonth < currentMonth)) {
      return setError('❌ Card expiration date is in the past.');
    }
    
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
    
          await updateDoc(userRef, {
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
        addOns: selectedAddOns, // Store selected add-ons per room as a map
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
            {Object.entries(bookingData.bookedRooms).map(([type, qty]) => {
              const price = getPriceForRoomType(type);
              return (
                <div key={type}>
                  {/* <li>{type} (x{qty}) — ${price} × {qty} = <strong>${price * qty}</strong></li> */}

                  {/* Add-ons for each room */}
                  <div style={{ marginLeft: '20px' }}>
                    <h4>Add-Ons for {type}</h4>
                    {addOns.map((addon) => {
                      return (
                        <div key={addon.name}>
                          {addon.type === "input" ? (
                            <>
                              <label htmlFor={`${type}-${addon.name}`}>
                                {addon.name} - ${addon.price}
                              </label>
                              <input
                                type="number"
                                id={`${type}-${addon.name}`}
                                min="0"
                                max="4"
                                value={selectedAddOns[type]?.[addon.name] || 0}
                                onChange={(e) => handleAddOnChange(type, addon.name, Math.min(4, Math.max(0, Number(e.target.value))))}
                              />
                              <img src={addon.image} alt={addon.name} width="50" />
                            </>
                          ) : (
                            <>
                              <input
                                type="checkbox"
                                id={`${type}-${addon.name}`}
                                checked={selectedAddOns[type]?.[addon.name] || false}
                                onChange={(e) => handleAddOnChange(type, addon.name, e.target.checked)}
                              />
                              <label htmlFor={`${type}-${addon.name}`}>
                                {addon.name} - ${addon.price}
                                <img src={addon.image} alt={addon.name} width="50" />
                              </label>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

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

                  {/* Loyalty Points Section */}
                  <div style={{ fontWeight: 'bold', marginBottom: '2px', display: 'block', textAlign: 'left' }}>
                    {auth.currentUser ? (
                      <>
                        <label>Loyalty Points Available:</label>
                        <p style={{ fontSize: '16px', fontWeight: 'bold' }}>You have {userPoints} points available.</p>
                        <label htmlFor="pointsToUse">Apply Loyalty Points:</label>
                        <input 
                          type="number" 
                          id="pointsToUse" 
                          value={pointsToUse} 
                          onChange={(e) => setPointsToUse(Math.min(userPoints, Math.max(0, e.target.value)))} 
                          style={inputStyle} 
                          max={userPoints} 
                        />
                      </>
                    ) : (
                      <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#2a4365' }}>Please log in to use loyalty points.</p>
                    )}
                  </div>

                  {/* Coupon Section */}
                  <div style={{ fontWeight: 'bold', marginBottom: '2px', display: 'block', textAlign: 'left' }}>
                    <label htmlFor="coupon">Enter Coupon Code:</label>
                    <input 
                      type="text" 
                      id="coupon" 
                      value={coupon} 
                      onChange={(e) => setCoupon(e.target.value)} 
                      placeholder="Enter Coupon" 
                      style={inputStyle} 
                    />
                    <button 
                      type="button" 
                      onClick={handleApplyCoupon} 
                      style={{
                        ...buttonStyle, 
                        backgroundColor: '#38a169', 
                        marginTop: '10px'
                      }}
                    >
                      Apply Coupon
                    </button>
                    {couponMessage && (
                      <p style={{ color: discountPercent > 0 ? 'green' : 'red', fontWeight: 'bold' }}>
                        {couponMessage}
                      </p>
                    )}
                  </div>

                  {/* Cancel Button */}
                  <button 
                    type="button" 
                    onClick={handleCancel} 
                    style={{
                      ...buttonStyle, 
                      backgroundColor: '#e53e3e', 
                      marginTop: '10px'
                    }}
                  >
                    Cancel
                  </button>
                              {error && (
              <p style={{ color: 'red', fontWeight: 'bold', textAlign: 'center' }}>
                {error}
              </p>
            )}

                  {/* Submit Button */}
                  <button 
                    type="submit" 
                    style={{
                      ...buttonStyle, 
                      backgroundColor: '#2a4365', 
                      marginTop: '20px'
                    }}
                  >
                    Submit Payment
                  </button>
                </form>



        </div>
      </div>
    </>
  );
}

export default CartPage;