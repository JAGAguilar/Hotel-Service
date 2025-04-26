import { db, collection, getDocs, doc, updateDoc,where,query,getDoc } from "../../index.js"; 
import React, {useState , useEffect} from 'react'


export async function getAllRooms() {
    try {
        const roomsRef = collection(db, "rooms");
        const querySnapshot = await getDocs(roomsRef);

        const allRooms = [];
        querySnapshot.forEach((doc) => {
            allRooms.push({ id: doc.id, ...doc.data() });
        });
        console.log("Fetched all rooms: ", allRooms);
        return allRooms;

    } catch (error) {
        console.error('Error fetching all rooms:', error);
        return [];
    }
}

export function updateAssignedRooms(assignedRooms, oldRoomNumber, newRoomNumber, roomTypeName) {
  const updatedAssignedRooms = { ...assignedRooms };

  if (updatedAssignedRooms[roomTypeName]) {
    updatedAssignedRooms[roomTypeName] = updatedAssignedRooms[roomTypeName].map(num =>
      num === oldRoomNumber ? newRoomNumber : num
    );
  }

  return updatedAssignedRooms;
}


export function groupingRoomsByFloor(rooms) {
    const groupedRoomsPerFloor = {};

    for (const room of rooms) {
        const roomNumber = String(room.roomNumber);

        // Basic check if roomNumber has at least a floor digit
        if (roomNumber.length < 1) {
            console.warn(`Skipping room with invalid number: ${room.roomNumber}`);
            continue;
        }

        const floor = parseInt(roomNumber[0]);
        const typeName = room.roomType;

        // Skip room if floor or type is invalid/missing
        if (isNaN(floor) || !typeName) {
             console.warn(`Skipping room ${room.roomNumber} due to missing floor or type.`);
            continue;
        }

        if (!groupedRoomsPerFloor[floor]) {
            // Initialize floor with all possible room types, even if empty
            groupedRoomsPerFloor[floor] = {
                "single": [],
                "standard king": [],
                "double deluxe": [],
                "Suite": []
            };
        }

        // Check if the typeName is one of the expected types before pushing
         if (groupedRoomsPerFloor[floor].hasOwnProperty(typeName)) {
             groupedRoomsPerFloor[floor][typeName].push(Number(roomNumber));
         } else {
              console.warn(`Room ${room.roomNumber} has unexpected room type: ${typeName}`);
         }
    }

    // Sort room numbers numerically within each type on each floor
    for (const floor in groupedRoomsPerFloor) {
        if (groupedRoomsPerFloor.hasOwnProperty(floor)) {
            for (const type in groupedRoomsPerFloor[floor]) {
                if (groupedRoomsPerFloor[floor].hasOwnProperty(type)) {
                    groupedRoomsPerFloor[floor][type].sort((a, b) => a - b);
                }
            }
        }
    }
    return groupedRoomsPerFloor;
}


export function findBestFitFloor(groupedRooms, bookedRoomsRequirement) {
    for (const floor in groupedRooms) {
        if (groupedRooms.hasOwnProperty(floor)) {
            const roomTypesOnFloor = groupedRooms[floor];
            let floorCanFulfill = true;

            // Check if this floor has enough rooms for all requested types
            for (const [type, quantity] of Object.entries(bookedRoomsRequirement)) {
                const availableOnFloor = roomTypesOnFloor[type] || [];
                // Check if the floor has at least the required quantity of this room type (from *all* rooms)
                if (availableOnFloor.length < quantity) {
                    floorCanFulfill = false;
                    break;
                }
            }

            // If this floor can fulfill all requirements, return its number
            if (floorCanFulfill) {
                return parseInt(floor);
            }
        }
    }
    // No single floor found that can fulfill the request
    return null;
}


