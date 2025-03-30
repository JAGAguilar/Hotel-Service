import { useLocation,useNavigate } from "react-router-dom"

function ReservationDetails() {
  const location = useLocation()
  const reservation = location.state?.reservation
  const navigate = useNavigate()

  const redirectBack =  async(e) =>{
    try{
        navigate(-1)//takes you back to the previous page
    }catch(e){
        console.log(`Error redirecting: ${e}`)
    }
  }
  if (!reservation) {
    return <h2>No reservation details found.</h2>
  }

  return (
    <div>
      <h1>Reservation Details</h1>
      <p>Email: {reservation.email}</p>
      <p>Customer Name: {reservation.name} </p>
      <p>Check-In: {new Date(reservation.checkIn.seconds * 1000).toLocaleDateString()}</p>
      <p>Check-Out: {new Date(reservation.checkOut.seconds * 1000).toLocaleDateString()}</p>
      <p>Rooms: {reservation.roomNumbers.join(", ")}</p>
      <button onClick={redirectBack}>Go Back</button>
    </div>
  )
}

export default ReservationDetails