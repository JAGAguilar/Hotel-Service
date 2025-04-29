import React, { useState, useEffect, useCallback } from 'react'; // Added useCallback
import { db, collection, query, where, getDocs, auth, getDoc, doc, updateDoc, Timestamp } from '../../index.js'; // Added updateDoc, Timestamp
import { submitServiceRequest } from './user_service_request.js';
import { reservationCheckIn, reservationCheckOut } from '../booking/checkIn';
import { useNavigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';

function PostLoginUser() {
  // --- Existing State ---
  const [selectedReservationForService, setSelectedReservationForService] = useState(null); // Renamed for clarity
  const [invoice, setInvoice] = useState(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const [selectedTab, setSelectedTab] = useState('availability');
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [selectedRoom, setSelectedRoom] = useState(''); // For service request modal
  const [serviceDescription, setServiceDescription] = useState(''); // For service request modal
  const [showServiceModel, setShowServiceModel] = useState(false); // Renamed for clarity
  const [requestType, setRequestType] = useState(''); // For service request modal
  const [totalPoints, setTotalPoints] = useState(0);
  const [pastReservations, setPastReservations] = useState([]);
  const [currentReservations, setCurrentReservations] = useState([]);
  const [futureReservations, setFutureReservations] = useState([]);
  const [selectedListType, setSelectedListType] = useState('current');

  // --- NEW State for Editing ---
  const [editingReservationId, setEditingReservationId] = useState(null); // ID of reservation being edited
  const [editedRoomCounts, setEditedRoomCounts] = useState({}); // Temp room counts for the reservation being edited
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(null); // Error specific to editing
  const [isLoading, setIsLoading] = useState(false); // General loading state (check-in, check-out, cancel, update)

  const navigate = useNavigate();

  // --- Existing Room Types ---
  const roomTypes = {
    "standard king": {
      name: "Standard King",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-king-guestroom-6520-hor-wide.jpg"
    },
    "double deluxe": {
      name: "Double Deluxe",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/CJSFP/cjsfp-double-guestroom-6523-hor-wide.jpg"
    },
    "suite": {
      name: "Suite",
      image: "https://cache.marriott.com/content/dam/marriott-renditions/FEZMC/fezmc-suite-0009-hor-wide.jpg"
    },
    "single": {
      name: "Single",
      image: "https://static.travelclick.com/be/v2/113792/media/room/image/bedford_room_single3_0423.jpg"
    }
  };

  // --- Fetch User Data and Initial Reservations ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserEmail(user.email);
        fetchReservations(user.email); // Changed function name

        const q = query(collection(db, "users"), where("uid", "==", user.uid));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          setTotalPoints(userData.loyaltyPoints || 0);
          setUserName(userData.name || "User");
        } else {
          setUserName("User");
          setTotalPoints(0);
        }
      } else {
        setUserEmail(null);
        setUserName("User");
        setTotalPoints(0);
        // Clear reservations if user logs out
        setPastReservations([]);
        setCurrentReservations([]);
        setFutureReservations([]);
      }
    });
    return () => unsubscribe();
  }, []); // Run only on mount

  // --- Fetch/Refresh Reservations ---
  const fetchReservations = useCallback(async (email) => {
    if (!email) return;
    setIsLoading(true); // Indicate loading
    try {
      const availabilityRef = collection(db, "availability");
      const newPast = [];
      const newFuture = [];
      const newCurrent = [];

      const availabilityQuery = query(
        availabilityRef,
        where("email", "==", email),
        where("active", "==", true) // Only fetch active ones initially
      );

      const availabilitySnapshot = await getDocs(availabilityQuery);
      const now = new Date();
      const twelveHoursMs = 12 * 60 * 60 * 1000;

      availabilitySnapshot.docs.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        const checkInDate = data.checkIn?.toDate();
        const checkOutDate = data.checkOut?.toDate(); // Get checkout date too

        if (!checkInDate || !checkOutDate) return; // Skip if dates invalid

        const timeDiff = checkInDate.getTime() - now.getTime();
        const isPastCheckout = checkOutDate.getTime() < now.getTime(); // Check if checkout date is past

        const reservationData = { id: docSnapshot.id, ...data };

        if (data.checkedIn) { // Currently checked in
             newCurrent.push(reservationData);
         } else if (isPastCheckout) { // Checkout date is in the past and not checked in (should ideally be active: false, but handle just in case)
             newPast.push(reservationData); // Treat as past if checkout date is gone
         } else if (Math.abs(timeDiff) <= twelveHoursMs) { // Within 12 hours of check-in (and not checked in)
             newCurrent.push(reservationData);
         } else if (timeDiff > twelveHoursMs) { // More than 12 hours in the future
             newFuture.push(reservationData);
         } else { // More than 12 hours in the past (but check-out is still future/present) - treat as past due? Or current? Let's put in past for simplicity.
             newPast.push(reservationData);
         }

      });

      // Fetch inactive (cancelled/completed) reservations separately for the 'past' list
      const inactiveQuery = query(
         availabilityRef,
         where("email", "==", email),
         where("active", "==", false)
       );
      const inactiveSnapshot = await getDocs(inactiveQuery);
       inactiveSnapshot.docs.forEach((docSnapshot) => {
         newPast.push({ id: docSnapshot.id, ...docSnapshot.data() });
       });


      // Sort reservations within each category if needed (e.g., by check-in date)
      const sortByCheckIn = (a, b) => a.checkIn.toDate() - b.checkIn.toDate();
      newPast.sort(sortByCheckIn);
      newCurrent.sort(sortByCheckIn);
      newFuture.sort(sortByCheckIn);


      setPastReservations(newPast);
      setFutureReservations(newFuture);
      setCurrentReservations(newCurrent);

    } catch (error) {
      console.error("Error fetching reservations:", error);
      // Handle error display to user if necessary
    } finally {
        setIsLoading(false); // Done loading
    }
  }, []); // No dependencies other than db


  // --- Determine which reservations to display based on selectedListType ---
   const reservationsToDisplay = React.useMemo(() => {
     switch (selectedListType) {
       case 'past':
         return pastReservations;
       case 'future':
         return futureReservations;
       case 'current':
       default:
         return currentReservations;
     }
   }, [selectedListType, pastReservations, currentReservations, futureReservations]);


  // --- Handlers for Check-in, Check-out, Keys, Invoice, Service Requests ---
  // (Largely the same, but ensure they use the correct reservation object and update state/re-fetch)
  const handleCheckIn = async (reservation) => {
    const reservationId = reservation.id;
    setIsLoading(true);
    console.log("Check In button pressed for this reservation", reservation.id);
    const success = await reservationCheckIn(reservationId);
    if (success) {
      await fetchReservations(userEmail); // Refresh list
      navigate(`/reservation-checkedIn/${reservationId}`);
    } else {
      alert("Check-in failed. Please try again.");
    }
    setIsLoading(false);
  }

  const handleCheckOut = async (reservation) => {
    setIsLoading(true);
    console.log("Check Out button pressed for this reservation", reservation.id);
    const success = await reservationCheckOut(reservation);
     if (success) {
         alert("Check-out successful!");
         await fetchReservations(userEmail); // Refresh list after checkout
     } else {
         alert("Check-out failed. Please try again.");
     }
    setIsLoading(false);
  }

  const handleKeyClick = (reservation) => {
    navigate(`/reservation-checkedIn/${reservation.id}`);
  };

  const handleInvoiceClick = async (reservation) => {
    // Existing logic is fine
     try {
       const reservationId = String(reservation.id);
       const invoicesRef = collection(db, "invoice");
       const invoiceQuery = query(
         invoicesRef,
         where("ReservationID", "==", reservationId)
       );
       const invoiceSnapshot = await getDocs(invoiceQuery);
       if (!invoiceSnapshot.empty) {
         const invoiceDoc = invoiceSnapshot.docs[0];
         setInvoice(invoiceDoc.data());
       } else {
         setInvoice(null);
       }
       setInvoiceModalOpen(true);
     } catch (error) {
       console.error("Error fetching invoice:", error);
       setInvoice(null);
       setInvoiceModalOpen(true); // Show modal even if error occurs
     }
  };

  const handleHousekeepingClick = (reservation) => {
    setSelectedReservationForService(reservation); // Set the reservation for the modal
    setRequestType("housekeeping");
    setShowServiceModel(true);
  };

  const handleMaintenanceClick = (reservation) => {
    setSelectedReservationForService(reservation); // Set the reservation for the modal
    setRequestType("maintenance");
    setShowServiceModel(true);
  };

  const handleServiceRequest = async () => { // Removed type argument, use requestType state
    if (!selectedRoom || !serviceDescription || !selectedReservationForService) {
      alert("Please select a room and enter a description.");
      return;
    }

    const requestData = {
      description: serviceDescription,
      housekeeping: requestType === 'housekeeping',
      maintenance: requestType === 'maintenance',
      roomService: false, // Assuming no room service button here yet
      reservations: selectedRoom, // This should be the specific room number
      email: userEmail, // Use logged-in user's email
      timestamp: new Date(),
      reservationId: selectedReservationForService.id // Link to the reservation ID
    };

    setIsLoading(true); // Indicate processing
    try {
      const docId = await submitServiceRequest(requestData);
      alert(`Service request submitted! ID: ${docId}`);
      // Reset modal state
      setServiceDescription('');
      setSelectedRoom('');
      setShowServiceModel(false);
      setSelectedReservationForService(null);
    } catch (error) {
      console.error("Failed to submit service request:", error);
      alert("Failed to submit service request.");
    } finally {
      setIsLoading(false);
    }
  };


  // --- NEW: Edit Functionality Handlers ---

  // Start editing a specific reservation
  const handleEditClick = (reservation) => {
    setEditingReservationId(reservation.id);
    setEditedRoomCounts(reservation.bookedRooms || {}); // Initialize with current rooms
    setAvailabilityError(null); // Clear previous errors
    // Optional: Immediately check availability, or wait until save
    // checkAvailabilityForEdit(reservation);
  };

  // Cancel the editing process for the current reservation
  const handleCancelEdit = () => {
    setEditingReservationId(null);
    setEditedRoomCounts({});
    setAvailabilityError(null);
    setIsCheckingAvailability(false);
  };

  // Handle changes in the room count input fields during editing
  const handleRoomCountChange = (type, value) => {
    setEditedRoomCounts(prev => ({
      ...prev,
      [type]: parseInt(value) >= 0 ? parseInt(value) : 0 // Ensure non-negative
    }));
  };

  // Check availability specifically for the reservation being edited
   const checkAvailabilityForEdit = async (reservation) => {
       if (!reservation || !reservation.checkIn || !reservation.checkOut) return false;

       setIsCheckingAvailability(true);
       setAvailabilityError(null);
       const checkInDate = reservation.checkIn.toDate();
       const checkOutDate = reservation.checkOut.toDate();

       try {
           const roomTypesSnapshot = await getDocs(collection(db, "roomTypes"));
           const roomTypeInventories = roomTypesSnapshot.docs.reduce((acc, doc) => {
               acc[doc.id.trim()] = doc.data().inventory || 0;
               return acc;
           }, {});

           const availabilityCol = collection(db, "availability");
           const conflictQuery = query(
               availabilityCol,
               where("active", "==", true),
               where("checkOut", ">", Timestamp.fromDate(checkInDate)),
               where("checkIn", "<", Timestamp.fromDate(checkOutDate))
           );
           const conflictSnapshot = await getDocs(conflictQuery);

           const currentBookedCounts = {};
           conflictSnapshot.docs.forEach(docSnap => {
               // Exclude the reservation currently being edited
               if (docSnap.id !== reservation.id && docSnap.data().bookedRooms) {
                   Object.entries(docSnap.data().bookedRooms).forEach(([type, quantity]) => {
                       const trimmedType = type.trim();
                       currentBookedCounts[trimmedType] = (currentBookedCounts[trimmedType] || 0) + Number(quantity);
                   });
               }
           });

           // Verify edited counts against available rooms
            let totalRoomsRequested = 0;
           for (const [roomType, requestedQuantity] of Object.entries(editedRoomCounts)) {
              const numRequested = Number(requestedQuantity);
              totalRoomsRequested += numRequested;
               const totalInventory = roomTypeInventories[roomType.trim()] || 0;
               const currentlyBooked = currentBookedCounts[roomType.trim()] || 0;
               const available = totalInventory - currentlyBooked;

               if (numRequested < 0) {
                   setAvailabilityError(`Room count cannot be negative.`);
                   setIsCheckingAvailability(false);
                   return false; // Indicate failure
               }
               if (numRequested > available) {
                   setAvailabilityError(`Not enough rooms of type "${roomType}" available. Available: ${available}`);
                   setIsCheckingAvailability(false);
                   return false; // Indicate failure
               }
           }

            // Prevent updating to zero rooms via edit
            if (totalRoomsRequested === 0) {
              setAvailabilityError("Cannot set all room counts to zero via edit. Use 'Cancel Reservation' instead.");
              setIsCheckingAvailability(false);
              return false;
            }


           return true; // Indicate success

       } catch (error) {
           console.error("Error checking availability for edit:", error);
           setAvailabilityError("Failed to check room availability.");
           return false; // Indicate failure
       } finally {
           setIsCheckingAvailability(false);
       }
   };


  // Update the reservation in Firestore after editing
  const handleUpdateReservation = async (reservation) => {
    setIsLoading(true); // Use general loading indicator
    const isAvailable = await checkAvailabilityForEdit(reservation); // Re-check availability just before update

    if (!isAvailable) {
        setIsLoading(false);
        alert("Update failed: Rooms are no longer available as requested or an error occurred.");
        return; // Stop if not available
    }

    try {
      const reservationRef = doc(db, "availability", reservation.id);
      await updateDoc(reservationRef, {
        bookedRooms: editedRoomCounts,
        // Optionally update a 'lastModified' timestamp
         lastModified: Timestamp.now()
      });

      alert("Reservation updated successfully!");
      setEditingReservationId(null); // Exit editing mode
      await fetchReservations(userEmail); // Refresh the list to show updated data

    } catch (error) {
      console.error("Failed to update reservation:", error);
      alert("Could not update reservation. Please try again.");
      setAvailabilityError("An error occurred during the update.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- NEW: Cancellation Handler ---
  const handleCancelReservation = async (reservationId) => {
    if (window.confirm("Are you sure you want to cancel this reservation?")) {
      setIsLoading(true);
      try {
        const reservationRef = doc(db, "availability", reservationId);
        await updateDoc(reservationRef, {
          active: false,
          // Optionally add a cancellation timestamp
           cancelledAt: Timestamp.now()
        });
        alert("Reservation successfully cancelled.");
        // Refresh the reservations list to move it to 'past' or remove from 'current'/'future'
        await fetchReservations(userEmail);
        setEditingReservationId(null); // Ensure we exit edit mode if cancelling the edited one
      } catch (error) {
        console.error("Error cancelling reservation:", error);
        alert("Failed to cancel reservation. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }
  };


  // --- Add-Ons Logic (Existing) ---
  const addOns = [
    { name: "Extra Pillows", price: 5, image: "https://imgur.com/ojXxdWz.png" },
    { name: "Extra Towels", price: 5, image: "https://images.ctfassets.net/9hll0m1ctx1b/5p97qIDMvVFN99YHtud40T/79b3ec2e3ba73f57dae4dafaf37fefae/white-towels.jpg?w=1000&h=667&q=80&fm=webp" },
    { name: "Extra Blankets", price: 10, image: "https://imgur.com/xq77vtV.png" },
    { name: "Breakfast per Day", price: 20, image: "https://imgur.com/ZPZLIp8.png" },
    { name: "Valet Parking", price: 30, image: "https://imgur.com/3Etcssf.png" },
    { name: "Memory Foam Mattress", price: 75, image: "https://m.media-amazon.com/images/I/81q5HqHdu4L._AC_SL1500_.jpg" },
    { name: "Stocked Mini Fridge (Non-Alcoholic) per Day", price: 50, image: "https://imgur.com/T709O13.png" },
    { name: "Stocked Mini Fridge (Alcoholic) per Day", price: 75, image: "https://imgur.com/jg7SMzC.png" }
  ];

  const handleAddOnChange = (name, value) => {
    setSelectedAddOns(prev => ({
      ...prev,
      [name]: value ? parseInt(value, 10) : 0
    }));
  };

  const calculateTotal = () => {
    return addOns.reduce((total, addOn) => {
      return total + (selectedAddOns[addOn.name] || 0) * addOn.price;
    }, 0);
  };


  return (
    <div style={styles.container}>
      <div style={styles.loyaltyPanel}>
        <p style={styles.loyaltyText}><strong>Total Loyalty Points:</strong> {totalPoints}</p>
      </div>

      <div style={styles.wrapper}>
        <h1 style={styles.welcome}>Welcome, {userName}!</h1>

        {/* Tabs: Availability / Add-Ons */}
        <div style={styles.tabContainer}>
           <button
             onClick={() => setSelectedTab('availability')}
             style={selectedTab === 'availability' ? styles.tabButtonActive : styles.tabButton}
           >
             My Reservations
           </button>
           <button
             onClick={() => setSelectedTab('addons')}
             style={selectedTab === 'addons' ? styles.tabButtonActive : styles.tabButton}
            >
             Add-Ons
           </button>
         </div>

        {/* Heading based on Tab */}
        {selectedTab === 'availability' ? (
          <div style={styles.headingBox}>
            <h2 style={styles.heading}>Your Reservations</h2>
            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {['current', 'future', 'past'].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedListType(type)}
                  style={selectedListType === type ? styles.listButtonActive : styles.listButton}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div style={styles.headingBox}>
            <h2 style={styles.heading}>Hotel Room Add-Ons</h2>
          </div>
        )}
      </div>

      {/* Content based on Tab */}
      {selectedTab === 'availability' ? (
        // --- Reservation List ---
        isLoading ? <p style={styles.loadingText}>Loading reservations...</p> : // Loading indicator
        reservationsToDisplay.length > 0 ? (
          reservationsToDisplay.map((avail) => {
            const isEditingThis = editingReservationId === avail.id;
            const canModify = (selectedListType === 'current' || selectedListType === 'future') && !avail.checkedIn && avail.active;
            const isCheckedIn = avail.checkedIn && avail.active;
            const isCancelled = !avail.active;


             return (
              <div key={avail.id} style={isCancelled ? styles.cancelledCard : styles.card}> {/* Style cancelled cards differently */}
                {/* Show Cancelled/Checked In Label */}
                {isCancelled && <p style={styles.statusLabelCancelled}>Cancelled</p>}
                {isCheckedIn && <p style={styles.statusLabelCheckedIn}>Checked In</p>}

                <p><strong>Reservation ID:</strong> {avail.id}</p>
                {/* Display Customer Name */}
                {avail.name && <p><strong>Name:</strong> {avail.name}</p>}
                <p><strong>Check-In:</strong> {avail.checkIn?.toDate().toLocaleDateString()} {avail.checkIn?.toDate().toLocaleTimeString()}</p>
                <p><strong>Check-Out:</strong> {avail.checkOut?.toDate().toLocaleDateString()} {avail.checkOut?.toDate().toLocaleTimeString()}</p>

                {/* Room Details - Edit Mode vs View Mode */}
                <h3 style={styles.subHeading}>Rooms Booked:</h3>
                {(isEditingThis ? editedRoomCounts : avail.bookedRooms) &&
                  Object.entries(isEditingThis ? editedRoomCounts : avail.bookedRooms).map(([type, quantity]) => {
                    const roomInfo = roomTypes[type.trim().toLowerCase()];
                    return (
                      <div key={type} style={styles.roomDetailItem}>
                         {roomInfo?.image && !isEditingThis && ( // Only show image in view mode
                           <img src={roomInfo.image} alt={roomInfo.name} style={styles.roomImageSmall} />
                         )}
                         <div style={styles.roomText}>
                           <span><strong>Type:</strong> {roomInfo?.name || type}</span>
                           <span>
                             <strong>Quantity:</strong>{" "}
                             {isEditingThis ? (
                               <input
                                 type="number"
                                 min="0"
                                 value={editedRoomCounts[type] ?? 0}
                                 onChange={(e) => handleRoomCountChange(type, e.target.value)}
                                 style={styles.inputFieldSmall}
                                 disabled={isLoading || isCheckingAvailability}
                               />
                             ) : (
                               quantity
                             )}
                           </span>
                         </div>
                      </div>
                    );
                  })}

                {/* Display Availability Error if editing this reservation */}
                {isEditingThis && availabilityError && <p style={styles.errorText}>{availabilityError}</p>}
                 {/* Display Assigned Rooms if available and checked in */}
                  {isCheckedIn && avail.assignedRooms && Object.keys(avail.assignedRooms).length > 0 && (
                      <>
                          <h3 style={styles.subHeading}>Assigned Room(s):</h3>
                          <p>
                              {Object.entries(avail.assignedRooms)
                                  .map(([type, numbers]) => `${type}: ${numbers.join(', ')}`)
                                  .join('; ')}
                          </p>
                      </>
                  )}

                {/* Button Group */}
                {!isCancelled && ( // Only show buttons if not cancelled
                  <div style={styles.buttonGroup}>
                    {!isEditingThis ? (
                      // --- VIEW MODE BUTTONS ---
                       <>
                        {/* Edit Button (only for current/future, not checked in) */}
                        {canModify && (
                          <button onClick={() => handleEditClick(avail)} style={styles.actionButtonEdit} disabled={isLoading}>Edit</button>
                        )}
                        {/* Cancel Button (only for current/future, not checked in) */}
                         {canModify && (
                           <button onClick={() => handleCancelReservation(avail.id)} style={styles.actionButtonCancel} disabled={isLoading}>Cancel</button>
                         )}

                        {/* Check-In button (only for current/future, not checked in) */}
                        {canModify && (
                           <button onClick={() => handleCheckIn(avail)} style={styles.actionButtonCheckIn} disabled={isLoading}>Check-In</button>
                        )}

                         {/* Check-Out button (only if checked in) */}
                         {isCheckedIn && (
                           <button onClick={() => handleCheckOut(avail)} style={styles.actionButtonCheckOut} disabled={isLoading}>Check-Out</button>
                         )}

                         {/* Room Key button (only if checked in) */}
                         {isCheckedIn && (
                           <button onClick={() => handleKeyClick(avail)} style={styles.actionButtonKey} disabled={isLoading}>Room Key</button>
                         )}

                         {/* Housekeeping/Maintenance (only if checked in and rooms assigned) */}
                         {isCheckedIn && avail.assignedRooms && Object.keys(avail.assignedRooms).length > 0 && (
                           <>
                             <button onClick={() => handleHousekeepingClick(avail)} style={styles.actionButtonService} disabled={isLoading}>Housekeeping</button>
                             <button onClick={() => handleMaintenanceClick(avail)} style={styles.actionButtonService} disabled={isLoading}>Maintenance</button>
                           </>
                         )}
                         {/* Invoice Button (Always show if not cancelled) */}
                        <button onClick={() => handleInvoiceClick(avail)} style={styles.actionButtonInvoice} disabled={isLoading}>Invoice</button>
                      </>
                    ) : (
                      // --- EDIT MODE BUTTONS ---
                      <>
                        <button onClick={() => handleUpdateReservation(avail)} style={styles.actionButtonSave} disabled={isLoading || isCheckingAvailability}>
                          {isLoading || isCheckingAvailability ? "Saving..." : "Save Changes"}
                        </button>
                        <button onClick={handleCancelEdit} style={styles.actionButtonCancelEdit} disabled={isLoading || isCheckingAvailability}>
                          Cancel Edit
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
             );
           })
        ) : (
           <p style={styles.noResultsText}>No {selectedListType} reservations found.</p> // Improved message
        )
      ) : (
        // --- Add-Ons Tab Content ---
        <div>
          {addOns.map((addOn, index) => (
            <div key={index} style={styles.card}> {/* Re-use card style */}
              <img
                src={addOn.image}
                alt={addOn.name}
                style={styles.addOnImage}
              />
              <label style={styles.addOnLabel}>
                 <span>{addOn.name} - ${addOn.price}</span> {/* Wrap text */}
                 <input
                   type="number"
                   min="0"
                   value={selectedAddOns[addOn.name] || ''}
                   onChange={(e) => handleAddOnChange(addOn.name, e.target.value)}
                   style={styles.inputFieldSmall} // Use smaller input
                 />
              </label>
            </div>
          ))}
          <h3 style={{ marginTop: '1.5rem', fontWeight: '600', color: '#fff', textShadow: '1px 1px 2px black' }}>
            Add-on Total: ${calculateTotal()}
          </h3>
          {/* Maybe add a button here to save add-ons to a specific FUTURE reservation? Requires more state/logic */}
        </div>
      )}

      {/* --- Modals --- */}
       {/* Service Request Modal */}
      {showServiceModel && selectedReservationForService && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h3>Request {requestType.charAt(0).toUpperCase() + requestType.slice(1)}</h3>
            <label>
              Select Room:
              <select
                value={selectedRoom}
                onChange={(e) => setSelectedRoom(e.target.value)}
                style={styles.inputField} // Use standard modal input field style
                required
              >
                <option value="">--Select Room--</option>
                 {/* Populate options from the selected reservation's assigned rooms */}
                 {selectedReservationForService.assignedRooms &&
                   Object.entries(selectedReservationForService.assignedRooms).flatMap(
                     ([type, roomNumbers]) =>
                       roomNumbers.map((roomNumber) => (
                         <option key={roomNumber} value={roomNumber}>
                           Room {roomNumber} ({type})
                         </option>
                       ))
                   )}
              </select>
            </label>
            <br />
            <label>
              Description:
              <textarea
                value={serviceDescription}
                onChange={(e) => setServiceDescription(e.target.value)}
                rows="4"
                style={{ ...styles.inputField, width: '100%' }} // Use standard modal input style
                required
              />
            </label>
            <br />
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-around' }}>
                <button
                  onClick={handleServiceRequest}
                  style={styles.serviceButton}
                  disabled={isLoading || !selectedRoom || !serviceDescription}
                >
                  {isLoading ? 'Submitting...' : 'Submit Request'}
                </button>
                <button
                  onClick={() => {
                      setShowServiceModel(false);
                      setSelectedReservationForService(null);
                      setServiceDescription('');
                      setSelectedRoom('');
                  }}
                  style={styles.cancelButton} // Re-use cancel style
                  disabled={isLoading}
                >
                  Close
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoiceModalOpen && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h2>Invoice Details</h2>
            {invoice ? (
              <>
                <p><strong>Reservation ID:</strong> {invoice.ReservationID}</p>
                <p><strong>Date:</strong> {invoice.date?.toDate().toLocaleDateString()}</p>
                <p><strong>Email:</strong> {invoice.email}</p>
                <p><strong>Subtotal:</strong> ${invoice.subTotal?.toFixed(2)}</p> {/* Add formatting */}
                 <p><strong>Discount:</strong> ${invoice.discountTotal?.toFixed(2)}</p>
                 <p><strong>Tax:</strong> ${invoice.tax?.toFixed(2)}</p>
                <p><strong>Total:</strong> ${invoice.total?.toFixed(2)}</p>
              </>
            ) : (
              <p>No invoice found for this reservation.</p>
            )}
             <div style={{ marginTop: '1rem' }}>
                <button
                  onClick={() => setInvoiceModalOpen(false)}
                  style={styles.cancelButton} // Re-use cancel style
                >
                  Close
                </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


// --- STYLES --- (Combine and refine styles)
const styles = {
  container: {
    position: 'relative',
    padding: '2rem',
    paddingTop: '5rem', // Add padding top to avoid overlap with loyalty panel
    textAlign: 'center',
    fontFamily: 'Arial, sans-serif',
    backgroundImage: 'url("https://images.unsplash.com/photo-1501117716987-c8e1ecb0e76c?auto=format&fit=crop&w=1950&q=80")',
    backgroundSize: 'cover',
    backgroundAttachment: 'fixed', // Keep background fixed
    minHeight: '100vh'
  },
  loyaltyPanel: {
    position: 'fixed', // Fixed position
    top: '1rem',       // Position from top
    right: '1rem',      // Position from right
    backgroundColor: 'rgba(216, 195, 165, 0.9)', // Slightly transparent
    padding: '0.75rem 1.25rem',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    fontWeight: '600',
    zIndex: 1000, // Ensure it's on top
    border: '1px solid rgba(0,0,0,0.1)',
  },
  loyaltyText: {
    margin: 0,
    fontSize: '1.1rem',
    color: '#3a2e24', // Darker brown
    fontWeight: '700',
  },
  wrapper: {
    maxWidth: '800px', // Wider wrapper
    margin: '0 auto',
    textAlign: 'center', // Center welcome message and tabs
  },
  welcome: {
    fontSize: '2.8rem', // Slightly smaller welcome
    fontWeight: '700',
    color: '#FFFFFF', // White text
    textShadow: '2px 2px 6px rgba(0,0,0,0.6)',
    marginBottom: '1.5rem'
  },
  tabContainer: {
    display: 'flex',
    gap: '1rem',
    marginBottom: '2rem',
    justifyContent: 'center', // Center tabs
  },
  tabButton: {
    padding: '0.75rem 1.5rem',
    fontWeight: '600',
    fontSize: '1rem',
    border: '1px solid #a38d74', // Brownish border
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.8)', // Semi-transparent white
    color: '#4a3b2f', // Dark brown text
    cursor: 'pointer',
    transition: 'all 0.3s ease-in-out',
  },
  tabButtonActive: {
     padding: '0.75rem 1.5rem',
     fontWeight: '600',
     fontSize: '1rem',
     border: '1px solid #4a3b2f',
     borderRadius: '10px',
     backgroundColor: '#6d4c41', // Active tab bg color (darker brown)
     color: '#fff', // White text for active tab
     cursor: 'pointer',
     transition: 'all 0.3s ease-in-out',
     boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)',
  },
  listButton: {
    padding: '0.6rem 1.2rem', // Adjusted padding
    border: '1px solid #a38d74', // Brownish border
    borderRadius: '8px',
    backgroundColor: 'rgba(255, 255, 255, 0.75)', // More transparent white
    cursor: 'pointer',
    fontWeight: 'bold',
    color: '#4a3b2f', // Dark brown text
    transition: 'all 0.2s ease',
  },
   listButtonActive: {
     padding: '0.6rem 1.2rem',
     border: '1px solid #4a3b2f',
     borderRadius: '8px',
     backgroundColor: '#6d4c41', // Darker brown for active list button
     cursor: 'pointer',
     fontWeight: 'bold',
     color: 'white', // White text
     boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.2)',
     transition: 'all 0.2s ease',
   },
  headingBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: '2rem', // Space below heading and list buttons
  },
  heading: {
    backgroundColor: 'rgba(234, 216, 192, 0.85)', // Semi-transparent beige
    padding: '1rem 2rem', // Adjusted padding
    borderRadius: '20px',
    display: 'inline-block',
    marginBottom: '1rem', // Space between heading and list buttons
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    textAlign: 'center',
    color: '#4a3b2f', // Dark brown text
    fontSize: '1.8rem', // Adjusted size
  },
  card: {
    backgroundColor: 'rgba(242, 228, 207, 0.9)', // Semi-transparent light beige
    backdropFilter: 'blur(5px)',
    padding: '1.5rem',
    margin: '1.5rem auto', // Increased margin between cards
    borderRadius: '16px',
    maxWidth: '750px', // Slightly wider cards
    boxShadow: '0 6px 15px rgba(0,0,0,0.15)',
    textAlign: 'left',
    border: '1px solid rgba(0,0,0,0.1)',
    position: 'relative', // For status labels
  },
   cancelledCard: { // Style for cancelled reservations
     backgroundColor: 'rgba(220, 220, 220, 0.85)', // Greyish background
     backdropFilter: 'blur(5px)',
     padding: '1.5rem',
     margin: '1.5rem auto',
     borderRadius: '16px',
     maxWidth: '750px',
     boxShadow: '0 4px 10px rgba(0,0,0,0.1)',
     textAlign: 'left',
     border: '1px solid rgba(0,0,0,0.1)',
     position: 'relative',
   },
   statusLabelCheckedIn: {
       position: 'absolute',
       top: '10px',
       right: '10px',
       backgroundColor: '#28a745', // Green
       color: 'white',
       padding: '4px 8px',
       borderRadius: '4px',
       fontSize: '0.85rem',
       fontWeight: 'bold',
   },
   statusLabelCancelled: {
       position: 'absolute',
       top: '10px',
       right: '10px',
       backgroundColor: '#dc3545', // Red
       color: 'white',
       padding: '4px 8px',
       borderRadius: '4px',
       fontSize: '0.85rem',
       fontWeight: 'bold',
   },
   subHeading: {
       fontSize: '1.1rem',
       color: '#3a2e24',
       marginTop: '1rem',
       marginBottom: '0.5rem',
       borderBottom: '1px solid #d4b49b',
       paddingBottom: '0.3rem',
   },
  roomDetailItem: {
      display: 'flex',
      alignItems: 'center',
      marginBottom: '0.75rem',
      gap: '1rem',
  },
  roomImageSmall: {
      width: '80px', // Smaller image size
      height: '60px',
      objectFit: 'cover',
      borderRadius: '8px',
      flexShrink: 0, // Prevent image from shrinking
  },
  roomText: {
      display: 'flex',
      flexDirection: 'column', // Stack type and quantity vertically
      gap: '0.2rem',
  },
  inputFieldSmall: { // For room count inputs and add-on inputs
    width: '60px', // Small width
    padding: '0.3rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #ccc',
    textAlign: 'center',
    marginLeft: '0.5rem', // Space from label
  },
  addOnImage: { // Image for add-ons tab
    width: '100%',
    height: '180px',
    objectFit: 'cover',
    borderRadius: '12px',
    marginBottom: '1rem'
  },
  addOnLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: '500',
    fontSize: '1rem'
  },
  buttonGroup: {
    display: 'flex',
    flexWrap: 'wrap', // Allow buttons to wrap on smaller screens
    gap: '0.75rem', // Space between buttons
    marginTop: '1.5rem', // Space above button group
    paddingTop: '1rem', // Add padding above buttons
    borderTop: '1px solid #d4b49b', // Separator line
  },
  // --- Action Button Styles --- (More specific styles)
   actionButtonBase: { // Base style for consistent padding, border, etc.
     padding: '0.5rem 1rem', // Adjusted padding
     fontSize: '0.9rem',    // Consistent font size
     fontWeight: '600',
     border: 'none',
     borderRadius: '8px',
     cursor: 'pointer',
     boxShadow: '0 2px 5px rgba(0,0,0,0.15)',
     transition: 'all 0.2s ease',
     textAlign: 'center',
   },
   actionButtonEdit: {
     backgroundColor: '#ffc107', // Yellow (Warning)
     color: '#333',
   },
   actionButtonCancel: {
     backgroundColor: '#dc3545', // Red (Danger)
     color: '#fff',
   },
    actionButtonCheckIn: {
      backgroundColor: '#28a745', // Green (Success)
      color: '#fff',
    },
    actionButtonCheckOut: {
      backgroundColor: '#fd7e14', // Orange
      color: '#fff',
    },
    actionButtonKey: {
      backgroundColor: '#0dcaf0', // Cyan (Info)
      color: '#fff',
    },
    actionButtonService: {
       backgroundColor: '#6c757d', // Grey (Secondary)
       color: '#fff',
    },
    actionButtonInvoice: {
       backgroundColor: '#6d4c41', // Brown (Original theme)
       color: '#fff',
    },
    actionButtonSave: {
      backgroundColor: '#198754', // Darker Green
      color: '#fff',
    },
    actionButtonCancelEdit: {
       backgroundColor: '#6c757d', // Grey
       color: '#fff',
    },
    // --- End Action Button Styles ---
   errorText: {
       color: '#c53030',
       fontWeight: 'bold',
       fontSize: '0.9rem',
       marginTop: '0.5rem',
   },
   loadingText: {
       fontSize: '1.2rem',
       fontWeight: 'bold',
       color: '#fff',
       marginTop: '2rem',
       textShadow: '1px 1px 2px black',
   },
   noResultsText: {
       fontStyle: 'italic',
       color: '#eee', // Lighter color for no results
       marginTop: '2rem',
       fontSize: '1.1rem',
       textShadow: '1px 1px 2px black',
   },
  // --- Modal Styles ---
  modelOverlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)', // Darker overlay
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1010, // Ensure modals are above loyalty panel
  },
  modelContent: {
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '12px', // More rounded corners
    width: '90%', // Responsive width
    maxWidth: '450px', // Max width
    textAlign: 'center',
    boxShadow: '0 8px 25px rgba(0,0,0,0.2)',
  },
  inputField: { // Style for modal inputs/selects
     padding: '0.6rem', // Slightly more padding
     borderRadius: '8px',
     border: '1px solid #ccc',
     width: '100%',
     marginBottom: '1rem',
     boxSizing: 'border-box',
     fontSize: '1rem',
  },
  serviceButton: { // Submit Service Request Button
    backgroundColor: '#2c3e50', // Dark Blue/Grey
    color: '#fff',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  cancelButton: { // Close Button for Modals
    backgroundColor: '#6c757d', // Grey
    color: '#fff',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
};


// Apply base styles to action buttons
Object.keys(styles).forEach(key => {
  if (key.startsWith('actionButton') && key !== 'actionButtonBase') {
    styles[key] = { ...styles.actionButtonBase, ...styles[key] };
  }
});


export default PostLoginUser;