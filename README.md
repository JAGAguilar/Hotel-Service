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

**Reservations:** Below are emails and confirmation codes for both account users and non account guest to view their reservation details

This reservation should fail because the user has an account  
Email:jahirmuniz22@yahoo.com
Reservation code: 6OGbjEeMcCSkb8Se8Hig  

These should pass as the reservations are active and the user has no account  
Email: tony.aguilar4820@gmail.com
Reservation code: KrX8WhxpFcLT7wC4NARR  
Email: tony.aguilar4820@gmail.com
Reservation: T6b6qkxsv98kMH73W3RW  


## Features

**Navigation Bar:** Present on all pages to allow for ease of use
**Guest Booking:** Guests can browse rooms, check details and book rooms using just their email, no account required.

**Account Users:** Registered users have the additional cabality to track past reservations, earn rewards and discounted prices

**Admin Dashboard:** Manage room availability, service requests, pricing, and current hotel guests.

**Room Browsing:** Both guests and registered users can view available rooms and their details.  

**Add Ons:** Guest and registerd users can choose from a variety of add on items to add to their reservation. Ex: Extra Pillows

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
The **Booking Page** allows users to enter their travel dates and ideal room type and save their reservations with their email
- Checkin and Checkout calendar entries
- Firebase connection for real time reservation updates
- Prevents double booking of rooms
---

### Add On Page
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

Guests: Book rooms using their email, no account required.

Account Users: Browse available rooms, check details, and make reservations.

Admins: Manage room availability, service requests, pricing, and current hotel guests.

## Additional Notes

The application currently does not include payment processing.

Hosting is not yet configured.

Contributions are not currently accepted.

