import { useLocation } from "react-router-dom"

function ReservationDetails() {
  const location = useLocation()
  const reservation = location.state?.reservation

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
    </div>
  )
}

export default ReservationDetails