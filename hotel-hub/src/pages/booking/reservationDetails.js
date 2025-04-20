import React, { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { db, doc, getDoc, updateDoc, collection, query, where, getDocs, Timestamp} from "../../index"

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
    <div className="p-4 max-w-xl mx-auto bg-white rounded shadow">
      <h1 className="text-2xl font-bold mb-4">Reservation Details</h1>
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

      <h2 className="text-lg font-semibold mt-4">Rooms:</h2>
      <ul className="pl-4 list-disc">
        {reservation.bookedRooms &&
          Object.entries(editedRoomCounts).map(([type, count]) => (
            <li key={type}>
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
                  className="border px-2 py-1 rounded w-16 ml-1"
                />
              ) : (
                count
              )}
            </li>
          ))}
      </ul>
      {availabilityError && <p className="text-red-500">{availabilityError}</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          onClick={() => navigate(-1)}
          className="bg-gray-200 text-black px-4 py-2 rounded hover:bg-gray-300"
        >
          Go Back
        </button>

        {!isEditing ? (
          <button
          onClick={() => {
            setIsEditing(true);
            checkAvailability(
              reservation.checkIn.toDate(),
              reservation.checkOut.toDate(),
              reservation.id // Pass the reservation ID for exclusion
            );
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Edit Reservation
        </button>
        ) : (
          <>
            <button
              onClick={handleUpdateReservation}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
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
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  )
}