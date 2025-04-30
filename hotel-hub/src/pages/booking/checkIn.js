import { db, collection, getDoc, getDocs, query, where, doc, updateDoc } from "../../index.js";
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';


function CheckIn() {
    const [reservationId, setReservationCode] = useState("");
    const navigate = useNavigate();

    const handleCheckIn = async () => {
        const success = await reservationCheckIn(reservationId);

        if (success) {
            navigate(`/reservation-checkedIn/${reservationId}`);
        } else {
            alert("Check-in failed. Please try again.");
        }
    }

    return (
        <div className='p-8'>
            {/** Back Button*/}
            <div className='back-button-container'>
                <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
            </div>
            <h1>CheckIn!</h1>
            <div>
                <h2 style={{ fontSize: '1.2rem', marginTop: '2rem', color: '#333' }}>View Reservations</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>

                    <input
                        type="text"
                        placeholder="Enter reservation code"
                        value={reservationId}
                        onChange={(e) => setReservationCode(e.target.value)}
                        style={{ padding: '0.5rem', borderRadius: '5px', border: '1px solid #ccc' }}
                    />
                    <button
                        onClick={handleCheckIn}
                        style={{
                            backgroundColor: '#6f42c1',
                            color: '#fff',
                            padding: '0.5rem',
                            border: 'none',
                            borderRadius: '5px',
                            cursor: 'pointer'
                        }}
                    >
                        CheckIn
                    </button>
                </div>
            </div>
        </div>
    );
}
export async function reservationCheckIn(reservationId) {
    /* Grab reservation at reservation Id from firestore */
    let reservation;
    try {
        const reservationRef = doc(db, "availability", reservationId.trim());
        const reservationSnapshot = await getDoc(reservationRef);

        if (!reservationSnapshot.exists()) {
            alert('No reservation found for that code');
        }
        else {
            reservation = reservationSnapshot.data();
            console.log("Full reservation object:", reservation);
            console.log("Type of 'active':", typeof reservation.active);
            console.log("Value of 'active':", reservation.active);
            console.log("Reservation found", reservation);
        }
        /* Error: Cant check in if  the check in date is not current date and not after 3pm */
        const canCheckIn = canCheckInToday(reservation);
        console.log('Can check in, ', canCheckIn);
        if (!canCheckIn) {
            alert('Not your check in time');
            return;
        } else {
            console.log('Ready to checkin');
        }
        /* Grab all rooms available for the current date */
        let availableRooms = await getavailableRooms();
        console.log("Available Rooms", availableRooms);
        /* Group available rooms by floor and type */
        const groupedRooms = groupingRoomsByFloor(availableRooms);
        console.log("Grouped Rooms", groupedRooms);

        /* Now find a floor that can meet the reservations booked room. */
        const floorToAssign = findBestFitFloor(groupedRooms, reservation.bookedRooms);

        let assignedRooms = {};
        if (floorToAssign !== null) {
            console.log(`Assigning all rooms from floor ${floorToAssign}`);
            /* now assign rooms from that floor  */
            assignedRooms = assignFromSingleFloor(floorToAssign, groupedRooms, reservation.bookedRooms);
            console.log(assignedRooms);
        } else {
            console.log("No single floor can fulfill the full reservation. Switching to fallback assignment logic");
            /* back up logic now  */
            assignedRooms = assignFallBack(groupedRooms, reservation.bookedRooms);
            console.log(assignedRooms);
        }

        /* update reservation doc in firestore with new field, assigned rooms; and set checked in to true */
        await updateDoc(doc(db, "availability", reservationId), {
            assignedRooms: assignedRooms,
            checkedIn: true
        });

        /* update the room availability to false */
        await markAssignedRoomsUnavailable(assignedRooms);
        alert("Check in Successful");
        return true;








    } catch (error) {
        console.error('Error while getting reservation', error);
        return false;
    }

}
/* 
 * Updates the availability of all assigned rooms to `false` (unavailable).
 * This is called after a reservation is successfully checked in and rooms are assigned.
 */
