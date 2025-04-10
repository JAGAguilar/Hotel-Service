import React from 'react';

const teamMembers = [
  {
    name: 'Martin Mendez',
    image: 'https://cdn.discordapp.com/attachments/1252398954524708917/1359734171114930257/IMG_5951.jpeg?ex=67f88ea1&is=67f73d21&hm=73ff37ebba79e919261923541cbaaa06753519adc713e7468e6092186b4418df&',
    bio: 'Front-End Development Team. ',
  },
  {
    name: 'Jose Antonio Aguilar',
    image: 'https://cdn.discordapp.com/attachments/1333529421981941832/1359600643769110538/IMG_5961.jpeg?ex=67f81245&is=67f6c0c5&hm=83a770bea3c7c68cc47cf616c162652b06339bc11c7da3175dd8a3d63de40ea2&',
    bio: 'Back-End Development Team. I am a comp sci student with a concentration in software engineering and a minor in math focused in higher math. I love Machine Learning and hope to continue my career in something machine learning focused. I have a Bearded Dragon named Casca who hates water.',
},
  {
    name: 'Anaiah Quinn',
    image: 'https://cdn.discordapp.com/attachments/1333529421981941832/1359600657925017681/IMG_5958.jpeg?ex=67f81249&is=67f6c0c9&hm=13c81a9fd5a5c7850b4ff26cb642a44d971d73a03f693648a8c4ada54435c8d6&',
    bio: 'Team Leader ',
  },
  {
    name: 'Giovanna P Carballido',
    image: 'https://cdn.discordapp.com/attachments/1333529421981941832/1359600656247296060/IMG_5955.jpeg?ex=67f81248&is=67f6c0c8&hm=5d53865933eff3d97345fc5383bedc3f7b58f777f279e0df9b3d8847d7ee8055&',
    bio: 'Front-End Development Team. I’m 22 years old and currently a senior year student,  my hobbies are watching TV shows and taking my wiener  dog out for walks, I also enjoy traveling with my boyfriend and finding new spots to have dates. In a personal matter my goal is to have a great career in computer science and be overall happy.',
  },
  {
    name: 'Jahir Muniz',
    image: 'https://cdn.discordapp.com/attachments/1333529421981941832/1359600645296095263/IMG_5965.jpeg?ex=67f81245&is=67f6c0c5&hm=d4c916ce8d20d511c04462dd715e1f6f292cc76bc80ffa6bc5c24de3e7d0b8a4&',
    bio: 'Back-End Development Team. ',
  },
];

function AboutUsPage() {
  return (
    <div style={styles.aboutUsContainer}>
      {/* Team Image */}
      <div style={styles.teamImage}>
        <img 
          src="https://cdn.discordapp.com/attachments/1333529421981941832/1359600229472534669/IMG_5948.jpeg?ex=67f811e2&is=67f6c062&hm=8e290f5a23b3a951eed4962edcd3e12b5cabd3c32d7c626d4dc9d10d4739f4ce&" // Replace with your team image URL
          alt="Our Team"
          style={styles.teamImg}
        />
      </div>

      {/* Team Member Section */}
      <div style={styles.teamMembers}>
        {teamMembers.map((member, index) => (
          <div key={index} style={styles.teamMember}>
            <img
              src={member.image}
              alt={member.name}
              style={styles.teamMemberImg}
            />
            <h3>{member.name}</h3>
            <p>{member.bio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// Inline Styles
const styles = {
  aboutUsContainer: {
    textAlign: 'center',
    padding: '20px',
  },
  teamImage: {
    margin: '20px 0',
  },
  teamImg: {
    width: '100%',
    height: 'auto',
    maxWidth: '1000px',
  },
  teamMembers: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  teamMember: {
    width: '250px',
    margin: '20px',
    textAlign: 'center',
  },
  teamMemberImg: {
    width: '100%',
    height: 'auto',
    borderRadius: '50%',
    maxWidth: '150px',
    marginBottom: '10px',
  },
};

export default AboutUsPage;
