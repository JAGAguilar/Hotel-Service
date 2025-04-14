import React from 'react';

const teamMembers = [
  {
    name: 'Martin Mendez',
    image: 'https://i.imgur.com/LfN2sO2.jpeg',
    bio: 'Front-End Development Team. I am a Computer Science major with a minor in Mathematics, with a strong interest in both software and hardware. In my spare time, I enjoy building custom computers and exploring emerging hardware technologies.Outside of tech, I look forward to traveling across the U.S. to explore its diverse landscapes and cultures, combining my love for adventure with curiosity and continuous learning.',
  },
  {
    name: 'Jose Antonio Aguilar',
    image: 'https://i.imgur.com/Fiixmqc.jpeg',
    bio: 'Backend Development Team.  I am a computer science student with a major in software engineering and a minor in mathematics focusing on higher math.  I am passionate about machine learning and aim to pursue a career in this field.  Casca, my Bearded Dragon, hates water.',
  },
  {
    name: 'Anaiah Quinn',
    image: 'https://i.imgur.com/9Pz4uN3.jpeg',
    bio: 'Anaiah is the team lead for this project, working on both the Front and Back End. She is an enthusiastic Computer Science major with a strong passion for Software Engineering. In her free time, she enjoys solving Rubik’s cubes, tackling puzzles, and playing Sudoku.',
  },
  {
    name: 'Giovanna P Carballido',
    image: 'https://i.imgur.com/ACOgATP.jpeg',
    bio: 'Front-End Development Team.  I am 22 years old and am presently in my senior year of college.  My hobbies include watching television shows, walking my wiener dog (Oliver), and traveling with my boyfriend.  My ambition is to achieve a successful job in computer science and live a happy life.',
  },
  {
    name: 'Jahir Muniz',
    image: 'https://i.imgur.com/yn1jKoq.jpeg',
    bio: 'Back-End Development Team. I am Jahir Muniz, a senior at the University of Texas at El Paso pursing my second bachelors in Computer Science while completing my minor in mathematics and nutrition. I want to continue to grow in the field and leave my mark in this life.',
  },
];

function AboutUsPage() {
  return (
    <div style={styles.container}>
      {/* Blurred background layer */}
      <div style={styles.background} />

      {/* Heading */}
      <h1 style={styles.heading}>Meet Our Team</h1>

      {/* Team Group Image */}
      <div style={styles.teamImage}>
        <img
          src="https://i.imgur.com/RbJiqge.jpeg"
          alt="Team"
          style={styles.headerImage}
        />
      </div>

      {/* Team Members Grid */}
      <div style={styles.grid}>
        {teamMembers.map((member, index) => (
          <div key={index} style={styles.card}>
            <img src={member.image} alt={member.name} style={styles.avatar} />
            <h3 style={styles.name}>{member.name}</h3>
            <p style={styles.bio}>{member.bio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    position: 'relative',
    padding: '60px 20px',
    minHeight: '100vh',
    fontFamily: '"Inter", sans-serif',
    color: '#1a1a1a',
    overflow: 'hidden',
  },
  heading: {
    fontSize: '3rem',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: '40px',
    color: '#0f0f0f',
    letterSpacing: '1px',
    padding: '10px 20px',
    border: '3px solid #1a1a1a',
    display: 'inline-block',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  },
  teamImage: {
    display: 'flex',
    justifyContent: 'center',
    marginBottom: '50px',
  },
  headerImage: {
    width: '90%',
    maxWidth: '1000px',
    borderRadius: '20px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '35px',
    padding: '0 40px',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)', // semi-transparent white
    borderRadius: '20px',
    padding: '30px 20px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
    textAlign: 'center',
    transition: 'transform 0.3s ease',
    cursor: 'default',
    backdropFilter: 'blur(4px)', // gives a frosted glass look
  },  
  avatar: {
    width: '180px',
    height: '180px',
    objectFit: 'cover',
    borderRadius: '12px',
    marginBottom: '20px',
    border: '4px solid #e0e0e0',
    boxShadow: '0 4px 10px rgba(0, 0, 0, 0.1)',
  },
  name: {
    fontSize: '1.35rem',
    fontWeight: '600',
    marginBottom: '12px',
    color: '#333',
  },
  bio: {
    fontSize: '0.95rem',
    lineHeight: '1.7',
    color: '#555',
  },
};

export default AboutUsPage;