async function markAssignedRoomsUnavailable(assignedRooms) {
    try {
        /* for every room type in assigned rooms */
        for (const [roomType, rooms] of Object.entries(assignedRooms)) {
            /* for every room number in the current type */
            for (const roomNumber of rooms) {
                /* referen */
                const roomDocRef = doc(db, "rooms", roomNumber.toString());

                /* update the availability of each room to false */
                await updateDoc(roomDocRef, {
                    available: false
                });

                console.log(`Marked rooms ${roomNumber} as unavailable.`);
            }
        }
    } catch (error) {
        console.error("Error updating room availability:", error);
    }

}
/* function tries to find a single floor that can satisfy all the required rooms */
function findBestFitFloor(groupedRooms, bookedRooms) {
    /* for each floor in the grouped rooms */
    for (const [floor, roomTypes] of Object.entries(groupedRooms)) {
        let floorCanFulfill = true;

        /* for each room type in the booked rooms request */
        for (const [type, quantity] of Object.entries(bookedRooms)) {
            const typeAvailableOnFloor = roomTypes[type] || [];

            /* if not enough rooms of thiss type on this floor */
            if (typeAvailableOnFloor.length < quantity) {
                floorCanFulfill = false;
                break
            };
        }
        /* if the floor can fulfill the fill request, return this floor */
        if (floorCanFulfill) {
            return parseInt(floor);
        }
    }
    return null;

}
/* rember this is the case if one floor can meet all the reservation requirements .  
i want a function that will return the requested objec,t given the floor to assign, groupedrroms and booked rooms */

function assignFromSingleFloor(floorNum, groupedRooms, bookedRooms) {
    const assignment = {};

    /* Get room types available on the floor */
    const floorRooms = groupedRooms[floorNum];

    if (!floorRooms) {
        console.warn(`Floor ${floorNum} not found in groupedRooms`);
        return assignment;
    }

    /* for each requested room type */
    for (const [type, quantity] of Object.entries(bookedRooms)) {
        const available = floorRooms[type];

        if (!available || available.length < quantity) {
            console.warn(` Not enough ${type} rooms on floor ${floorNum}`);
            assignment[type] = [];
        } else {
            /* Assign the first quantitu available rooms of that type */
            assignment[type] = available.slice(0, quantity);
        }
    }
    return assignment;
}

function assignFallBack(groupedRooms, bookedRooms) {
    const assignment = {}
    const usedRooms = new Set();

    /* for each requested room type */
    for (const [type, quantity] of Object.entries(bookedRooms)) {
        let roomsAssigned = [];

        /* sort floors prioritizing floors that have the most of that room tyype */
        const sortedFloors = Object.entries(groupedRooms).filter(([_, types]) => types[type] && types[type].length > 0).sort((a, b) => b[1][type].length - a[1][type].length);

        for (const [floor, floorRooms] of sortedFloors) {
            const available = floorRooms[type].filter(room => !usedRooms.has(room));

            /* assign as many possible rooms from this floor pf said room type */
            const needed = quantity - roomsAssigned.length;
            const toAssign = available.slice(0, needed);

            toAssign.forEach(room => usedRooms.add(room));
            roomsAssigned.push(...toAssign);

            /* if the quantity of this type has been fulfilled, break */
            if (roomsAssigned.length === quantity) break;
        }

        /* add to the assignment */
        assignment[type] = roomsAssigned;
    }
    return assignment;
}

export function groupingRoomsByFloor(availableRooms) {
    //const assignedRooms = {};
    const groupedRoomsPerFloor = {}; /* Object to store available rooms grouped bu floor and type  */



    /* for every room in rooms */
    for (const room of availableRooms) {
        /* room number as string so we can extract digits */
        const roomNumber = String(room.roomNumber);

        /* get floor number, its the first digit of the room number */
        const floor = parseInt(roomNumber[0]);
        /* Get type number */
        const typeNum = roomNumber[1];


        const typeName = room.roomType;

        /* SKip room if the type code was invalid, null */
        if (!typeName) continue;

        if (!groupedRoomsPerFloor[floor]) { /* Initalse floor in grouped object, if not already there */
            groupedRoomsPerFloor[floor] = {
                "single": [],
                "standard king": [],
                "double deluxe": [],
                "Suite": []
            };
        }
        /* add room number to rooms list for rooom type on room floor */
        groupedRoomsPerFloor[floor][typeName].push(Number(roomNumber));
    }
    return groupedRoomsPerFloor;
}


// function getTypeName(num) {
//     /* convert type number to room type string */
//     switch (num) {
//         case '1': return "single";
//         case '2': return "standard king";
//         case '3': return "double deluxe";
//         case '4': return "Suite";
//         default: return null;

//     }

