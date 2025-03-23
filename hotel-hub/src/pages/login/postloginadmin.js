// Importing React and icons from react-icons library
import React from 'react';
import { 
  FaClipboardList, FaChartBar, FaUsers, FaBed, FaCogs, FaEllipsisH, FaBell, FaCog 
} from 'react-icons/fa';

// Main functional component for the Admin Dashboard after login
export default function PostLoginAdmin() {
  return (
    // Container for the whole page using flex to align sidebar and main content
    <div className="flex min-h-screen">

      {/* Sidebar Section */}
      <aside className="bg-pink-200 w-24 p-4 flex flex-col items-center space-y-6">
        
        {/* Circular '+' button for future actions */}
        <button className="bg-pink-400 text-white p-3 rounded-full text-xl">+</button>

        {/* Sidebar menu - Dashboard */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Dashboard</p>
        </div>

        {/* Sidebar menu - Reports */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Reports</p>
        </div>

        {/* Sidebar menu - Manage */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Manage</p>
        </div>

        {/* Sidebar menu - Settings */}
        <div className="text-center text-sm">
          <p>⭐</p>
          <p>Settings</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 bg-white p-8">

        {/* Header with Welcome Message and Notifications */}
        <div className="flex justify-between items-center mb-6">
          {/* Welcome Title */}
          <h1 className="text-3xl font-bold">WELCOME, ADMIN</h1>
          
          {/* Icons for Notifications and Settings */}
          <div className="flex space-x-4 text-gray-600 text-xl">
            <FaBell />  {/* Notification Bell Icon */}
            <FaCog />   {/* Settings Gear Icon */}
          </div>
        </div>

        {/* Section Title for Admin Tools */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold">Admin Tools →</h2>
        </div>

        {/* Admin Feature Tools displayed in a grid */}
        <div className="grid grid-cols-6 gap-6">

          {/* Tool: Manage Bookings */}
          <Feature icon={<FaClipboardList size={30} />} label="Manage Bookings" />

          {/* Tool: View Reports */}
          <Feature icon={<FaChartBar size={30} />} label="View Reports" />

          {/* Tool: User Management */}
          <Feature icon={<FaUsers size={30} />} label="User Management" />

          {/* Tool: Manage Rooms */}
          <Feature icon={<FaBed size={30} />} label="Manage Rooms" />

          {/* Tool: System Settings */}
          <Feature icon={<FaCogs size={30} />} label="System Settings" />

          {/* Tool: More Options */}
          <Feature icon={<FaEllipsisH size={30} />} label="More" />
        </div>

        {/* Latest Bookings or quick stats section */}
        <div className="mt-10">
          {/* Title for latest bookings */}
          <h2 className="text-xl font-semibold">Latest Bookings</h2>
          
          {/* Bookings preview */}
          <div className="bg-gray-100 p-4 mt-4 rounded-lg shadow-md">
            <p>✔️ Room 101 - John Doe - 3 Nights</p>
            <p>✔️ Room 205 - Jane Smith - 2 Nights</p>
            <p>✔️ Room 303 - Carlos Ruiz - 1 Night</p>
          </div>
        </div>

      </main>
    </div>
  );
}

// Reusable Feature component for each admin tool card
const Feature = ({ icon, label }) => (
  // Container for icon and label with styling and hover effect
  <div className="flex flex-col items-center bg-yellow-100 rounded-full p-6 hover:scale-105 transition cursor-pointer">
    {icon}  {/* Display the icon passed as a prop */}
    <span className="mt-2 text-center text-sm">{label}</span>  {/* Display the label */}
  </div>
);
