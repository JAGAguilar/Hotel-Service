import React, { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { db, doc, getDoc, updateDoc, collection, query, where, getDocs, Timestamp } from "../../index"
import { reservationCheckIn, reservationCheckOut } from '../booking/checkIn'
import { submitServiceRequest } from '../login/user_service_request.js';

export default function ReservationDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [reservation, setReservation] = useState(null)
  const [editedRoomCounts, setEditedRoomCounts] = useState({})
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [availabilityError, setAvailabilityError] = useState(null)
  const [availableRoomsByType, setAvailableRoomsByType] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [invoice, setInvoice] = useState(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [showModel, setShowModel] = useState(false);
  const [requestType, setRequestType] = useState('');

  useEffect(() => {
    const fetchReservation = async () => {
      setLoading(true)
      try {
        const reservationRef = doc(db, "availability", id)
        const reservationSnap = await getDoc(reservationRef)

        if (reservationSnap.exists()) {
          const data = reservationSnap.data()
          setReservation({ id: reservationSnap.id, ...data })
          setEditedRoomCounts({ ...data.bookedRooms })
        } else {
          console.log("No such reservation!")
        }
      } catch (error) {
        console.error("Error fetching reservation:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchReservation()
  }, [id])

  const checkAvailability = async (checkIn, checkOut, existingReservationId = null) => {
    setAvailabilityError(null);
    setIsLoading(true); // Indicate availability check is in progress
    console.log("Checking availability for:", new Date(checkIn), "to", new Date(checkOut), "excluding ID:", existingReservationId);

    try {
      const roomTypesSnapshot = await getDocs(collection(db, "roomTypes"));
      const allRoomTypesData = roomTypesSnapshot.docs.map(doc => ({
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
      console.log("Number of overlapping reservations:", conflictSnapshot.docs.length);

      const bookedCounts = {};
      conflictSnapshot.docs.forEach(docSnap => {
        const bookingData = docSnap.data();
        console.log("Overlapping Reservation ID:", docSnap.id, "Data:", bookingData);
        if (bookingData.bookedRooms && typeof bookingData.bookedRooms === 'object' && docSnap.id !== existingReservationId) {
          Object.entries(bookingData.bookedRooms).forEach(([type, quantity]) => {
            const trimmedType = type.trim();
            bookedCounts[trimmedType] = (bookedCounts[trimmedType] || 0) + Number(quantity);
            console.log(`  Booked ${quantity} of ${trimmedType}, current bookedCounts[${trimmedType}]:`, bookedCounts[trimmedType]);
          });
        } else if (docSnap.id === existingReservationId) {
          console.log("  Skipping current reservation for booked counts.");
        } else {
          console.log("  Skipping reservation due to missing/invalid bookedRooms.");
        }
      });
      console.log("Total booked counts for this period (excluding current):", bookedCounts);

      const currentAvailable = {};
      allRoomTypesData.forEach(room => {
        const booked = bookedCounts[room.type] || 0;
        currentAvailable[room.type] = Math.max(0, room.totalCount - booked);
        console.log(`  Total ${room.type}: ${room.totalCount}, Booked: ${booked}, Available: ${currentAvailable[room.type]}`);
      });
      console.log("Calculated Availability for Edit:", new Date(checkIn), "to", new Date(checkOut), currentAvailable);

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

  const isCurrentOrFuture = (checkInTimestamp) => {
    const now = new Date();
    const checkInDate = checkInTimestamp.toDate();
    const diffHours = (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    return diffHours >= -12;
  };
  // Handle service request submission
  const handleServiceRequest = async (type) => {
    if (!selectedRoom || !serviceDescription) {
      alert("Please select a room and enter a description.");
      return;
    }

    const requestData = {
      description: serviceDescription,
      housekeeping: type === 'housekeeping',
      maintenance: type === 'maintenance',
      roomService: type === 'room service',
      reservations: selectedRoom,
      email: reservation.email,
      timestamp: new Date()
    };

    try {
      const docId = await submitServiceRequest(requestData);
      alert(`Service request submitted! ID: ${docId}`);
      setServiceDescription('');
      setSelectedRoom(null);
    } catch (error) {
      console.error("Failed to submit service request:", error);
      alert("Failed to submit service request.");
    }
  };
  // Function to handle click for housekeeping button
  const handleHousekeepingClick = (reservation) => {
    setReservation(reservation);
    openModel("housekeeping");
  };

  // Function to handle click for Maintenance button
  const handleMaintenanceClick = (reservation) => {
    setReservation(reservation);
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
      navigate(`/reservation-checkedIn/${reservationId}`);
    } else {
      alert("Check-in failed. Please try again.");
    }
  }

  const handleCheckOut = async (reservation) => {
    console.log("Check Out button pressed for this reservation", reservation.id);
    const success = await reservationCheckOut(reservation);
  }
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

      if (!reservationData || !reservationData.checkIn || !reservationData.checkOut) {
        console.error("Error: checkIn or checkOut data is missing or invalid in the reservation.");
        setAvailabilityError("Invalid reservation dates.");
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
      conflictSnapshot.docs.forEach(docSnap => {
        if (docSnap.id !== reservation.id && docSnap.data().bookedRooms) {
          Object.entries(docSnap.data().bookedRooms).forEach(([type, quantity]) => {
            const trimmedType = type.trim();
            currentBookedCounts[trimmedType] = (currentBookedCounts[trimmedType] || 0) + Number(quantity);
          });
        }
      });

      // Verify if the edited room counts are within the available limits
      for (const [roomType, requestedQuantity] of Object.entries(editedRoomCounts)) {
        const totalInventory = roomTypeInventories[roomType.trim()] || 0;
        const currentlyBooked = currentBookedCounts[roomType.trim()] || 0;
        const available = totalInventory - currentlyBooked;

        if (Number(requestedQuantity) > available) {
          setAvailabilityError(`Not enough rooms of type "${roomType}" available for the selected dates. Available: ${available}`);
          return;
        }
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
    } catch (error) {
      console.error("Failed to update reservation:", error);
      alert("Could not update reservation.");
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading reservation...</div>
  }

  if (!reservation) {
    return (
      <div className="p-4">
        <p>No reservation found.</p>
        <button onClick={() => navigate(-1)} className="mt-4 underline">
          Go Back
        </button>
      </div>
    )
  }

  return (
    <div style={styles.pageWrapper}>
      <div style={styles.card}>
        <div style={styles.backButtonContainer}>
          <button style={styles.backButton} onClick={() => navigate(-1)}>  ⬅Back </button>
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
          <strong>Check-In:</strong> {new Date(reservation.checkIn.toDate()).toLocaleDateString()}
        </p>
        <p>
          <strong>Check-Out:</strong> {new Date(reservation.checkOut.toDate()).toLocaleDateString()}
        </p>

        <h2 style={styles.subheading}>Rooms:</h2>
        <ul style={styles.roomList}>
          {reservation.bookedRooms &&
            Object.entries(editedRoomCounts).map(([type, count]) => (
              <li key={type} style={styles.roomItem}>
                {type}:{" "}
                {isEditing ? (
                  <input
                    type="number"
                    min="0"
                    value={count}
                    onChange={(e) =>
                      setEditedRoomCounts((prev) => ({
                        ...prev,
                        [type]: parseInt(e.target.value) || 0,
                      }))
                    }
                    style={styles.input}
                  />
                ) : (
                  count
                )}
              </li>
            ))}
        </ul>
        {availabilityError && <p style={styles.errorText}>{availabilityError}</p>}

        <div style={styles.buttonGroup}>
          {/* <button
            onClick={() => navigate(-1)}
            style={styles.backButton}
          >
            Go Back
          </button> */}

          {!isEditing ? (
            <>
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
              >
                Edit Reservation
              </button>


              {/* Check-In button */}
              {(isCurrentOrFuture(reservation.checkIn) && !reservation.checkedIn) && (
                <button
                  onClick={() => handleCheckIn(reservation)}
                  style={styles.checkInButton}
                >
                  Check In
                </button>
              )}
              {/* Check-Out button */}
              {(isCurrent(reservation.checkIn) && reservation.checkedIn) && (
                <button
                  onClick={() => handleCheckOut(reservation)}
                  style={styles.checkOutButton}
                >
                  Check Out
                </button>
              )}
              {/* View Invoice button (always available) */}
              <button
                onClick={() => handleInvoiceClick(reservation)}
                style={styles.actionButton}
              >
                View Invoice
              </button>

              {/* Room Keys button (only if checked in) */}
              {reservation.checkedIn && (
                <><button
                  onClick={() => handleKeyClick(reservation)}
                  style={styles.actionButton}
                >
                  Room Keys
                </button><button onClick={() => handleHousekeepingClick(reservation)} style={styles.actionButton}>Housekeeping</button>
                <button onClick={() => handleMaintenanceClick(reservation)} style={styles.actionButton}>Maintenance</button>
                </>
               
              )}
            </>
          ) : (
            <>
              <button
                onClick={handleUpdateReservation}
                style={styles.saveButton}
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </button>
              <button
                onClick={() => {
                  setEditedRoomCounts({ ...reservation.bookedRooms })
                  setIsEditing(false)
                  setAvailableRoomsByType({})
                  setAvailabilityError(null)
                }}
                style={styles.cancelButton}
              >
                Cancel
              </button>
            </>
          )}

        </div>
      </div>
      {invoiceModalOpen && (
        <div style={styles.modelOverlay}>
          <div style={styles.modelContent}>
            <h2>Invoice Details</h2>

            {invoice ? (
              <>

                <p><strong>Reservation ID:</strong> {invoice.ReservationID}</p>
                <p><strong>Date:</strong> {invoice.date.toDate().toLocaleDateString()}</p>
                <p><strong>Email:</strong> {invoice.email}</p>
                <p><strong>Subtotal:</strong> ${invoice.subTotal}</p>
                <p><strong>Discount:</strong> ${invoice.discountTotal}</p>
                <p><strong>Tax:</strong> ${invoice.tax}</p>
                <p><strong>Total:</strong> ${invoice.total}</p>

              </>
            ) : (
              <p>No invoice found for this reservation.</p>
            )}

            <button
              onClick={() => setInvoiceModalOpen(false)}
              style={styles.cancelButton}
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
            <h3>Request {requestType.charAt(0).toUpperCase() + requestType.slice(1)}</h3>
            <label>
              Room Number:
              <select
                value={selectedRoom || ''}
                onChange={(e) => setSelectedRoom(e.target.value)}
                style={styles.inputField}
              >
                <option value="">Select a Room</option>
                {reservation?.assignedRooms &&
                  Object.entries(reservation.assignedRooms).flatMap(([roomType, roomNumbers]) =>
                    roomNumbers.map((roomNumber) => (
                      <option key={roomNumber} value={roomNumber}>
                        {roomNumber}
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
                style={{ ...styles.inputField, width: '80%' }}
              />
            </label>
            <br />
            <button
              onClick={() => handleServiceRequest(requestType)}
              style={styles.serviceButton}
            >
              Submit Request
            </button>
            <button
              onClick={() => setShowModel(false)}
              style={styles.cancelButton}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div >
  )
}
const styles = {
  pageWrapper: {
    backgroundColor: '#f7f0e8',
    minHeight: '100vh',
    padding: '2rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'start',
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  card: {
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '16px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
    border: '1px solid #e0cfc0',
    maxWidth: '600px',
    width: '100%',
  },
  heading: {
    fontSize: '2rem',
    color: '#4a3b2f',
    marginBottom: '1.5rem',
    borderBottom: '2px solid #d4b49b',
    paddingBottom: '0.5rem',
  },
  subheading: {
    fontSize: '1.3rem',
    color: '#3a2e24',
    marginTop: '2rem',
    marginBottom: '1rem',
    borderBottom: '1px solid #ccb09a',
    paddingBottom: '0.3rem',
  },
  roomList: {
    listStyleType: 'disc',
    paddingLeft: '1.5rem',
    marginBottom: '1.5rem',
  },
  roomItem: {
    marginBottom: '1rem',
  },
  input: {
    padding: '0.3rem 0.6rem',
    borderRadius: '6px',
    border: '1px solid #ccc',
    width: '60px',
    marginLeft: '0.5rem',
  },
  errorText: {
    color: '#c53030',
    fontWeight: 'bold',
    marginTop: '1rem',
  },
  buttonGroup: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
    marginTop: '2rem',
    justifyContent: 'center',
  },
  backButton: {
    backgroundColor: '#6d4c41',
    color: '#fff',
    padding: '0.5rem 0.5rem',
    borderRadius: '5px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
    fontWeight: 500,
  },
  backButtonContainer: {
    position: 'absolute',
    top: '25px',
    right: '25px',
    zIndex: 1000,

  },
  // .back - button {
  //   padding: 10px 20px;
  //   background - color:rgb(91, 60, 50);
  //   color: #fff;
  //   font - size: 14px;
  //   font - weight: 500;
  //   border: none;
  //   border - radius: 6px;
  //   cursor: pointer;
  //   transition: background - color 0.2s ease, color 0.2s ease, box - shadow 0.2s ease;
  //   box - shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
  // }



  editButton: {
    backgroundColor: '#4a90e2',
    color: '#fff',
    padding: '0.5rem 0.5rem',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
  },
  saveButton: {
    backgroundColor: '#28a745',
    color: '#fff',
    padding: '0.6rem 1.2rem',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
  },
  cancelButton: {
    backgroundColor: 'rgb(163, 33, 33)',
    color: '#fff',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  checkInButton: {
    backgroundColor: 'rgb(69, 166, 37)',
    color: 'rgb(255, 255, 255)',
    padding: '0.5rem 0.5rem',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    border:'none',
    borderRadius: '8px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  checkOutButton: {
    backgroundColor: 'rgb(163, 33, 33)',
    color: 'rgb(255, 255, 255)',
    padding: '0.5rem 0.5rem',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    border:'none',
    borderRadius: '8px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  invoiceButton: {
    backgroundColor: 'rgb(91, 60, 50)',
    color: 'white',
    padding: '0.5rem 0.5rem',
    borderRadius: '5px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
    transition: 'background 0.2s ease',
    fontWeight: '500',
  },
  roomKeysButton: {
    backgroundColor: 'rgb(172, 86, 57)',
    color: 'white',
    padding: '0.5rem 0.5rem',
    borderRadius: '5px',
    fontSize: '0.75rem',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
  },
  actionButton: {
    backgroundColor: 'rgb(91, 60, 50)',
    color: 'rgb(222, 221, 222)',
    padding: '0.5rem 0.5rem',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  serviceButton: {
    backgroundColor: '#2c3e50',
    color: '#fff',
    padding: '0.75rem 1.5rem',
    fontSize: '1rem',
    fontWeight: '600',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
  },
  modelOverlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modelContent: {
    backgroundColor: '#fff',
    padding: '2rem',
    borderRadius: '10px',
    width: '400px',
    textAlign: 'center',
  },
  checkedInLabel: {
    backgroundColor: '#4caf50',
    color: 'white',
    fontWeight: 'bold',
    padding: '0.4rem 0.6rem',
    borderRadius: '3px',
    fontSize: '0.9rem',
    alignSelf: 'center',
    margin: '0.5rem 0',
    display: 'block',
  },
};
