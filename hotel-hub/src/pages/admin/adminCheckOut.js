import { db, collection, getDoc, getDocs, query, where, Timestamp, doc, updateDoc } from "../../index.js";
import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

function AdminCheckOut(){

const navigate= useNavigate();

    return (
        <div className='container mt-5'>
            <div className='card p-4 shadow-sm'>
                {/** Back Button*/}
                <div className='back-button-container'>
                    <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
                </div>
                <div>
                    Hi CheckOuy</div>
            </div>
        </div>)
}
export default AdminCheckOut;