// }
export async function getavailableRooms() {
    try {
        const roomsRef = collection(db, "rooms");
        const query1 = query(roomsRef, where("available", "==", true));
        const querySnapshot = await getDocs(query1);

        const availableRooms = [];
        querySnapshot.forEach((doc) => {
            availableRooms.push({ id: doc.id, ...doc.data() });
        });

        console.log("Available rooms: ", availableRooms);
        return availableRooms;

    } catch (error) {
        console.error('Error fetching available rooms:', error);
        return [];

    }

}
/* 
 * Returns a boolean indicating whether the reservation is eligible for check-in.
 * Check-in is only allowed:
 * - On the check-in date from 3:00 PM
 * - Until 3:00 AM the following calendar day (12-hour window)
 * - If the reservation is active
 * - If the guest has not already checked in
 */
export function canCheckInToday(reservation) {

    /* Ensure the reservation has a check-in timestamp*/
    if (!reservation?.checkIn?.seconds) { return false; }

    const checkInDate = new Date(reservation.checkIn.seconds * 1000);
    const now = new Date();
    console.log('Current date', now);
    console.log('Checkin date, ', checkInDate);
    /**
    * Define the start of the check-in window: 3:00 PM on the check-in date.
    * This is the earliest time the guest is allowed to check in.
    */
    const checkInStart = new Date(checkInDate);
    checkInStart.setHours(15, 0, 0, 0); // 3:00 PM on check-in date

    /**
    * Define the end of the check-in window: 3:00 AM on the next calendar day.
    * This allows for late-night check-ins up to 12 hours after the window starts.
    */
    const checkInEnd = new Date(checkInDate);
    checkInEnd.setDate(checkInEnd.getDate() + 1); // Move to the next day
    checkInEnd.setHours(3, 0, 0, 0); // 3:00 AM next day

    // Check if the current time falls within the defined check-in window
    const isWithinCheckInWindow = now >= checkInStart && now <= checkInEnd;
    console.log('Is current time within check-in window?', isWithinCheckInWindow);

    const isActive = reservation.active;
    console.log('Is the reservation active', isActive);

    const isCheckedIn = reservation.checkedIn === false;
    console.log('Has the reservation already been checked in', isCheckedIn);

    /*All conditions must be true for check-in to be allowed */
    return isWithinCheckInWindow && isActive && isCheckedIn;

}
/* function to checkout a reservation */
export async function reservationCheckOut(reservation) {
    if (reservation.active !== true) {
        alert("Cant check out an inactive reservation");
        console.log("Cant check out an inactive reservation");
        return;
    }
    if (reservation.checkedIn !== true) {
        alert("This reservation hasnt been checked In");
        return;

    }
    const isActive = reservation.active;
    console.log('Is the reservation active', isActive);

    const isCheckedIn = reservation.checkedIn === true;
    console.log('Has the reservation already been checked in', isCheckedIn);


    const confirmCheckout = window.confirm(
        `Are you sure you want to checkout reservation ${reservation.id} ?`
    );
    if (!confirmCheckout) {
        console.log("Checkout cancelled.");
        return; // Stop if user cancels
    }
    try {
        /* for every room type in assigned rooms */
        for (const [roomType, rooms] of Object.entries(reservation.assignedRooms)) {
            /* for every room number in the current type */
            for (const roomNumber of rooms) {
                /* referen */
                const roomDocRef = doc(db, "rooms", roomNumber.toString());

                /* update the availability of each room to false */
                await updateDoc(roomDocRef, {
                    available: true
                });

                console.log(`Marked rooms ${roomNumber} is now available.`);
            }
        }
        /* update reservation doc in firestore with and set active to false */
        await updateDoc(doc(db, "availability", reservation.id), {

            active: false
        });
        console.log("Checkout Successful");
        alert("Check out successful");

    } catch (error) {
        console.error("Error updating room availability:", error);
    }
}
export async function autoUpdateReservations() {
    try {
        // Query to get all reservations that are not checked in yet
        const reservationsRef = collection(db, "availability");

        // Step 1: Get all reservations with `checkedIn` status as `false`
        const q = query(reservationsRef, where("checkedIn", "==", false));
        const querySnapshot = await getDocs(q);

        querySnapshot.forEach(async (docSnap) => {
            const reservation = docSnap.data();
            console.log("reservation", reservation);
            const reservationId = docSnap.id;

            // Step 2: Check if the reservation's check-in time is more than 12 hours ago
            const checkInTime = reservation.checkIn?.seconds * 1000; // Convert to milliseconds
            const now = Date.now();

            if (checkInTime && now - checkInTime > 12 * 60 * 60 * 1000) {
                console.log(`Reservation ${reservationId} is past check-in time. Marking as inactive.`);

                // Set reservation as inactive
                await updateDoc(doc(db, "availability", reservationId), {
                    active: false
                });

                console.log(`Reservation ${reservationId} marked as inactive.`);
            }
        });

        // Step 3: Get all reservations that have been checked in
        const checkedInQuery = query(reservationsRef, where("checkedIn", "==", true));
        const checkedInSnapshot = await getDocs(checkedInQuery);

        for(const docSnap of checkedInSnapshot.docs) {
            const reservation = docSnap.data();
            const reservationId = docSnap.id;
            const checkoutTime = reservation.checkOut?.seconds * 1000; // Convert to milliseconds

            // Step 4: If the checkout time is more than 2 hours ago, mark the reservation as checked out
            const now = Date.now();

            if (checkoutTime && now - checkoutTime > 2 * 60 * 60 * 1000) {
                console.log(`Reservation ${reservationId} is past checkout time. Checking out.`);

                /* mark assigned rooms as now available */
                /* for every room type in assigned rooms */
                for (const [roomType, rooms] of Object.entries(reservation.assignedRooms)) {
                    /* for every room number in the current type */
                    for (const roomNumber of rooms) {
                        /* referen */
                        const roomDocRef = doc(db, "rooms", roomNumber.toString());

                        /* update the availability of each room to false */
                        await updateDoc(roomDocRef, {
                            available: true
                        });

                        console.log(`Marked rooms ${roomNumber} is now available.`);
                    }
                }
                /* update reservation doc in firestore with and set active to false */
                await updateDoc(doc(db, "availability", reservation.id), {

                    active: false
                });

                console.log(`Reservation ${reservationId} checked out successfully.`);
            }
        }

    } catch (error) {
        console.error("Error auto-updating reservations:", error);
    }
}