export function assignFromSingleFloor(floorNum, groupedRooms, bookedRoomsRequirement) {
    const assignment = {};
    const floorRooms = groupedRooms[floorNum];

    if (!floorRooms) {
        console.warn(`Attempted to assign from non-existent floor ${floorNum}`);
        return assignment;
    }

    // For each requested room type, assign rooms from the specified floor
    for (const [type, quantity] of Object.entries(bookedRoomsRequirement)) {
        const available = floorRooms[type];

        if (!available || available.length < quantity) {
            // This case should ideally not happen if findBestFitFloor was used correctly,
            // but include a safeguard.
            console.warn(`Not enough ${type} rooms on floor ${floorNum} during single-floor assignment.`);
            assignment[type] = []; // Assign empty array or handle error
        } else {
            // Assign the first 'quantity' available rooms of that type from this floor (sorted)
            assignment[type] = available.slice(0, quantity);
        }
    }
    return assignment;
}


export function assignFallBack(groupedRooms, bookedRoomsRequirement) {
    const assignment = {};
    const usedRooms = new Set(); // Track rooms used in this specific assignment run

    // Iterate through each required room type
    for (const [type, quantity] of Object.entries(bookedRoomsRequirement)) {
        let roomsAssigned = [];
        let needed = quantity;

        if (needed <= 0) continue; // Skip if no rooms of this type are needed

        // Get floors that have rooms of this type available (not yet used in *this* assignment run)
        const candidateFloors = Object.entries(groupedRooms)
            .filter(([_, types]) => types[type] && types[type].some(room => !usedRooms.has(room))); // Only consider floors with available, unused rooms of the current type

        // Sort these floors, prioritizing those with the most available, unused rooms of the current type
        const sortedFloors = candidateFloors.sort((a, b) => {
            const availableA = (a[1][type] || []).filter(room => !usedRooms.has(room)).length;
            const availableB = (b[1][type] || []).filter(room => !usedRooms.has(room)).length;
            return availableB - availableA; // Sort descending by count of available, unused rooms
        });

        // Iterate through sorted floors and assign rooms until the quantity is met
        for (const [floor, floorRooms] of sortedFloors) {
            const availableOnFloor = (floorRooms[type] || []).filter(room => !usedRooms.has(room));

            // Determine how many rooms to assign from this floor (up to 'needed' or floor's availability)
            const toAssign = availableOnFloor.slice(0, needed);

            // Add assigned rooms to the used set and the assignment list
            toAssign.forEach(room => usedRooms.add(room));
            roomsAssigned.push(...toAssign);
            needed -= toAssign.length; // Decrease the remaining quantity needed

            if (needed <= 0) break; // Stop if the quantity for this type is fulfilled
        }

        assignment[type] = roomsAssigned; // Store the assigned rooms for this type
    }
     console.log("Fallback assignment result:", assignment);
    return assignment;
}


export function findAndAssignRoomsForReassignment(allRooms, bookedRoomsRequirement) {
    const groupedRooms = groupingRoomsByFloor(allRooms);
    let assignedRooms = {};

    // 1. Try single floor assignment first (prioritizes physical closeness)
    const floorToAssign = findBestFitFloor(groupedRooms, bookedRoomsRequirement);

    if (floorToAssign !== null) {
        console.log(`Attempting single floor assignment from floor ${floorToAssign}`);
        assignedRooms = assignFromSingleFloor(floorToAssign, groupedRooms, bookedRoomsRequirement);
    } else {
        console.log("No single floor can fulfill the full requirement. Proceeding to fallback assignment.");
        // 2. If single floor failed, use the fallback logic
        assignedRooms = assignFallBack(groupedRooms, bookedRoomsRequirement);
    }

    // Verify if all requested rooms were assigned
    let assignmentSuccessful = true;
    const assignedRoomNumbersFlat = [];
    const assignedCount = {};

    // Calculate how many of each type were actually assigned
     for (const type in assignedRooms) {
         if (assignedRooms.hasOwnProperty(type)) {
             assignedCount[type] = assignedRooms[type].length;
             assignedRoomNumbersFlat.push(...assignedRooms[type]);
         }
     }

    // Check if the assigned count matches the required quantity for each type
    for (const [type, quantity] of Object.entries(bookedRoomsRequirement)) {
         if ((assignedCount[type] || 0) < quantity) {
            assignmentSuccessful = false;
            console.warn(`Assignment failed for type "${type}": Needed ${quantity}, assigned ${assignedCount[type] || 0}`);
             // Even if not successful for all types, we still return the rooms that were assigned
         }
    }

    // Final check for duplicates in the assigned list (shouldn't happen with proper usedRooms tracking)
    const uniqueAssigned = new Set(assignedRoomNumbersFlat);
    if (uniqueAssigned.size !== assignedRoomNumbersFlat.length) {
        console.error("Duplicate room numbers found in assignment!", assignedRoomNumbersFlat);
        // If duplicates, the assignment is invalid
        assignmentSuccessful = false;
        assignedRooms = {}; // Clear assignment if invalid
        assignedRoomNumbersFlat.length = 0; // Clear flat list
    }


    console.log("Assignment process complete. Success:", assignmentSuccessful, "Assigned:", assignedRoomNumbersFlat);

    return { success: assignmentSuccessful, assignedRooms, assignedRoomNumbersFlat };
}



