// Importing React and specific icons from react-icons library
import React from 'react';
import { FaConciergeBell, FaKey, FaRedo, FaEllipsisH, FaUserCheck, FaStar, FaBell, FaCog } from 'react-icons/fa';

// Main functional component for the User Post Login Page
export default function PostLoginUser() {
  return (
    // Main container, using flex to create a sidebar and main content area
    <div className="flex min-h-screen">

      {/* Sidebar starts */}
      <aside className="bg-pink-200 w-24 p-4 flex flex-col items-center space-y-6">
        
        {/* Big '+' Button */}
        <button className="bg-pink-400 text-white p-3 rounded-full text-xl">+</button>

        {/* Sidebar option: Book */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Book</p>
        </div>

        {/* Sidebar option: Policy */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Policy</p>
        </div>

        {/* Sidebar option: Resources */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Resources</p>
        </div>

        {/* Sidebar option: Settings */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Settings</p>
        </div>
      </aside>
      {/* Sidebar ends */}

      {/* Main content area starts */}
      <main className="flex-1 bg-white p-8">

        {/* Header: Welcome message and icons */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">WELCOME, USER</h1> {/* Welcome Text */}
          <div className="flex space-x-4 text-gray-600 text-xl">
            <FaBell /> {/* Notification Bell Icon */}
            <FaCog />  {/* Settings Gear Icon */}
          </div>
        </div>

        {/* Section Title */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold">Section title →</h2> {/* Section Title */}
        </div>

        {/* Feature Icons Grid */}
        <div className="grid grid-cols-6 gap-6">
          {/* Each Feature is a reusable component */}
          <Feature icon={<FaUserCheck size={30} />} label="Check In/Check Out" />
          <Feature icon={<FaStar size={30} />} label="Loyalty Program" />
          <Feature icon={<FaConciergeBell size={30} />} label="Room Service" />
          <Feature icon={<FaKey size={30} />} label="Digital Room Key" />
          <Feature icon={<FaRedo size={30} />} label="Modify Reservation" />
          <Feature icon={<FaEllipsisH size={30} />} label="More" />
        </div>

        {/* Previous Stays Section */}
        <div className="mt-10">
          <h2 className="text-xl font-semibold">Previous Stays →</h2> {/* Previous Stays Title */}
          
          {/* Container for past stay images */}
          <div className="flex space-x-6 mt-4">
            {/* Hotel Image 1 */}
            <img
              src="/hotel1.jpg"   // Replace this with your actual image path
              alt="Previous Stay 1"
              className="w-1/2 h-48 object-cover rounded-lg shadow-md"
            />

            {/* Hotel Image 2 */}
            <img
              src="/hotel2.jpg"   // Replace this with your actual image path
              alt="Previous Stay 2"
              className="w-1/2 h-48 object-cover rounded-lg shadow-md"
            />
          </div>
        </div>

      </main>
      {/* Main content ends */}
    </div>
  );
}

// Reusable Feature component to display each circular feature icon and label
const Feature = ({ icon, label }) => (
  // Container for the icon and label
  <div className="flex flex-col items-center bg-yellow-100 rounded-full p-6 hover:scale-105 transition cursor-pointer">
    {icon}  {/* Renders the passed icon */}
    <span className="mt-2 text-center text-sm">{label}</span>  {/* Renders the label text */}
  </div>
);