// export async function autoUpdateReservations() {
//     try {
//         // Query to get all reservations that have a check-in time that is more than 12 hours ago and are not checked in yet
//         const reservationsRef = collection(db, "availability");
//         const q = query(reservationsRef, where("checkIn", "<", new Date(Date.now() - 12 * 60 * 60 * 1000)), where("checkedIn", "==", false));
//         const querySnapshot = await getDocs(q);

//         // Loop through all the reservations that need to be updated
//         querySnapshot.forEach(async (docSnap) => {
//             const reservation = docSnap.data();
//             const reservationId = docSnap.id;
//             console.log(`Updating reservation ${reservationId} - Marking as inactive due to check-in time passed.`);

//             // Set reservation as inactive
//             await updateDoc(doc(db, "availability", reservationId), {
//                 active: false
//             });

//             console.log(`Reservation ${reservationId} marked as inactive.`);
//         });

//         // Query to check for reservations that have been checked in but are 2 hours past their checkout time
//         const checkoutQ = query(reservationsRef, where("checkedIn", "==", true));
//         const checkoutSnapshot = await getDocs(checkoutQ);

//         checkoutSnapshot.forEach(async (docSnap) => {
//             const reservation = docSnap.data();
//             const reservationId = docSnap.id;
//             const checkoutTime = reservation.checkOut?.seconds * 1000;
//             const now = Date.now();

//             // If checkout time is more than 2 hours ago, checkout the reservation
//             if (checkoutTime && now > checkoutTime + 2 * 60 * 60 * 1000) {
//                 console.log(`Reservation ${reservationId} is past checkout time. Checking out.`);

//                 /* mark assigned rooms as now available */
//                 /* for every room type in assigned rooms */
//                 for (const [roomType, rooms] of Object.entries(reservation.assignedRooms)) {
//                     /* for every room number in the current type */
//                     for (const roomNumber of rooms) {
//                         /* referen */
//                         const roomDocRef = doc(db, "rooms", roomNumber.toString());

//                         /* update the availability of each room to false */
//                         await updateDoc(roomDocRef, {
//                             available: true
//                         });

//                         console.log(`Marked rooms ${roomNumber} is now available.`);
//                     }
//                 }
//                 /* update reservation doc in firestore with and set active to false */
//                 await updateDoc(doc(db, "availability", reservation.id), {

//                     active: false
//                 });

//                 console.log(`Reservation ${reservationId} checked out successfully.`);
//             }
//         });

//     } catch (error) {
//         console.error("Error auto-updating reservations:", error);
//     }
// }

export default CheckIn;