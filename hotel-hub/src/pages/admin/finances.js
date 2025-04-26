import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { unstable_usePrompt, useNavigate } from 'react-router-dom';
import { db, collection, deleteDoc, query, where, onSnapshot, getDocs, updateDoc, getDoc, doc } from "../../index.js";
import { writeBatch } from 'firebase/firestore';

function AdminFinances() {
  const navigate = useNavigate();
  const [pricesModalOpen, setPricesModalOpen] = useState(false);
  const [roomTypes, setRoomTypes] = useState([]);
  const [invoiceList, setInvoiceList] = useState([]);
  const [showInvoices, setShowInvoices] = useState(false);




  /* Getting room types from firestore*/
  useEffect(() => {
    let unsubscribePrices = null;
    if (pricesModalOpen) { /* Only grab if modal open */

      let unsubscribePrices = onSnapshot(collection(db, 'roomTypes'), (snapshot) => {
        const types = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        setRoomTypes(types);
        console.log("Types", types);
      })
    }


    const unsubscribeInvoices = onSnapshot(collection(db, 'invoice'), (snapshot) => {
      const invoices = []
      for (const doc of snapshot.docs) {

        const data = doc.data()

        invoices.push({
          id: doc.id,
          reservationId: data.ReservationID,
          date: formatDate(data.date),
          discountTotal: data.discountTotal,
          email: data.email,
          subTotal: data.subTotal,
          tax: data.tax,
          total: data.total

        });
        console.log("Invoices", invoices);
        setInvoiceList(invoices);
      }
      return () => unsubscribePrices(), unsubscribeInvoices(); /* cleaning up listener*/
    })


  }, [pricesModalOpen]);
  const handlePriceClick = () => {
    setPricesModalOpen(true);

  };
  const handleInvoicesClick = () =>{
    setShowInvoices((prev) => !prev);
  }

  const handlePriceChange = (id, newPrice) => {
    setRoomTypes((prev) => prev.map((type) => type.id === id ? { ...type, price: Number(newPrice) } : type));
  };
  // Function to format timestamps or date strings consistently
  const formatDate = (timestampOrString) => {
    // ...(keep the robust formatDate function from the previous response)...
    if (!timestampOrString) return "Invalid date";
    if (typeof timestampOrString.toDate === 'function') {
      const date = timestampOrString.toDate();
      return isNaN(date) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
    }
    if (typeof timestampOrString === 'object' && timestampOrString !== null && timestampOrString.seconds !== undefined) {
      const date = new Date(timestampOrString.seconds * 1000 + (timestampOrString.nanoseconds || 0) / 1000000);
      return isNaN(date.getTime()) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
    }
    if (typeof timestampOrString === 'string') {
      if (/\d{4}-\d{2}-\d{2} \d{2}:\d{2} [ap]m/i.test(timestampOrString)) {
        return timestampOrString;
      } else {
        try {
          const date = new Date(timestampOrString);
          return isNaN(date.getTime()) ? "Invalid date" : format(date, 'yyyy-MM-dd hh:mm a');
        } catch { return "Invalid date"; }
      }
    }
    if (timestampOrString instanceof Date) {
      return isNaN(timestampOrString.getTime()) ? "Invalid date" : format(timestampOrString, 'yyyy-MM-dd hh:mm a');
    }
    return "Invalid date";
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
    <div className='p-8 position-relative'>
      {/** Back Button*/}
      <div className='back-button-container'>
        <button className='back-button' onClick={() => navigate(-1)}>  ⬅Back </button>
      </div>
      <h1>Finances!</h1>


      <div className='action-buttons' >
        <button onClick={handlePriceClick} >Update Room Pricing</button>
        <button onClick={handleInvoicesClick}>
          Invoices
        </button>
        <button >
          Generate Reports
        </button>
      </div>
      {/* Show Invoices */}
      {showInvoices &&(
        <div className="invoice-list">
        {invoiceList.map((invoice) => (
          <div className="invoice-card" key={invoice.id}>
            <p><strong>Reservation ID:</strong> {invoice.reservationId}</p>
            <p><strong>Date:</strong> {invoice.date}</p>
            <p><strong>Email:</strong> {invoice.email}</p>
            <p><strong>Subtotal:</strong> ${invoice.subTotal}</p>
            <p><strong>Discount:</strong> ${invoice.discountTotal}</p>
            <p><strong>Tax:</strong> ${invoice.tax}</p>
            <p><strong>Total:</strong> ${invoice.total}</p>
          </div>
        ))}
      </div>

      )}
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
      .invoice-list {
  display:flex;
  flex-direction:column;
  gap: 20px;
  margin-top: 30px;
  justify-content: center;
}

.invoice-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
  width: 90%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: transform 0.2s;
}

.invoice-card:hover {
  transform: translateY(-4px);
}

.invoice-card p {
  margin: 6px 0;
  font-size: 0.95rem;
  color: #1f2937;
}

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




