import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { unstable_usePrompt, useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc, getDoc, doc } from "../../index.js";
import { writeBatch } from 'firebase/firestore';

function AdminFinances() {
  const navigate = useNavigate();
  const [pricesModalOpen, setPricesModalOpen] = useState(false);
  const [roomTypes, setRoomTypes] = useState([]);



  /* Getting room types from firestore*/
  useEffect(() => {

    if (!pricesModalOpen) return; /* Only grab if modal open */

    const unsubscribe = onSnapshot(collection(db, 'roomTypes'), (snapshot) => {
      const types = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));
      setRoomTypes(types);
      console.log("Types", types);
    })
    return () => unsubscribe(); /* cleaning up listener*/


  }, [pricesModalOpen]);
  const handlePriceClick = () => {
    setPricesModalOpen(true);

  };

  const handlePriceChange = (id, newPrice) => {
    setRoomTypes((prev) => prev.map((type) => type.id === id ? { ...type, price: Number(newPrice) } : type));
  };

  const savePrices = async () => {

    try {
      const batch = writeBatch(db);

      roomTypes.forEach((type) => {
        const roomRef = doc(db, 'roomTypes', type.id);
        batch.update(roomRef, { price: type.price });
      });

      /* Commit the batch*/
      await batch.commit();
      console.log("Prices updated successfully!");
      setPricesModalOpen(false); /* Close modal after saving*/


    } catch (error) {
      console.error("Error Updating Prices", error);
    }
    setPricesModalOpen(false);

  };

  const closePriceModal = () => {
    setPricesModalOpen(false);
  };

  return (
    <div className='p-8'>
      {/** Back Button*/}
      <div className='back-button-container'>
      <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
      </div>
      <h1>Finances!</h1>


      <div className='action-buttons' >
        <button onClick={handlePriceClick} >Update Room Pricing</button>
        <button >
          Invoices
        </button>
        <button >
          Generate Reports
        </button>
        </div>
        {/* Update Prices Section */}
        {pricesModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h4 className='modal-title'> Update Room Prices</h4>
              {roomTypes.map((type) => (
                <div className="price-group" key={type.id}>
                  <label
                    htmlFor={type.id}
                    className="price-label"
                  >
                    {type.name}                           $
                  </label>
                  <input
                    type="number"
                    id={type.id}
                    value={type.price}
                    onChange={(e) => handlePriceChange(type.id, e.target.value)}
                    className="price-input"
                  />
                </div>
              ))}
              <div className="button-row">
                <button onClick={closePriceModal} className="close-btn">Cancel</button>
                <button onClick={savePrices} className="save-btn">Save</button>
              </div>
            </div>
          </div>
        )}

      
      <style> {`

      .back-button-container {
        position: absolute;
        top: 20px;
        right: 20px;
      }

      .back-button {
        padding: 10px 20px;
        background-color: #ff7f50;
        color: #fff;
        font-size: 14px;
        font-weight: 500;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
      }

      .back-button:hover {
        background-color: #e0e0e0;
        color: #000;
        box-shadow: 0 3px 7px rgba(0, 0, 0, 0.15);
      }


      .action-buttons {
        display: flex;
        gap: 16px;
        margin-top: 20px;
        justify-content: center; /* centers horizontally */
      }

      .action-buttons button {
        padding: 10px 18px;
        font-size: 1rem;
        font-weight: 500;
        background-color: #1f2937; /* Tailwind gray-800 */
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        transition: background-color 0.2s ease;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
      }

      .action-buttons button:hover {
        background-color: #374151; /* Tailwind gray-700 */
        }

          .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          }
            .modal-content {
            background: white;
            padding: 30px;
            border-radius: 12px;
            width: 500px;
            max-width: 90%;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
            text-align: left;
          }
          .modal-title {
            font-size: 1.25rem;
            font-weight: 600;
            margin-bottom: 20px;
            color: #111827;
          }
          .price-group {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 14px 16px;
            background-color: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            margin-bottom: 16px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
          }
          .price-label {
            font-weight: 500;
            color: #374151;
          }

          .price-input {
             width: 100px;
            padding: 8px 12px;
            border: 1px solid #d1d5db;
            border-radius: 6px;
            font-size: 1rem;
            text-align: right;
            color: #1f2937;
          }
          .price-input:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.3);
          }

          .button-row {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-top: 24px;
          }

          .close-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
          } 
          .close-btn:hover {
            background: #9ca3af;
          }
            .save-btn {
            margin-top: 15px;
            padding: 8px 16px;
            background:rgba(0, 255, 85, 0.59);
            color: white;
            border: none;
            border-radius: 5px;
            cursor: pointer;
          }
          .save-btn:hover {
            background: #059669;
          }
      `}
      </style>
    </div>
  );

}

export default AdminFinances;




