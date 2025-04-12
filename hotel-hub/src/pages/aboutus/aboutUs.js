import React from 'react';

const teamMembers = [
  {
    name: 'Martin Mendez',
    image: 'https://i.imgur.com/LfN2sO2.jpeg',
    bio: 'Front-End Development Team.',
  },
  {
    name: 'Jose Antonio Aguilar',
    image: 'https://i.imgur.com/Fiixmqc.jpeg',
    bio: 'Backend Development Team.  I am a computer science student with a major in software engineering and a minor in mathematics focusing on higher math.  I am passionate about machine learning and aim to pursue a career in this field.  Casca, my Bearded Dragon, hates water.',
  },
  {
    name: 'Anaiah Quinn',
    image: 'https://i.imgur.com/9Pz4uN3.jpeg',
    bio: 'Team Leader.',
  },
  {
    name: 'Giovanna P Carballido',
    image: 'https://i.imgur.com/ACOgATP.jpeg',
    bio: 'Front-End Development team.  I am 22 years old and am presently in my senior year of college.  My hobbies include watching television shows, walking my wiener dog (Oliver), and traveling with my boyfriend.  My ambition is to achieve a successful job in computer science and live a happy life.',
  },
  {
    name: 'Jahir Muniz',
    image: 'https://i.imgur.com/yn1jKoq.jpeg',
    bio: 'Back-End Development Team.',
  },
];

function AboutUsPage() {
  return (
    <div style={styles.container}>
      {/* Heading first */}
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
    backgroundImage: `url("https://cdn.discordapp.com/attachments/1333529421981941832/1359600229472534669/IMG_5948.jpeg?ex=67f811e2&is=67f6c062&hm=8e290f5a23b3a951eed4962edcd3e12b5cabd3c32d7c626d4dc9d10d4739f4ce&")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    padding: '60px 20px',
    minHeight: '100vh',
    backdropFilter: 'blur(6px)',
    backgroundColor: 'rgba(255,255,255,0.15)',
    color: '#1a1a1a',
    fontFamily: '"Inter", sans-serif',
  },
  heading: {
    fontSize: '3rem',
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: '40px',
    color: '#0f0f0f',
    letterSpacing: '1px',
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
    background: 'linear-gradient(145deg, #ffffff, #f2f2f2)',
    borderRadius: '20px',
    padding: '30px 20px',
    boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
    textAlign: 'center',
    transition: 'transform 0.3s ease',
    cursor: 'default',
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
