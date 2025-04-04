import { db, collection, addDoc,getDoc, getDocs, query, where,Timestamp,useNavigate,doc} from "../../index.js";//index.js is our config file
import React, { useState } from 'react';
//TODO: I need to implement a login pathway, a register pathway, a rewards option
// I also need to add more methods to make "active" reservations not active
function Booking() {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    roomType: 'Standard',
    checkIn: '',
    checkOut: ''
  })
  
  const [selectedRooms, setSelectedRooms] = useState([])

  
  const [email,setEmail] = useState("")
  const [reservationId, setReservationCode] = useState("")
  const navigate = useNavigate()

  //Sets form back to before once changed
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }

  //Long Submit that does a lot of searching, I plan to break this up into functions to call
  const handleAddRoom = async (e) => {

    e.preventDefault();

    //Setting checking and Checkout times from the request to 3pm and 1 pm
    const curCheckIn = new Date(formData.checkIn)
    curCheckIn.setHours(15,0,0,0)//hardcoding the checkin hour at 3 pm

    const curCheckOut = new Date(formData.checkOut)
    curCheckOut.setHours(13,0,0,0)//hardcoding the checkout hour at 1 pm

    //Check if the roomtype filtered has an available room and at the times chosen
    try {
      //Find filtered roomType rooms
      const roomsQuery = query(collection(db,"rooms"),where("roomType","==",formData.roomType))
      const roomsSnapshot = await getDocs(roomsQuery)
      
      //if there are no such rooms pick another roomType
      if (roomsSnapshot.empty){
        alert("No rooms available for the selected type.")
        return
      }

      //Snapshot of the rooms found
      const rooms = roomsSnapshot.docs.map(doc => ({
        id: doc.id, 
        ...doc.data()
      }))

      let selectedRoom = null
      //for each room found check if they exist in the availability collection
      for (const room of rooms){
        //alert("Testing Room: "+ room.id) //This is for testing purposes only
        const availabilityQuery = query(
          collection(db, "availability"),//changes to this require updates to firebase, follow error link
          where("roomNumbers", "array-contains", parseInt(room.id)),//if room has same roomNumber (pasreInt might be redundant but it's a safety net for me)
          where("checkIn","<=",Timestamp.fromDate(curCheckOut)),//is the checkIn time before the requested checkout
          where("checkOut",">=",Timestamp.fromDate(curCheckIn))//is the checkOut time after the requested checkIn 
        )
        const conflictSnapshot = await getDocs(availabilityQuery) //If yes then it's stored here
        
        //now to find Active Reservations in these conflicts
        const hasActiveReservation = conflictSnapshot.docs.some(doc => doc.data().active !== false)
        
        if (!hasActiveReservation){//if the reservation is not active, save the room
          selectedRoom = room.id
          break;
        }
      }
      if(!selectedRoom){
        alert("No available rooms for the selected type in this for the chosen time.")
        return
      }
      //Updated to save number rather than room string
      setSelectedRooms(prevRooms => [...prevRooms, Number(selectedRoom)])
      alert(`Room ${selectedRoom} added to your selection.`)
    } catch (error) {
      console.error("Error finding rooms available: ", error)
    }
  }

  const handleFinalBooking = async (e) =>{
    if (selectedRooms.length === 0) {
      alert("No rooms selected.");
      return;
    }

    const curCheckIn = new Date(formData.checkIn);
    curCheckIn.setHours(15, 0, 0, 0);
    const curCheckOut = new Date(formData.checkOut);
    curCheckOut.setHours(13, 0, 0, 0);

    try {
      const docRef = await addDoc(collection(db, "availability"), {
        name: formData.name,
        email: formData.email,
        active: true,
        checkIn: curCheckIn,
        checkOut: curCheckOut,
        roomNumbers: selectedRooms
      });

      alert("Your booking has been submitted!");
      sendConfirmationEmail(formData.email, docRef.id, selectedRooms);
      setSelectedRooms([]); // Clear selection after booking

    } catch (error) {
      console.error("Error booking rooms: ", error);
    }
  }
  //This does nothing yet, it fails to get emails and send them
  //Reworking completely
  //TODO
  const sendConfirmationEmail = async (email, reservationId, rooms) => {

  }



  const fetchReservation = async(e) =>{
    try{
      //Find if user exists in database
      const usersRef = collection(db, "users")
      const q = query(usersRef, where("email", "==", email.toLowerCase()))
      const querySnapshot = await getDocs(q)

      //Force them to login if they exist
      if(!querySnapshot.empty){
        alert("Email is linked to an account. Please sign in to view your reservations.")
        return;
      }

      //if the user is not registered then allow them to view
      //Also need to add this to firebase rules
      const reservationRef = doc(db, "availability", reservationId)
      const reservationSnapshot = await getDoc(reservationRef)
      const reservationData = reservationSnapshot.data()

      //if the email is wrong, if the reservation doesn't exist or if the reservation is no longer active, it fails
      if(reservationSnapshot.exists() && reservationData.email.trim() === email.trim() && reservationData.active === true){
        navigate(`/NoLoginReservation/${reservationId}`, {state: { reservation: reservationSnapshot.data()}})
      }else{
        console.log(reservationSnapshot.exists())
        console.log(reservationSnapshot.data())
        alert("No reservation found with the provided details.")
      }
    }catch(e){
      console.log(`Error looking up reservation: ${e}`)
    }
  }
  

  return (// This is the form (front end) I plan to make changes here
    // Changes will be made to the fields being inputed and I plan to add links to registration and login on this page
    <div style={{ padding: '1rem' }}>
      <h1>Booking Page</h1>
      <form>
        <div>
          <label>Email:</label>
          <input 
            type="email"//changed from string to Email to save in database
            name="email"//This will also allow us to link users to their non login reservations later
            value={formData.email}
            onChange={handleChange}
            required 
          />
        </div>
        <div>
          <label>Name:</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Room Type:</label>
          <select 
            name="roomType" 
            value={formData.roomType} //changed the value names to the values stored in the data base
            onChange={handleChange}
          >
            <option value="standard king">Standard</option>
            <option value="double deluxe">Deluxe</option>
            <option value="Suite">Suite</option>
            <option value="single">Single</option>
          </select>
        </div>
        <div>
          <label>Check-In:</label>
          <input 
            type="date" 
            name="checkIn"
            value={formData.checkIn}
            onChange={handleChange}
            required 
          />
        </div>
        <div>
          <label>Check-Out:</label>
          <input 
            type="date" 
            name="checkOut"
            value={formData.checkOut}
            onChange={handleChange}
            required 
          />
        </div>
        <button type="button" onClick={handleAddRoom}>Reserve Room</button> {/*This is the button to save rooms*/}
        <button type="button" onClick={handleFinalBooking}>Book Rooms</button>{/**This button takes the list of reserved rooms and books them all under one reservation */}
      </form>
      <div>
        {/** This is the code to redirect you to another reservation
         * I added a route to app.js under noLoginReservation 
         * if you want to rework this just keep the routing in mind
         */}
        <h2>View Reservations for Users with No Account</h2>
        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e)=> setEmail(e.target.value)}
        />
        <input
          type="text"
          placeholder="Enter reservation code"
          value={reservationId}
          onChange={(e) => setReservationCode(e.target.value)}
        />
        <button onClick={fetchReservation}>Lookup Reservation</button>
      </div>
      <h3>Selected Rooms:</h3>
      <ul> 
        {selectedRooms.map((room, index) => ( //This is the reserved room display showing in realtime what gets updated.
          <li key={index}>Room {room}</li>
        ))}
      </ul>
    </div>

  )
}

export default Booking;