export async function updateRoomsAvailabilityStatus(roomNumbers, availableStatus) {
     if (!Array.isArray(roomNumbers) || roomNumbers.length === 0) {
         console.log(`No rooms to update availability status to ${availableStatus}.`);
         return;
     }
    try {
        const updates = roomNumbers.map(roomNumber => {
            const roomDocRef = doc(db, "rooms", roomNumber.toString());
            return updateDoc(roomDocRef, { available: availableStatus });
        });
        await Promise.all(updates);
        console.log(`Updated availability to ${availableStatus} for rooms: ${roomNumbers.join(', ')}`);
    } catch (error) {
        console.error(`Error updating availability status to ${availableStatus} for rooms ${roomNumbers.join(', ')}:`, error);
        // Depending on desired error handling, you might re-throw or return a status
        throw error;
    }
}


export async function updateRoomAvailabilityForReassignment(oldRoomNumbers, newRoomNumbers) {
    const roomsToMakeAvailable = oldRoomNumbers.filter(room => !newRoomNumbers.includes(room));
    const roomsToMakeUnavailable = newRoomNumbers.filter(room => !oldRoomNumbers.includes(room));

    console.log("Rooms to make available:", roomsToMakeAvailable);
    console.log("Rooms to make unavailable:", roomsToMakeUnavailable);

    try {
        // Mark old rooms (that are not in the new list) as available
        await updateRoomsAvailabilityStatus(roomsToMakeAvailable, true);

        // Mark new rooms (that were not in the old list) as unavailable
        await updateRoomsAvailabilityStatus(roomsToMakeUnavailable, false);

    } catch (error) {
        console.error("Error managing room availability updates:", error);
        throw error; // Re-throw for caller to handle
    }
}

