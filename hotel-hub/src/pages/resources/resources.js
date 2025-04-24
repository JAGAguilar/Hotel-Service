import React from 'react';
import { db, addDoc, collection } from '../../index.js';

function Amenities() {
  const amenities = [
    {
      id: 1,
      name: 'Bar',
      description: 'A place within the hotel where guests can order any alcoholic and non-alcoholic beverages.',
      hours: '24/7',
      image: 'https://t4.ftcdn.net/jpg/09/93/46/21/240_F_993462192_WNyPpyD9bj5adxd5l8CTc1FCedALar4P.jpg'
    },
    {
      id: 2,
      name: 'Pool',
      description: 'Swimming facilities available for leisure and exercise.',
      hours: '10:00 - 22:00',
      image: 'https://t3.ftcdn.net/jpg/11/06/64/20/240_F_1106642084_mohDypTZaOz7sLtfL4zEtg7xvYePW4Ib.jpg'
    },
    {
      id: 3,
      name: 'Breakfast',
      description: 'A meal service provided by the hotel, often included in the room rate.',
      hours: '06:00 - 12:00',
      image: 'https://t3.ftcdn.net/jpg/00/47/89/98/240_F_47899888_e4TUMinqH8mNmZkjmRvlMKGtguDenzfI.jpg'
    },
    {
      id: 4,
      name: 'Gym',
      description: 'A room or area equipped with exercise machines and weights for physical workouts.',
      hours: '06:00 - 12:00',
      image: 'https://t3.ftcdn.net/jpg/00/72/54/62/240_F_72546296_eJMh350icdrzQsmGR5kt9ZPdQv8D7imc.jpg'
    },
    {
      id: 5,
      name: 'Laundry Room',
      description: 'Facilities for guests to wash and dry their clothing during their stay.',
      hours: '24/7',
      image: 'https://t4.ftcdn.net/jpg/00/99/27/93/240_F_99279312_acooCiDwAdrQCdeDRirlShe2onMaEiVf.jpg'
    },
    {
      id: 6,
      name: 'Business Center',
      description: 'A dedicated space with office facilities like computers, printers, and internet access.',
      hours: '24/7',
      image: 'https://t4.ftcdn.net/jpg/09/01/59/39/240_F_901593975_vyBCCQLEZEvdqufl9C4yYFBghOy4kade.jpg'
    },
    {
      id: 7,
      name: 'Spa',
      description: 'Escape to a sanctuary of relaxation and rejuvenation at our full-service spa.',
      hours: '08:00 - 18:00',
      image: 'https://t3.ftcdn.net/jpg/00/02/70/38/240_F_2703876_0WXhMVJydIaFPisWK8eoxcmwxcH4bl.jpg'
    }
  ];

  const hotelInfo = [
    { id: 1, title: "Check In", value: "3:00 P.M." },
    { id: 2, title: "Check Out", value: "12:00 P.M." },
    { id: 3, title: "Pet Policy", value: "Pets Welcome!" },
    { id: 4, title: "Smoke Policy", value: "This hotel has a smoke-free policy." },
    { id: 5, title: "Parking", value: "Complimentary on-site parking." }
  ];

  return (


    <div style={{ textAlign: 'center' }}>
  <h1 style={styles.title}>Amenities</h1>

    <div style={styles.amenitiesGrid}>
      {amenities.map(amenity => (
        <div key={amenity.id} style={styles.amenityCard}>
          <img
            src={amenity.image}
            alt={amenity.name}
            style={styles.amenityImage}
          />
          <h3 style={styles.amenityTitle}>{amenity.name}</h3>
          <p style={styles.amenityDescription}>{amenity.description}</p>
          <p style={styles.amenityHours}><strong>Hours:</strong> {amenity.hours}</p>
        </div>
      ))}
    </div>

      {/* Accessibility & Hotel Information */}
      <div style={styles.infoContainer}>
        
        {/* Accessibility Information */}
        <div style={styles.accessibilitySection}>
  <h2 style={styles.sectionTitle}>Accessibility Information</h2>
  <div style={styles.accessibilityGrid}>

    {/* Panel 1: Contact Info */}
    <div style={styles.accessibilityCard}>
      <h3 style={styles.subsectionTitle}>Contact for Accessibility</h3>
      <p style={styles.infoText}>
        For more information about the physical features of our accessible rooms, common areas, or special services, please call:
      </p>
      <p style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>+1 915-526-3399</p>
    </div>

    {/* Panel 2: Accessible Hotel Features */}
    <div style={styles.accessibilityCard}>
      <h3 style={styles.subsectionTitle}>Accessible Hotel Features</h3>
      <ul style={styles.list}>
        <li>Accessible on-site parking</li>
        <li>Property has elevators</li>
        <li>Service Animals are Welcome</li>
        <li>Van Accessible on-site parking</li>
        <li>Accessible Entrance to On-Site Pool</li>
        <li>On-Site Restaurants are Accessible</li>
      </ul>
    </div>

    {/* Panel 3: Guest Room Accessibility */}
<div style={{ ...styles.accessibilityCard, ...styles.centeredAccessibilityCard }}>
  <h3 style={styles.subsectionTitle}>Guest Room Accessibility</h3>
  <ul style={styles.list}>
    <li>Accessible Vanities</li>
    <li>Closed Caption TV</li>
    <li>Electronic Room Key</li>
    <li>Lowered Electrical Outlets</li>
    <li>Non-slip Grab Rails in the Bathroom</li>
  </ul>
</div>
  </div>
</div>


        {/* Hotel Information */}
        <div style={styles.hotelInfoSection}>
          <h2 style={styles.sectionTitle}>Hotel Information</h2>
          <div style={styles.hotelInfoGrid}>
            {hotelInfo.map(info => (
              <div key={info.id} style={styles.hotelCard}>
                <h3 style={styles.hotelTitle}>{info.title}</h3>
                <p style={styles.hotelValue}>{info.value}</p>
              </div>
            ))}
          </div>
          <h3 style={styles.contactTitle}>Contact Information</h3>
          <p style={styles.contactText}><strong>Phone Number:</strong> +1 915-526-3399</p>
          <p style={styles.contactText}><strong>Email:</strong> hotelhub@gmail.com</p>
        </div>
      </div>
    </div>
  );
}

