import { db, collection, getDoc,  query, where, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate , useParams} from 'react-router-dom';

function ReservationCheckedIn() {
    const {reservationId} = useParams(); /* Get ID from the url; */

    return (
        <div>
            <h1>You're all checked in!</h1>
            {/* You can show assignedRooms info here using params */}
        </div>
    );
}

export default ReservationCheckedIn;