import React from 'react';

function PostLoginAdmin() {
  return (
    <div style={styles.container}>
      <h1>Welcome, Admin!</h1>
      <p>You have admin privileges.</p>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: '#ffe4b5',
  },
};

export default PostLoginAdmin;