export async function getAlternativeRooms(currentRoomNumber, checkIn, checkOut, currentRoomType) {
    const currentFloor = String(currentRoomNumber)[0]
    const allRoomsRef = collection(db, 'rooms')
  
    const snapshot = await getDocs(allRoomsRef)
  
    const sameFloorRooms = []
    snapshot.forEach(doc => {
      const roomData = doc.data()
      const roomNum = roomData.roomNumber
      const floorOfRoom = String(roomNum)[0]
  
      // Same floor and same room type, and not the same room
      if (
        floorOfRoom === currentFloor &&
        roomNum !== currentRoomNumber &&
        roomData.roomType === currentRoomType
      ) {
        sameFloorRooms.push({ id: doc.id, ...roomData })
      }
    })
  
    // Filter sameFloorRooms based on availability
    const availabilityRef = collection(db, 'availability')
    const availableRooms = []
  
    for (const room of sameFloorRooms) {
      const conflictQuery = query(
        availabilityRef,
        where('roomNumbers', 'array-contains', room.roomNumber),
        where('checkOut', '>', checkIn),
        where('checkIn', '<', checkOut)
      )
  
      const conflictSnap = await getDocs(conflictQuery)
  
      if (conflictSnap.empty) {
        availableRooms.push(room)
      }
    }
  
    return availableRooms
  }
  
  export function getAvailableRoomsForTimeWindow({
    allRooms,
    currentReservations,
    checkIn,
    checkOut,
    excludeRooms = []
  }) {
    const isOverlapping = (resCheckIn, resCheckOut) =>
      checkIn < resCheckOut && checkOut > resCheckIn
  
    const reservedRoomNumbers = new Set()
  
    for (const res of currentReservations) {
      if (isOverlapping(res.checkIn.toDate(), res.checkOut.toDate())) {
        res.roomNumbers.forEach(num => reservedRoomNumbers.add(num))
      }
    }
  
    return allRooms.filter(
      room =>
        !reservedRoomNumbers.has(room.number) &&
        !excludeRooms.includes(room.number)
    )
  }
  export function replaceRoomInAssignedRooms(assignedRooms, oldRoom, newRoom) {
    // Create a new object to hold the updated rooms
    const updatedAssignedRooms = {};
  
    // Iterate through each room type
    for (const [roomType, roomList] of Object.entries(assignedRooms)) {
      // Map over the list of room numbers, replacing oldRoom with newRoom
      updatedAssignedRooms[roomType] = roomList.map(roomNum =>
        String(roomNum) === String(oldRoom) ? String(newRoom) : roomNum
      );
    }
  
    // Return the updated structure of assigned rooms
    return updatedAssignedRooms;
  }
  
  
  export function replaceRoomInReservation(reservation, oldRoom, newRoom) {
    const updatedAssignedRooms = {};
  
    for (const [roomType, roomList] of Object.entries(reservation.assignedRooms)) {
      updatedAssignedRooms[roomType] = roomList.map(roomNum =>
        String(roomNum) === String(oldRoom) ? String(newRoom) : String(roomNum)
      );
    }
  
    return {
      ...reservation,
      assignedRooms: updatedAssignedRooms,
      roomNumbersFlat: Object.values(updatedAssignedRooms).flat()
    };
  }
  

  export function calculateRoomTypeDifference(oldRoom, newRoom, roomDetails) {
    const typeOrder = getDoc(db,)
    const getRank = type => typeOrder.indexOf(type)
  
    const oldRank = getRank(roomDetails[oldRoom].roomType)
    const newRank = getRank(roomDetails[newRoom].roomType)
  
    return newRank - oldRank // positive = upgrade, negative = downgrade
  }
  



export const RoomReassignSidebar = ({
  reservation,
  allRooms,
  onClose,
  onRoomReplace,
}) => {
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);

  // Get available rooms for the current time window
  useEffect(() => {
    const available = getAvailableRoomsForTimeWindow({
      allRooms,
      currentReservations: [reservation],
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
    });
    console.log(allRooms)
    setAvailableRooms(available);
  }, [allRooms, reservation]);

  const handleRoomSelect = (room) => {
    setSelectedRoom(room);
  };

  const handleReplaceRoom = () => {
    if (selectedRoom) {
      onRoomReplace(selectedRoom);
      setSelectedRoom(null);  // Clear selection after replacement
    }
  };

  return (
    <div className="sidebar-container">
      <div className="sidebar-header">
        <h4>Available Rooms</h4>
        <button onClick={onClose} className="close-btn">X</button>
      </div>
      <div className="available-rooms">
        {availableRooms.length === 0 ? (
          <p>No rooms available</p>
        ) : (
          availableRooms.map(room => (
            <div
              key={room.number}
              className={`room-option ${room.number === selectedRoom?.number ? 'selected' : ''}`}
              onClick={() => handleRoomSelect(room)}
            >
              <p>Room {room.number} - {room.roomType}</p>
              <p>{room.available ? 'Available' : 'Occupied'}</p>
            </div>
          ))
        )}
      </div>
      <button 
        className="replace-room-btn" 
        onClick={handleReplaceRoom}
        disabled={!selectedRoom}
      >
        Replace Room
      </button>
    </div>
  );
};

export function extractRoomNumbers(reservation) {
  const assignedRooms = reservation.assignedRooms
  if (!assignedRooms) return []

  const allRooms = []
  for (const type in assignedRooms) {
    allRooms.push(...assignedRooms[type])
  }
  return allRooms
}
