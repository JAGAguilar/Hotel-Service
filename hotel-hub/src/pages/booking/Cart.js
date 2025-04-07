import React, { useEffect, useState } from 'react';
//COMMIT

function Cart() {
  const [bookingData, setBookingData] = useState(null);

  useEffect(() => {
    // Retrieve the booking data from localStorage when the component mounts
    const storedBooking = localStorage.getItem('bookingData');
    if (storedBooking) {
      setBookingData(JSON.parse(storedBooking));
    }
  }, []);

  // If no booking data is found, show loading state
  if (!bookingData) {
    return <div>Loading...</div>;
  }

  return (
    <div className="about-us-container">
      <h1>Your Cart</h1>
      <h3>Reservation Details</h3>
      <p><strong>Email:</strong> {bookingData.email}</p>
      <p><strong>Room Type:</strong> {bookingData.roomType}</p>
      <p><strong>Check-In:</strong> {bookingData.checkIn}</p>
      <p><strong>Check-Out:</strong> {bookingData.checkOut}</p>
      <p><strong>Total Add-Ons:</strong> ${bookingData.addOnsTotal}</p>
      <p><strong>Room Number:</strong> {bookingData.roomNumber}</p>

      <h4>Selected Add-Ons:</h4>
      <ul>
        {/* Render selected add-ons from checkboxAddOns */}
        {Object.keys(bookingData.addOns).length > 0 &&
          Object.keys(bookingData.addOns).map((addOn, index) => {
            const isChecked = bookingData.addOns[addOn];
            return isChecked ? (
              <li key={index}>
                {addOn} - ${bookingData.addOns[addOn]}
              </li>
            ) : null;
          })}
      </ul>

      <h4>Quantity Based Add-Ons:</h4>
      <ul>
        {Object.keys(bookingData.addOns).length > 0 &&
          Object.keys(bookingData.addOns).map((addOn, index) => {
            const quantity = bookingData.addOns[addOn];
            return quantity > 0 ? (
              <li key={index}>
                {addOn} - {quantity} x ${bookingData.addOns[addOn]}
              </li>
            ) : null;
          })}
      </ul>
    </div>
  );
}

export default Cart;
