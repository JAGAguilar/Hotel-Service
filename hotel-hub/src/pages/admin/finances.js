import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc,getDoc, doc } from "../../index.js";

function AdminFinances (){
    const navigate = useNavigate();
    const [pricesModalOpen, setPricesModalOpen] = useState(false);

    const handlePriceClick = () =>{
        setPricesModalOpen(true);
    }

    return (
      <div >
        <h1>Finances!</h1>
       
        
        <div >
          <button onCLick={handlePriceClick()} >Update Pricing</button>
          {/* Update Prices Section */}
          {pricesModalOpen && (
            <div class="container mt-4">
                <div class="card p--4 shadow-sm">
                    <h3 class="text-center mb-3"> Update Prices</h3>
                    <form id="updatePrices">
                        <div class="mb-3">
                            <label for="prices"class="form-label" > Prices</label>


                        </div>
                    </form>
                </div>
            </div>
          )}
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




