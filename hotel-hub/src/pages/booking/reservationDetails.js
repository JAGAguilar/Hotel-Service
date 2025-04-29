import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  db,
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  Timestamp,
} from "../../index"; // Assuming updateDoc is already imported
import { reservationCheckIn, reservationCheckOut } from "../booking/checkIn";
import { submitServiceRequest } from "../login/user_service_request.js";

export default function ReservationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState(null);
  const [editedRoomCounts, setEditedRoomCounts] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState(null);
  const [availableRoomsByType, setAvailableRoomsByType] = useState({});
  const [isLoading, setIsLoading] = useState(false); // Use this for updates/cancellations
  const [invoice, setInvoice] = useState(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [showModel, setShowModel] = useState(false);
  const [requestType, setRequestType] = useState("");
  const [isCancelled, setIsCancelled] = useState(false); // State to track cancellation

  useEffect(() => {
    const fetchReservation = async () => {
      setLoading(true);
      try {
        const reservationRef = doc(db, "availability", id);
        const reservationSnap = await getDoc(reservationRef);

        if (reservationSnap.exists()) {
          const data = reservationSnap.data();
          setReservation({ id: reservationSnap.id, ...data });
          setEditedRoomCounts({ ...data.bookedRooms });
          setIsCancelled(!data.active); // Set initial cancelled state
        } else {
          console.log("No such reservation!");
        }
      } catch (error) {
        console.error("Error fetching reservation:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReservation();
  }, [id]);

  // --- Availability Check and other existing functions remain the same ---
  const checkAvailability = async (
    checkIn,
    checkOut,
    existingReservationId = null
  ) => {
    setAvailabilityError(null);
    setIsLoading(true); // Indicate availability check is in progress
    console.log(
      "Checking availability for:",
      new Date(checkIn),
      "to",
      new Date(checkOut),
      "excluding ID:",
      existingReservationId
    );

    try {
      const roomTypesSnapshot = await getDocs(collection(db, "roomTypes"));
      const allRoomTypesData = roomTypesSnapshot.docs.map((doc) => ({
        type: doc.id.trim(),
        totalCount: doc.data().inventory || 0,
      }));
      console.log("Room Types Data:", allRoomTypesData);

      const availabilityCol = collection(db, "availability");
      const conflictQuery = query(
        availabilityCol,
        where("active", "==", true),
        where("checkOut", ">", Timestamp.fromDate(checkIn)),
        where("checkIn", "<", Timestamp.fromDate(checkOut))
      );
      const conflictSnapshot = await getDocs(conflictQuery);
      console.log(
        "Number of overlapping reservations:",
        conflictSnapshot.docs.length
      );

      const bookedCounts = {};
      conflictSnapshot.docs.forEach((docSnap) => {
        const bookingData = docSnap.data();
        console.log(
          "Overlapping Reservation ID:",
          docSnap.id,
          "Data:",
          bookingData
        );
        if (
          bookingData.bookedRooms &&
          typeof bookingData.bookedRooms === "object" &&
          docSnap.id !== existingReservationId
        ) {
          Object.entries(bookingData.bookedRooms).forEach(
            ([type, quantity]) => {
              const trimmedType = type.trim();
              bookedCounts[trimmedType] =
                (bookedCounts[trimmedType] || 0) + Number(quantity);
              console.log(
                `  Booked ${quantity} of ${trimmedType}, current bookedCounts[${trimmedType}]:`,
                bookedCounts[trimmedType]
              );
            }
          );
        } else if (docSnap.id === existingReservationId) {
          console.log("  Skipping current reservation for booked counts.");
        } else {
          console.log("  Skipping reservation due to missing/invalid bookedRooms.");
        }
      });
      console.log(
        "Total booked counts for this period (excluding current):",
        bookedCounts
      );

      const currentAvailable = {};
      allRoomTypesData.forEach((room) => {
        const booked = bookedCounts[room.type] || 0;
        currentAvailable[room.type] = Math.max(0, room.totalCount - booked);
        console.log(
          `  Total ${room.type}: ${room.totalCount}, Booked: ${booked}, Available: ${currentAvailable[room.type]}`
        );
      });
      console.log(
        "Calculated Availability for Edit:",
        new Date(checkIn),
        "to",
        new Date(checkOut),
        currentAvailable
      );

      setAvailableRoomsByType(currentAvailable);
    } catch (error) {
      console.error("Error checking availability:", error);
      setAvailabilityError("Failed to check availability.");
    } finally {
      setIsLoading(false); // Availability check complete
    }
  };
  const isCurrent = (checkInTimestamp) => {
    const now = new Date();
    const checkInDate = checkInTimestamp.toDate();
    const diffHours = (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    return Math.abs(diffHours) <= 12;
  };

  const isFuture = (checkInTimestamp) => {
    const now = new Date();
    const checkInDate = checkInTimestamp.toDate();
    return checkInDate.getTime() > now.getTime(); // Check if check-in is strictly in the future
  };


  // --- Service Request and other handlers remain the same ---
  const handleServiceRequest = async (type) => {
    if (!selectedRoom || !serviceDescription) {
      alert("Please select a room and enter a description.");
      return;
    }

    const requestData = {
      description: serviceDescription,
      housekeeping: type === "housekeeping",
      maintenance: type === "maintenance",
      roomService: type === "room service",
      reservations: selectedRoom,
      email: reservation.email,
      timestamp: new Date(),
    };

    try {
      const docId = await submitServiceRequest(requestData);
      alert(`Service request submitted! ID: ${docId}`);
      setServiceDescription("");
      setSelectedRoom(null);
      setShowModel(false); // Close modal on success
    } catch (error) {
      console.error("Failed to submit service request:", error);
      alert("Failed to submit service request.");
    }
  };
  const handleHousekeepingClick = (reservation) => {
    // No need to set reservation again, it's already in state
    openModel("housekeeping");
  };

  const handleMaintenanceClick = (reservation) => {
    // No need to set reservation again
    openModel("maintenance");
  };

  const openModel = (type) => {
    setRequestType(type);
    setShowModel(true);
  };
  const handleKeyClick = (reservation) => {
    navigate(`/reservation-checkedIn/${reservation.id}`);
  };
  const handleCheckIn = async (reservation) => {
    const reservationId = reservation.id;
    console.log("Check In button pressed for this reservation", reservation.id);
    const success = await reservationCheckIn(reservationId);

    if (success) {
      // Re-fetch reservation data to update status
      const updatedReservationSnap = await getDoc(doc(db, "availability", reservationId));
      if (updatedReservationSnap.exists()) {
        setReservation({ id: updatedReservationSnap.id, ...updatedReservationSnap.data() });
      }
      navigate(`/reservation-checkedIn/${reservationId}`);
    } else {
      alert("Check-in failed. Please try again.");
    }
  };

  const handleCheckOut = async (reservation) => {
    console.log("Check Out button pressed for this reservation", reservation.id);
    setIsLoading(true);
    try {
       const success = await reservationCheckOut(reservation);
       if(success){
          // Re-fetch reservation data to update status
          const updatedReservationSnap = await getDoc(doc(db, "availability", reservation.id));
          if (updatedReservationSnap.exists()) {
              setReservation({ id: updatedReservationSnap.id, ...updatedReservationSnap.data() });
          }
          alert("Check-out successful!");
       } else {
          alert("Check-out failed.");
       }
    } catch (error) {
        console.error("Error during check out:", error);
        alert("An error occurred during check-out.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleInvoiceClick = async (reservation) => {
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
        const invoiceData = invoiceDoc.data();

        console.log("Found invoice:", invoiceData);

        setInvoice(invoiceData);
      } else {
        console.log("No invoice found for this reservation.");
        setInvoice(null); // important to clear old invoice if no result
      }

      setInvoiceModalOpen(true); // open the modal regardless
    } catch (error) {
      console.error("Error fetching invoice:", error);
    }
  };

  const handleUpdateReservation = async () => {
    setIsLoading(true);
    setAvailabilityError(null);

    try {
      const reservationRef = doc(db, "availability", reservation.id);
      const reservationSnap = await getDoc(reservationRef);
      const reservationData = reservationSnap.data();

      if (
        !reservationData ||
        !reservationData.checkIn ||
        !reservationData.checkOut
      ) {
        console.error(
          "Error: checkIn or checkOut data is missing or invalid in the reservation."
        );
        setAvailabilityError("Invalid reservation dates.");
        setIsLoading(false); // Stop loading
        return;
      }

      // Convert Firebase Timestamps to JavaScript Date objects
      const checkInDate = reservationData.checkIn.toDate();
      const checkOutDate = reservationData.checkOut.toDate();

      // Fetch current room types inventory
      const roomTypesSnapshot = await getDocs(collection(db, "roomTypes"));
      const roomTypeInventories = roomTypesSnapshot.docs.reduce((acc, doc) => {
        acc[doc.id.trim()] = doc.data().inventory || 0;
        return acc;
      }, {});

      // Check availability against current overlapping bookings (excluding this reservation)
      const availabilityCol = collection(db, "availability");
      const conflictQuery = query(
        availabilityCol,
        where("active", "==", true),
        where("checkOut", ">", Timestamp.fromDate(checkInDate)), // Use the Date object
        where("checkIn", "<", Timestamp.fromDate(checkOutDate)) // Use the Date object
      );
      const conflictSnapshot = await getDocs(conflictQuery);

      const currentBookedCounts = {};
      conflictSnapshot.docs.forEach((docSnap) => {
        if (docSnap.id !== reservation.id && docSnap.data().bookedRooms) {
          Object.entries(docSnap.data().bookedRooms).forEach(
            ([type, quantity]) => {
              const trimmedType = type.trim();
              currentBookedCounts[trimmedType] =
                (currentBookedCounts[trimmedType] || 0) + Number(quantity);
            }
          );
        }
      });

      // Verify if the edited room counts are within the available limits
      let totalRoomsRequested = 0;
      for (const [roomType, requestedQuantity] of Object.entries(
        editedRoomCounts
      )) {
        const numRequested = Number(requestedQuantity);
        totalRoomsRequested += numRequested;
        const totalInventory = roomTypeInventories[roomType.trim()] || 0;
        const currentlyBooked = currentBookedCounts[roomType.trim()] || 0;
        const available = totalInventory - currentlyBooked;

        if (numRequested > available) {
          setAvailabilityError(
            `Not enough rooms of type "${roomType}" available for the selected dates. Available: ${available}`
          );
          setIsLoading(false); // Stop loading
          return;
        }
        if (numRequested < 0) {
           setAvailabilityError(`Room count cannot be negative.`);
           setIsLoading(false); // Stop loading
           return;
        }
      }

      // Check if the user is trying to set all room counts to zero (like a cancellation)
       if (totalRoomsRequested === 0) {
         setAvailabilityError("To cancel, please use the 'Cancel Reservation' button.");
         setIsLoading(false);
         return;
       }


      // Perform update
      await updateDoc(reservationRef, {
        bookedRooms: editedRoomCounts,
      });

      alert("Reservation updated.");
      setReservation((prev) => ({
        ...prev,
        bookedRooms: editedRoomCounts,
      }));
      setIsEditing(false);
      setAvailabilityError(null); // Clear error on success
    } catch (error) {
      console.error("Failed to update reservation:", error);
      alert("Could not update reservation.");
      setAvailabilityError("An error occurred while updating."); // Set general error
    } finally {
      setIsLoading(false);
    }
  };

  // *** NEW: Handle Cancellation ***
  const handleCancelReservation = async () => {
    if (
      window.confirm("Are you sure you want to cancel this reservation?")
    ) {
      setIsLoading(true);
      try {
        const reservationRef = doc(db, "availability", id);
        await updateDoc(reservationRef, {
          active: false,
        });
        alert("Reservation successfully cancelled.");
        setIsCancelled(true); // Update local state
        setReservation((prev) => ({ ...prev, active: false })); // Update reservation state
        setIsEditing(false); // Exit editing mode if active
        // Optionally navigate away or disable further actions
        // navigate('/some-confirmation-page');
      } catch (error) {
        console.error("Error cancelling reservation:", error);
        alert("Failed to cancel reservation. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (loading) {
    return <div className="p-4">Loading reservation...</div>;
  }

  // Show different message if cancelled
  if (isCancelled) {
      return (
       <div style={styles.pageWrapper}>
         <div style={styles.card}>
           <h1 style={styles.heading}>Reservation Cancelled</h1>
           <p>This reservation (ID: {id}) has been cancelled.</p>
           <p><strong>Email:</strong> {reservation?.email}</p>
           <p><strong>Original Check-In:</strong> {reservation?.checkIn?.toDate()?.toLocaleDateString()}</p>
            <p><strong>Original Check-Out:</strong> {reservation?.checkOut?.toDate()?.toLocaleDateString()}</p>
           <button onClick={() => navigate('/')} style={styles.backButton}> {/* Adjust navigation target */}
             Go to Home
           </button>
         </div>
       </div>
     );
  }


  if (!reservation) {
    return (
      <div className="p-4">
        <p>No reservation found or it might be inactive.</p>
        <button onClick={() => navigate(-1)} className="mt-4 underline">
          Go Back
        </button>
      </div>
    );
  }

  // Determine if editing or cancelling should be allowed (e.g., not allowed if already checked in or past check-in)
  const canModify = !reservation.checkedIn && isFuture(reservation.checkIn);


  return (
    <div style={styles.pageWrapper}>
      <div style={styles.card}>
        <div style={styles.backButtonContainer}>
          <button style={styles.backButton} onClick={() => navigate(-1)}>
            {" "}
            ⬅Back{" "}
          </button>
        </div>
        {/* Show "Checked In" Label */}
        {reservation.checkedIn && (
          <p style={styles.checkedInLabel}>Checked In</p>
        )}
        <h1 style={styles.heading}>Reservation Details</h1>
        <p>
          <strong>Email:</strong> {reservation.email}
        </p>
        <p>
          <strong>Customer Name:</strong> {reservation.name}
        </p>
        <p>
          <strong>Check-In:</strong>{" "}
          {new Date(reservation.checkIn.toDate()).toLocaleDateString()}
        </p>
        <p>
          <strong>Check-Out:</strong>{" "}
          {new Date(reservation.checkOut.toDate()).toLocaleDateString()}
        </p>

        <h2 style={styles.subheading}>Rooms:</h2>
        <ul style={styles.roomList}>
          {reservation.bookedRooms &&
            Object.entries(isEditing ? editedRoomCounts : reservation.bookedRooms).map(
              ([type, count]) => (
                <li key={type} style={styles.roomItem}>
                  {type}:{" "}
                  {isEditing ? (
                    <input
                      type="number"
                      min="0" // Allow 0 temporarily, handle validation in handleUpdateReservation
                      value={editedRoomCounts[type]} // Use editedRoomCounts directly
                      onChange={(e) =>
                        setEditedRoomCounts((prev) => ({
                          ...prev,
                          [type]: parseInt(e.target.value) || 0,
                        }))
                      }
                      style={styles.input}
                      disabled={isLoading || !canModify} // Disable if loading or cannot modify
                    />
                  ) : (
                    count
                  )}
                </li>
              )
            )}
        </ul>
        {availabilityError && <p style={styles.errorText}>{availabilityError}</p>}

        <div style={styles.buttonGroup}>
          {!isEditing ? (
            <>
              {/* Edit Button */}
              {canModify && (
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      checkAvailability(
                        reservation.checkIn.toDate(),
                        reservation.checkOut.toDate(),
                        reservation.id // Pass the reservation ID for exclusion
                      );
                    }}
                    style={styles.editButton}
                    disabled={isLoading} // Disable if loading
                  >
                    Edit Reservation
                  </button>
              )}

              {/* Cancel Button */}
               {canModify && (
                 <button
                   onClick={handleCancelReservation}
                   style={styles.cancelButton} // Use cancel button style
                   disabled={isLoading} // Disable if loading
                 >
                   Cancel Reservation
                 </button>
               )}


              {/* Check-In button */}
              {!reservation.checkedIn && isFuture(reservation.checkIn) && (
                <button
                  onClick={() => handleCheckIn(reservation)}
                  style={styles.checkInButton}
                  disabled={isLoading} // Disable if loading
                >
                  Check In
                </button>
              )}
              {/* Check-Out button */}
              {reservation.checkedIn && ( // Only show if checked in
                <button
                  onClick={() => handleCheckOut(reservation)}
                  style={styles.checkOutButton}
                  disabled={isLoading} // Disable if loading
                >
                  Check Out
                </button>
              )}
              {/* View Invoice button (always available if not cancelled) */}
              <button
                onClick={() => handleInvoiceClick(reservation)}
                style={styles.actionButton}
                disabled={isLoading} // Disable if loading
              >
                View Invoice
              </button>

              {/* Room Keys button (only if checked in) */}
              {reservation.checkedIn && (
                <>
                  <button
                    onClick={() => handleKeyClick(reservation)}
                    style={styles.actionButton}
                    disabled={isLoading} // Disable if loading
                  >
                    Room Keys
                  </button>
                  <button
                    onClick={() => handleHousekeepingClick(reservation)}
                    style={styles.actionButton}
                    disabled={isLoading} // Disable if loading
                  >
                    Housekeeping
                  </button>
                  <button
                    onClick={() => handleMaintenanceClick(reservation)}
                    style={styles.actionButton}
                    disabled={isLoading} // Disable if loading
                  >
                    Maintenance
                  </button>
                </>
              )}
            </>
          ) : ( // Buttons shown when editing
            <>
              <button
                onClick={handleUpdateReservation}
                style={styles.saveButton}
                disabled={isLoading || !canModify} // Disable if loading or cannot modify
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={() => {
                  setEditedRoomCounts({ ...reservation.bookedRooms });
                  setIsEditing(false);
                  setAvailableRoomsByType({});
                  setAvailabilityError(null);
                }}
                style={styles.cancelEditButton} // Maybe a different style for cancelling edit vs cancelling reservation
                disabled={isLoading}
              >
                Cancel Edit
              </button>
            </>
          )}
        </div>
      </div>
      {/* --- Modals remain the same --- */}
      {invoiceModalOpen && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h2>Invoice Details</h2>

            {invoice ? (
              <>
                <p>
                  <strong>Reservation ID:</strong> {invoice.ReservationID}
                </p>
                <p>
                  <strong>Date:</strong>{" "}
                  {invoice.date.toDate().toLocaleDateString()}
                </p>
                <p>
                  <strong>Email:</strong> {invoice.email}
                </p>
                <p>
                  <strong>Subtotal:</strong> ${invoice.subTotal}
                </p>
                <p>
                  <strong>Discount:</strong> ${invoice.discountTotal}
                </p>
                <p>
                  <strong>Tax:</strong> ${invoice.tax}
                </p>
                <p>
                  <strong>Total:</strong> ${invoice.total}
                </p>
              </>
            ) : (
              <p>No invoice found for this reservation.</p>
            )}

            <button
              onClick={() => setInvoiceModalOpen(false)}
              style={styles.cancelButton} // Re-use cancel style for close
            >
              Close
            </button>
          </div>
        </div>
      )}
      {/* This is the pop-up for when you click on the request maintenance/housekeeping */}
      {showModel && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h3>
              Request {requestType.charAt(0).toUpperCase() + requestType.slice(1)}
            </h3>
            <label>
              Room Number:
              <select
                value={selectedRoom || ""}
                onChange={(e) => setSelectedRoom(e.target.value)}
                style={styles.inputField} // Use inputField style from styles object
              >
                <option value="">Select a Room</option>
                {reservation?.assignedRooms &&
                  Object.entries(reservation.assignedRooms).flatMap(
                    ([roomType, roomNumbers]) =>
                      roomNumbers.map((roomNumber) => (
                        <option key={roomNumber} value={roomNumber}>
                          {roomNumber} ({roomType}) {/* Show type too */}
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
                style={{ ...styles.inputField, width: "80%" }} // Use inputField style from styles object
              />
            </label>
            <br />
            <button
              onClick={() => handleServiceRequest(requestType)}
              style={styles.serviceButton} // Use serviceButton style from styles object
            >
              Submit Request
            </button>
            <button
              onClick={() => setShowModel(false)}
              style={styles.cancelButton} // Use cancelButton style from styles object
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
const styles = { // Added cancelEditButton style
  pageWrapper: {
    backgroundColor: "#f7f0e8",
    minHeight: "100vh",
    padding: "2rem",
    display: "flex",
    justifyContent: "center",
    alignItems: "start",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  card: {
    backgroundColor: "#fff",
    padding: "2rem",
    borderRadius: "16px",
    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
    border: "1px solid #e0cfc0",
    maxWidth: "600px",
    width: "100%",
    position: 'relative', // Needed for absolute positioning of label
  },
  heading: {
    fontSize: "2rem",
    color: "#4a3b2f",
    marginBottom: "1.5rem",
    borderBottom: "2px solid #d4b49b",
    paddingBottom: "0.5rem",
  },
  subheading: {
    fontSize: "1.3rem",
    color: "#3a2e24",
    marginTop: "2rem",
    marginBottom: "1rem",
    borderBottom: "1px solid #ccb09a",
    paddingBottom: "0.3rem",
  },
  roomList: {
    listStyleType: "disc",
    paddingLeft: "1.5rem",
    marginBottom: "1.5rem",
  },
  roomItem: {
    marginBottom: "1rem",
  },
  input: {
    padding: "0.3rem 0.6rem",
    borderRadius: "6px",
    border: "1px solid #ccc",
    width: "60px",
    marginLeft: "0.5rem",
  },
  errorText: {
    color: "#c53030",
    fontWeight: "bold",
    marginTop: "1rem",
  },
  buttonGroup: {
    display: "flex",
    gap: "0.5rem", // Reduced gap slightly
    flexWrap: "wrap",
    marginTop: "2rem",
    justifyContent: "flex-start", // Align buttons to start
  },
  backButtonContainer: {
    position: "absolute",
    top: '15px', // Adjusted position
    right: '15px',
    zIndex: 1000,
  },
  backButton: {
    backgroundColor: "#6d4c41",
    color: "#fff",
    padding: "0.5rem 1rem", // Adjusted padding
    borderRadius: "5px",
    border: "none",
    cursor: "pointer",
    transition: "background 0.2s ease",
    fontWeight: 500,
    fontSize: '0.9rem', // Adjusted font size
  },
  editButton: {
    backgroundColor: "#4a90e2",
    color: "#fff",
    padding: "0.6rem 1rem", // Standardized padding
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    transition: "background 0.2s ease",
    fontSize: '0.9rem',
  },
  saveButton: {
    backgroundColor: "#28a745",
    color: "#fff",
    padding: "0.6rem 1rem",
    borderRadius: "8px",
    border: "none",
    cursor: "pointer",
    transition: "background 0.2s ease",
    fontSize: '0.9rem',
  },
  cancelButton: { // Style for main Cancel Reservation and modal Close
    backgroundColor: "rgb(220, 53, 69)", // Bootstrap danger color
    color: "#fff",
    padding: "0.6rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "600",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
  },
  cancelEditButton: { // Slightly different style for Cancel Edit
    backgroundColor: "#6c757d", // Bootstrap secondary color
    color: "#fff",
    padding: "0.6rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "600",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
  },
  checkInButton: {
    backgroundColor: "rgb(40, 167, 69)", // Bootstrap success color
    color: "rgb(255, 255, 255)",
    padding: "0.6rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "bold",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
  },
  checkOutButton: {
    backgroundColor: "rgb(255, 193, 7)", // Bootstrap warning color
    color: "rgb(33, 37, 41)", // Dark text for warning bg
    padding: "0.6rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "bold",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
  },
  actionButton: { // General purpose button (Invoice, Keys, Service)
    backgroundColor: "rgb(91, 60, 50)", // Original brown
    color: "rgb(222, 221, 222)",
    padding: "0.6rem 1rem",
    fontSize: "0.9rem",
    fontWeight: "bold",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
  },
  serviceButton: { // Submit Service Request
    backgroundColor: "#2c3e50",
    color: "#fff",
    padding: "0.75rem 1.5rem",
    fontSize: "1rem",
    fontWeight: "600",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    boxShadow: "0 4px 8px rgba(0,0,0,0.15)",
    transition: "all 0.3s ease",
    marginRight: '1rem', // Add margin between modal buttons
  },
  modelOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modelContent: {
    backgroundColor: "#fff",
    padding: "2rem",
    borderRadius: "10px",
    width: "90%",
    maxWidth: '450px', // Max width for modal
    textAlign: "center",
    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
  },
  checkedInLabel: {
    backgroundColor: "#4caf50",
    color: "white",
    fontWeight: "bold",
    padding: "0.4rem 0.8rem",
    borderRadius: "5px",
    fontSize: "0.9rem",
    display: 'inline-block', // Changed to inline-block
    margin: "0.5rem 0 1rem 0", // Adjusted margin
  },
   inputField: { // Style for modal inputs/selects
      padding: '0.5rem',
      borderRadius: '6px',
      border: '1px solid #ccc',
      width: '100%', // Make them full width within label
      marginBottom: '1rem', // Add space below
      boxSizing: 'border-box', // Include padding in width
   },
};