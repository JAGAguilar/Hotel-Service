import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc,getDoc, doc } from "../../index.js";

function AdminFinances (){
    const navigate = useNavigate();
    const [pricesModalOpen, setPricesModalOpen] = useState(false);

    const handlePriceClick = {}

    return (
      <div >
        <h1>Finances!</h1>
       
        
        <div >
          <button >
            Update Pricing;
          </button>
          <button >
            Invoices
          </button>
          <button >
            Generate Reports
          </button>
        </div>
      </div>
    );

}

export default AdminFinances;




