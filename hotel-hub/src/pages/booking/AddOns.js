// // src/components/AddOns.js
// import React from 'react';

// function AddOns({
//   checkboxAddOns,
//   inputAddOns,
//   selectedCheckboxAddOns,
//   selectedInputAddOns,
//   handleAddOnToggle,
//   handleInputAddOnChange,
//   calculateTotalAddOns
// }) {
//   return (
//     <div style={{ marginTop: '1rem' }}>
//       <h3>Select Add-Ons</h3>

//       <h4>Flat Rate Options</h4>
//       {checkboxAddOns.map((addOn, index) => (
//         <div key={index} style={{ marginBottom: '0.5rem' }}>
//           <label>
//             <input
//               type="checkbox"
//               checked={!!selectedCheckboxAddOns[addOn.name]}
//               onChange={() => handleAddOnToggle(addOn.name)}
//               style={{ marginRight: '8px' }}
//             />
//             {addOn.name} - ${addOn.price}
//           </label>
//         </div>
//       ))}

//       <h4>Quantity Based Options</h4>
//       {inputAddOns.map((addOn, index) => (
//         <div key={index} style={{ marginBottom: '0.5rem' }}>
//           <label>
//             {addOn.name} - ${addOn.price} each
//             <input
//               type="number"
//               min="0"
//               value={selectedInputAddOns[addOn.name] || ''}
//               onChange={(e) => handleInputAddOnChange(addOn.name, e.target.value)}
//               style={{ marginLeft: '10px', width: '60px' }}
//             />
//           </label>
//         </div>
//       ))}

//       <p><strong>Total Add-On Cost:</strong> ${calculateTotalAddOns()}</p>
//     </div>
//   );
// }

// export default AddOns;
