# Hotel Hub

## Overview

Hotel Hub is a web application designed for hotel management and room bookings. Built with React, it allows guests to book rooms using only their email, without requiring an account; Account users to earn and use reward points; Administrators can manage room availability, pricing, and service requests through a dedicated dashboard.

### Demo Credentials
**Admin:** 
Email: "admin@gmail.com"  
  Password: "admin11"

**Users:**
Email: "test@gmail.com"  
Password: "Testing1"


## Features

**Navigation Bar:** Present on all pages to allow for ease of use
**Guest Booking:** Guests can browse rooms, check details and book rooms using just their email, no account required.

**Account Users:** Registered users have the additional cabality to track past and future reservations, earn rewards and discounted prices

**Admin Dashboard:** Manage room availability, service requests, pricing, and current hotel guests.

**Room Browsing:** Both guests and registered users can view available rooms and their details.  

**Add Ons:** Guests and registerd users can choose from a variety of add on items to add to their reservation. Ex: Extra Pillows.  

**Confirmation Numbers:** Guests or registered users can use the combination of a confirmation number and email to check their reservation details.

**View All Reservations:** Admin can view all current and past reservations as a table only after logging in.

**Modify Reservation:** Admin can modify room assignements of a checked in reservation or delete one all together. Users can also edit their reservations from reservation details.

**Modify Room Availabilty:** Admin can change the availability status of any of the hotels 160 rooms.

**Check In & Check Out:** Guest and registered users can check in a reservation set for the current date and can also check out of said reservation at anytime. Admin can also check in or check out reservation from the admin menu.

**House Keeping & Maintenance Requests:** Checked in customers can fill out service requests like maintenance and housekeeping for any room in their current reservation. These requests can be managed by admin in the admin menu.

**Ratings and Reviews:** Any user can provide feedback of their stay by filling out the review form on the home page. The average hotel rating is calculated and displayed on the home page.

**Digital Room Keys:** A digital key qrcode is provided for all rooms in a checked in active reservation.

## Tech Stack

**Frontend:** React.js

**Backend:** Node.js

**Database & Authentication:** Firebase

## Web Application Pages

This section outlines the main pages of the web application and their purposes.

### Welcome Page
The **Welcome Page** serves as the landing page for users when they first visit the site.
- Introduction to the app.
- Navigation links to the other pages.
- Option to sign up or log in.

---

### Login Page
The **Login Page** allows users to sign in to their accounts to access personalized features and content. Users are required to input their credentials (email and password) to authenticate and gain access.
- Login form with fields for email and password.
- "Forgot Password" link for password recovery.
- Uses firebase authentication

---

### Resource Page
The **Resource Page** provides users with valuable resources, guides, and documentation related to the app. This page is intended to help users make the most out of the app’s features and troubleshoot any issues they may encounter.

- Hotel rules and policies
- Amenities
- Accessibility options
---

### Register Page
The **Register Page** provids guest the opputrunity to create an account with the hotel using their email and password
- Sign Up form with fields for email and password.
- Creates user profile in firebase with authentication

---
### Booking Page
The **Booking Page** allows users to enter their travel dates and ideal room type and save their reservations with their email. Guest users can also enter their email and confirmation number to view their reservation details.
- Checkin and Checkout calendar entries
- Firebase connection for real time reservation updates
- Prevents double booking of rooms


---
### Add On Page
The **Add On Page** displays a variety of add on optiions for a user to choose from during their stay. 
- Guest can request more pillows, towels or blankets.
- Guest can add Breakfast, Valet parking, or Stocked Mini fridge.
- The cost for each add on is displayed.
- The total cost of selected add ons is calculated.
  
---
### Post Login Admin Page ###
The **Post Login Admin Page**  serves as an Admin home page that admin is redirected to after log in. It displays a menu of buttons that route to different admin pages.
- Modify reservation button that routes to the admin reservation page
- Check In and Check out options
- Managment of house keeping and maintenance  requests

---
### Post Login User Page ###
The **Post Login User Page**  serves as a home page that registered users are  redirected to after log in. It displays all reservations made by the current user.
- Reservations for logged in user sorted into current, past, and future

---

### Admin Reservations Page

The **Admin Reservation Page** displays a table of all reservation past and present for the hotel. It includes the room numbers, email, name , checkin date, check out date/time and active status for each reservation.
- Selecting a reservation gives a pop up of the reservation details
- Admin can cancel a reservation all together

---
### Reservation Details Page
The **Reservation Details Page**  allows for quests and register users to view a specific reservation given the confirmation numbers..

---
### Admin Rooms Page
The **Admin Rooms Page** diaplays a table of all rooms in the hotel. It includes the rooms numbers, types, accessability status and availiabilty.
- Admin can change the availability status of a room
- Admin can filter rooms by number,rooom type and availability
--- 
## Installation

### Prerequisites

Ensure you have the following installed:

Node.js (LTS version recommended)

npm 

### Steps

Clone the repository:

`git clone https://github.com/your-team/hotel-hub.gi`

Navigate to the project folder:

`cd hotel-hub`

Install dependencies:

`npm install`

Start the development server:

`npm start`

## Usage

Guests: Book rooms using their email and check reservation  no account required.

Account Users: Browse available rooms, check details, and make reservations.

Admins: Manage room availability, service requests, pricing, and current hotel guests.

## Additional Notes

The application currently does not include payment processing.

Hosting is not yet configured.

Contributions are not currently accepted.