// Styles
const styles = {

  amenityImage: {
    width: '100%',
    height: '300px',
    objectFit: 'cover',
    borderRadius: '6px',
    marginBottom: '0.5rem'
  },

  container: {
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
    fontFamily: 'Arial, sans-serif'
  },
  title: {
    textAlign: 'center',
    fontSize: '2.5rem',
    marginBottom: '2rem',
    fontWeight: 'bold',
    color: '#4b3f2f', // rich brown tone
    borderBottom: '4px solid #f2e4cf',
    display: 'inline-block',
    paddingBottom: '0.5rem'
  }
  ,
  amenitiesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)', // 2 columns
    gap: '1.5rem',
    marginBottom: '2rem'
  },
  amenityCard: {
    backgroundColor: '#cceeff', // soft light baby blue
    padding: '1rem',
    borderRadius: '8px',
    textAlign: 'center',
    boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)', // Soft shadow
    backdropFilter: 'blur(10px)', // Blur effect
    border: '1px solid rgba(255, 255, 255, 0.3)' // Subtle border
  },
  amenityTitle: {
    fontSize: '1.2rem',
    marginBottom: '0.5rem'
  },
  amenityDescription: {
    fontSize: '0.9rem',
    marginBottom: '0.5rem'
  },
  amenityHours: {
    fontSize: '0.9rem',
    fontWeight: 'bold'
  },
  infoContainer: {
    display: 'flex',
    gap: '2rem'
  },
  accessibilitySection: {
    backgroundColor: '#e6f7ff', // soft light baby blue
    padding: '1rem',
    borderRadius: '8px',
    boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.3)'
  },
  hotelInfoSection: {
    backgroundColor: '#e6f7ff', // soft light baby blue
    padding: '1rem',
    borderRadius: '8px',
    boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.1)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255, 255, 255, 0.3)'
  },
  sectionTitle: {
    fontSize: '1.5rem',
    marginBottom: '1rem'
  },
  infoText: {
    fontSize: '0.9rem',
    marginBottom: '1rem'
  },
  subsectionTitle: {
    fontSize: '1.2rem',
    marginBottom: '0.5rem'
  },
  list: {
    fontSize: '0.9rem',
    paddingLeft: '1rem',
    lineHeight: '1.5'
  },
  hotelInfoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1rem'
  },
  hotelCard: {
    backgroundColor: '#D5BDAF', // light brown background
    border: '1px solid #ccc',
    padding: '0.8rem',
    borderRadius: '8px',
    textAlign: 'center'
  },
  hotelTitle: {
    fontSize: '1.1rem',
    marginBottom: '0.3rem'
  },
  hotelValue: {
    fontSize: '0.9rem'
  },
  contactTitle: {
    fontSize: '1.2rem',
    marginTop: '1rem'
  },
  contactText: {
    fontSize: '0.9rem'
  },
  accessibilityGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1rem'
  },
  accessibilityCard: {
    backgroundColor: '#D5BDAF',
    padding: '1rem',
    borderRadius: '10px',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)',
    border: '1px solid #ddd'
  },
  centeredAccessibilityCard: {
    gridColumn: '1 / -1', // span the full row
    maxWidth: '500px',
    margin: '0 auto'
  }
  
  
};

export default Amenities;
