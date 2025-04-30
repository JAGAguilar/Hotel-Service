import { db, collection, auth, addDoc, getDoc, getDocs, query, where, Timestamp, doc, writeBatch} from "../../index.js";
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { handleEmail, sendVerificationEmail } from "../register/emailHandler.js";
import { getCurrentUser } from "../login/authStatus.js";
import { onAuthStateChanged } from "firebase/auth";

function Booking() {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    checkIn: '',
    checkOut: '',
  });
  const [roomSelection, setRoomSelection] = useState({})
  const [allRoomTypesData, setAllRoomTypesData] = useState([]);
  const [isLoadingRoomTypes, setIsLoadingRoomTypes] = useState(true)
  const [roomTypesError, setRoomTypesError] = useState(null)
  const [availableCounts, setAvailableCounts] = useState({})
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false)
  const [email, setEmail] = useState("");
  const [reservationId, setReservationCode] = useState("");
  const navigate = useNavigate();
  const [roomImageIndexes, setRoomImageIndexes] = useState({});
  const [user, setUser] = useState(null);


  //automatically starts fetching roomType data to ease loading later
  useEffect(() => {

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        /* get the user doc from firestore */
        const q = query(collection(db, "users"), where("uid", "==", currentUser.uid));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          console.log("Found user data:", userData);
          setUser(userData);
        }




      }

    });

    const fetchRoomTypes = async () => {
      setIsLoadingRoomTypes(true)
      setRoomTypesError(null)
      const roomTypesCol = collection(db, "roomTypes")
      try {
        const snapshot = await getDocs(roomTypesCol)
        if (snapshot.empty) {
          console.error("No room types found in the 'roomTypes' collection.");
          setRoomTypesError("Room types configuration is missing.");
          setAllRoomTypesData([]);
          setRoomSelection({});
        } else {
          const typesData = snapshot.docs.map(doc => ({
            type: doc.id.trim(),
            totalCount: doc.data().inventory || 0,
            price: doc.data().price
          }))
          setAllRoomTypesData(typesData)
          const initialSelection = typesData.reduce((acc, room) => {
            acc[room.type] = 0
            return acc
          }, {})
          setRoomSelection(initialSelection)
          console.log("Fetched Room Types: ", typesData)
        }
      } catch (error) {
        console.error("Error fetching room types: ", error)
        setRoomTypesError("Failed to load room types data.")
        setAllRoomTypesData([])
        setRoomSelection({})
      } finally {
        setIsLoadingRoomTypes(false);
      }
    }
    fetchRoomTypes();
    return () => unsubscribe();
  }, [])

  //This checks the availability for the dates chosen
  const calculateAvailabilityForDates = useCallback(async (checkIn, checkOut) => {
    if (isLoadingRoomTypes || allRoomTypesData.length === 0) {
      console.log("Skipping availability check: Rooms types not loaded yet.")
      return
    }
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      console.log("Invalide dates clearing or dates not selected yet.") // Modified log message for clarity
      setAvailableCounts({})
      setIsCheckingAvailability(false)
      return // Add this return statement
    }

    setIsCheckingAvailability(true)
    setAvailableCounts({})

    const curCheckIn = new Date(`${checkIn}T00:00:00`); // Using the T00:00:00 approach from before
    curCheckIn.setHours(15, 0, 0, 0);
    const curCheckOut = new Date(`${checkOut}T00:00:00`); // Using the T00:00:00 approach from before
    curCheckOut.setHours(13, 0, 0, 0);

    const checkInTimestamp = Timestamp.fromDate(curCheckIn);
    const checkOutTimestamp = Timestamp.fromDate(curCheckOut);

    try {
      const availabilityCol = collection(db, "availability");
      const conflictQuery = query(
        availabilityCol,
        where("active", "==", true),
        where("checkOut", ">", checkInTimestamp),
        where("checkIn", "<", checkOutTimestamp)
      );
      const conflictSnapshot = await getDocs(conflictQuery);
      console.log(`Found ${conflictSnapshot.docs.length} overlapping active bookings.`)

      const bookedCounts = {}
      conflictSnapshot.docs.forEach(docSnap => {
        const bookingData = docSnap.data()
        if (bookingData.bookedRooms && typeof bookingData.bookedRooms === 'object') {
          Object.entries(bookingData.bookedRooms).forEach(([type, quantity]) => {
            const numQuantity = Number(quantity)
            const trimmedType = type.trim()
            bookedCounts[trimmedType] = (bookedCounts[trimmedType] || 0) + numQuantity
          })
        } else {
          console.log(`Skipping doc ${docSnap.id} due to missing/invalid bookedRooms`)
        }
      })
      const currentAvailable = {}
      allRoomTypesData.forEach(room => {
        const total = room.totalCount || 0
        const booked = bookedCounts[room.type.trim()] || 0
        currentAvailable[room.type] = Math.max(0, total - booked)
      })

      setAvailableCounts(currentAvailable)
      console.log("Calculated Availability for dates:", checkIn, "to", checkOut, currentAvailable)

    } catch (error) {
      console.log("Error checking availability:", error)
    } finally {
      setIsCheckingAvailability(false)
    }
  }, [allRoomTypesData, isLoadingRoomTypes]) // Removed calculateAvailabilityForDates from dependency array
  useEffect(() => {
    calculateAvailabilityForDates(formData.checkIn, formData.checkOut)
  }, [formData.checkIn, formData.checkOut, calculateAvailabilityForDates])

  const updateRoomQuantity = (type, quantity) => {
    const requestedQuantity = parseInt(quantity) || 0
    const maxAllowed = availableCounts[type]

    const effectiveMax = (formData.checkIn && formData.checkOut &&
      formData.checkOut > formData.checkIn && maxAllowed !== undefined) ? maxAllowed : 0
    const clampedQuantity = Math.min(Math.max(0, requestedQuantity), effectiveMax)
    setRoomSelection(prev => ({
      ...prev,
      [type]: quantity
    }))
    if (requestedQuantity > clampedQuantity) {
      alert(`Reduced quantity for ${type} to ${clampedQuantity} (max available rooms of ${type})`)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    if (name === 'checkIn' || name === 'checkOut') {
      setRoomSelection(prev => {
        const resetSelection = {}
        Object.keys(prev).forEach(type => {
          resetSelection[type] = 0
        })
        return resetSelection
      })
    }
  }

  const handleFinalBooking = async () => {
    if (user) {
      formData.email = user.email;
      formData.name = user.name;
      console.log("Form Data", formData);



    }
    if (isLoadingRoomTypes || isCheckingAvailability) {
      alert("Please wait, room data or availability is still loading.")
      return
    }
    if (roomTypesError) {
      alert(`Cannot proceed: ${roomTypesError}`)
      return
    }
    if (!user) {
      if (!formData.checkIn || !formData.checkOut || formData.checkOut <= formData.checkIn) {
        alert("Please fill in all valid booking details (Check-In, Check-Out).")
        return
      }
    } else {
      if (!formData.email || !formData.name || !formData.checkIn
        || !formData.checkOut || formData.checkOut <= formData.checkIn) {
        alert("Please fill in all valid booking details (Email, Name, Check-In, Check-Out).")
        return
      }
    }
    const requestedBooking = Object.entries(roomSelection)
      .filter(([_, quantity]) => quantity > 0)
      .reduce((acc, [type, quantity]) => {
        acc[type] = quantity
        return acc
      }, {})

    if (Object.keys(requestedBooking).length === 0) {
      alert("Please select the quantity for at least one room type.")
      return
    }

    for (const [type, requestedQuantity] of Object.entries(requestedBooking)) {
      if (requestedQuantity > (availableCounts[type] || 0)) {
        alert(`The availability for ${type} might have changed. The maximum available is now 
          ${availableCounts[type] || 0}. Please adjust your selection.`)
        calculateAvailabilityForDates(formData.checkIn, formData.checkOut)
        return
      }
    }
    console.log("Performing final availability check before booking...")


    const curCheckIn = new Date(`${formData.checkIn}T00:00:00`);
    curCheckIn.setHours(15, 0, 0, 0);
    const curCheckOut = new Date(`${formData.checkOut}T00:00:00`);
    curCheckOut.setHours(13, 0, 0, 0);

    const checkInTimestamp = Timestamp.fromDate(curCheckIn);
    const checkOutTimestamp = Timestamp.fromDate(curCheckOut);

    try {
      const availabilityCol = collection(db, "availability")
      const conflictQuery = query(availabilityCol,
        where("active", "==", true),
        where("checkOut", ">", checkInTimestamp),
        where("checkIn", "<", checkOutTimestamp))
      const conflictSnapshot = await getDocs(conflictQuery)
      const finalBookedCounts = {}
      conflictSnapshot.docs.forEach(docSnap => {
        const bookingData = docSnap.data()
        if (bookingData.bookedRooms && typeof bookingData.bookedRooms === 'object') {
          Object.entries(bookingData.bookedRooms).forEach(([type, quantity]) => {
            finalBookedCounts[type] = (finalBookedCounts[type] || 0) + quantity
          })
        }
      })
      for (const [type, requestedQuantity] of Object.entries(requestedBooking)) {
        const roomTypeInfo = allRoomTypesData.find(rt => rt.type === type)
        const totalCount = roomTypeInfo?.totalCount || 0
        const alreadyBooked = finalBookedCounts[type] || 0

        if (requestedQuantity + alreadyBooked > totalCount) {
          const finalAvailable = Math.max(0, totalCount - alreadyBooked)
          alert(`Sorry, the last checking shows only ${finalAvailable} room(s) of type 
            "${roomTypeInfo?.name || type}" are available. Your selection cannot be completed.`)
          calculateAvailabilityForDates(formData.checkIn, formData.checkOut)
          return
        }
      }

      console.log("All Check Passed. Creating Booking")
      const docRef = await addDoc(availabilityCol, {
        name: user ? user.name || '' : formData.name,
        email: user ? user.email || '' : formData.email.toLowerCase().trim(),
        active: true,
        checkedIn: false,
        checkIn: checkInTimestamp,
        checkOut: checkOutTimestamp,
        bookedRooms: requestedBooking
      })

      alert("Your booking has been submitted! \nConfirmation Number: " + docRef.id);

      sendConfirmationEmail(formData.email, docRef.id, requestedBooking, curCheckIn, curCheckOut);
      setFormData({ email: '', name: '', checkIn: '', checkOut: '' })
      setRoomSelection(prev => {
        const resetSelection = {}
        Object.keys(prev).forEach(type => {
          resetSelection[type] = 0
        })
        return resetSelection
      })
      navigate('/cart', { state: docRef.id })

    } catch (error) {
      console.error("Error booking rooms: ", error)
      alert("Error booking rooms. Please Try Again")
    }
  };

  const sendConfirmationEmail = async (email, reservationId, bookedRooms, checkInDate, checkOutDate) => {
    console.log("Sending confirmation email:", {
      email,
      reservationId,
      bookedRooms,
      checkIn: checkInDate.toLocaleDateString(),
      checkOut: checkOutDate.toLocaleDateString()
    })
    // TODO: implement email sending logic
  };

  const fetchReservation = async () => {
    if (!email || !reservationId) {
      alert("Please enter both email and reservation code.")
      return
    }
    try {
      const usersRef = collection(db, "users");
      const q = query(usersRef, where("email", "==", email.toLowerCase()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        alert("Email is linked to an account. Please sign in to view your reservations.");
        return;
      }

      const reservationRef = doc(db, "availability", reservationId.trim());
      const reservationSnapshot = await getDoc(reservationRef);

      if (reservationSnapshot.exists()) {
        const reservationData = reservationSnapshot.data()
        if (reservationData.email.toLowerCase().trim() === email.toLowerCase().trim() &&
          reservationData.active === true) {
          navigate(`/NoLoginReservation/${reservationId.trim()}`, {
            state: { reservation: reservationData }
          })
        } else {
          alert("No active reservation found matching email or reservation code.")
        }
      } else {
        alert("No reservation found with the provided code.")
      }
    } catch (e) {
      console.error(`Error looking up reservation: ${e}`)
      alert("Error occured looking up reservation")
    }
  }

  const roomTypes = [
    {
      type: "standard king",
      name: "Standard King",
      price: 120,
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6520-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6517-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guest-bathroom-6519-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645"
      ],
      description: "A cozy room with one king-size bed, WiFi, and a city view."
    },
    {
      type: "double deluxe",
      name: "Double Deluxe",
      price: 150,
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestroom-6523-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestbathroom-6524-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guest-bathroom-6519-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
      ],
      description: "Spacious room with two double beds, balcony, and breakfast included."
    },
    {
      type: "Suite",
      name: "Suite",
      price: 250,
      image: [
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0009-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0008-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:645",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-balcony-8076-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:396",
        "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-bathroom-0010-hor-wide.jpg?output-quality=70&interpolation=progressive-bilinear&downsize=*:396",
      ],
      description: "Luxury suite with a living area, spa bath, and ocean view."
    },
    {
      type: "single",
      name: "Single",
      price: 90,
      image: [
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single3_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450*",
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single5_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450",
        "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_double_bathroom_0423.jpg?impolicy=tcimpolicy_v1&cropX=0&cropY=235&cropW=4500&cropH=2531&outH=253&outW=450",
      ],
      description: "Simple room with one bed, perfect for solo travelers."
    }
  ];


  const handleImageChange = (roomType, direction) => {
    const room = roomTypes.find(r => r.type === roomType);
    const imageCount = Array.isArray(room.image) ? room.image.length : 1;

    setRoomImageIndexes(prev => {
      const currentIndex = prev[roomType] || 0;
      const newIndex = (currentIndex + direction + imageCount) % imageCount;
      return { ...prev, [roomType]: newIndex };
    });
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Left Panel Booking */}
      <div style={{
        width: '350px',
        height: 'fit-content',
        padding: '2rem',
        backgroundColor: '#D5BDAF',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
        fontFamily: 'Segoe UI, sans-serif',
        borderRight: '1px solid rgba(0,0,0,0.1)'
      }}>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '1rem', color: '#333' }}>Booking Page</h1>
        <form style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {!user && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <label style={{ marginBottom: '0.25rem', fontWeight: 'bold' }}>Email:</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', marginTop: '1rem' }}>
                <label style={{ marginBottom: '0.25rem', fontWeight: 'bold' }}>Name:</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.25rem', fontWeight: 'bold' }}>Check-In:</label>
            <input
              type="date"
              name="checkIn"
              value={formData.checkIn}
              onChange={handleChange}
              required
              min={new Date().toISOString().split('T')[0]}
              style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ marginBottom: '0.25rem', fontWeight: 'bold' }}>Check-Out:</label>
            <input
              type="date"
              name="checkOut"
              value={formData.checkOut}
              onChange={handleChange}
              required
              min={formData.checkIn || new Date().toISOString().split('T')[0]}
              style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
            />
          </div>
          <button
            type="button"
            onClick={handleFinalBooking}
            style={{
              backgroundColor: '#2c3e50',
              color: '#fff',
              padding: '0.5rem',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            Book Rooms
          </button>
        </form>

        <h2 style={{ fontSize: '1.2rem', marginTop: '2rem', color: '#333' }}>View Reservations</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
          <input
            type="email"
            placeholder="Enter Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
          />
          <input
            type="text"
            placeholder="Enter reservation code"
            value={reservationId}
            onChange={(e) => setReservationCode(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
          />
          <button
            onClick={fetchReservation}
            style={{
              backgroundColor: '#d4edda',
              color: '#155724',
              padding: '0.5rem',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            Lookup Reservation
          </button>
        </div>
      </div>



      <div style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
        <h2>Select Rooms</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {roomTypes
            .filter(room => {
              // Only show rooms with availability if check-in/out are selected
              const available = availableCounts[room.type];
              const hasDates = formData.checkIn && formData.checkOut && formData.checkOut > formData.checkIn;
              return !hasDates || (available && available > 0);
            })
            .map((room) => {
              const images = Array.isArray(room.image) ? room.image : [room.image];
              const currentIndex = roomImageIndexes[room.type] || 0;
              const available = availableCounts[room.type];
              //Right Panel
              return (
                <div
                  key={room.type}
                  style={{
                    width: '100%',
                    maxWidth: '600px',
                    border: '1px solid #ccc',
                    borderRadius: '10px',
                    padding: '1rem',
                    backgroundColor: '#f2e4cf',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                >
                  <img
                    src={images[currentIndex]}
                    alt={room.name}
                    style={{ width: '100%', borderRadius: '8px', height: '160px', objectFit: 'cover' }}
                  />
                  {images.length > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', margin: '0.5rem 0' }}>
                      <button onClick={() => handleImageChange(room.type, -1)}>◀</button>
                      <button onClick={() => handleImageChange(room.type, 1)}>▶</button>
                    </div>
                  )}
                  <h3>{room.name}</h3>
                  <p>{room.description}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <label>Quantity:</label>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      value={roomSelection[room.type]}
                      onChange={(e) => updateRoomQuantity(room.type, parseInt(e.target.value))}
                      style={{ width: '60px' }}
                    />
                  </div>
                  {formData.checkIn && formData.checkOut && formData.checkOut > formData.checkIn && (
                    <div style={{
                      position: 'absolute',
                      bottom: '10px',
                      right: '10px',
                      backgroundColor: '#2c3e50',
                      color: 'white',
                      padding: '0.4rem 0.75rem',
                      borderRadius: '6px',
                      fontSize: '0.85rem',
                      fontWeight: 'bold',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                    }}>
                      Rooms Available: {availableCounts[room.type]}
                    </div>
                  )}

                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export default Booking;
