import React from 'react';

function PostLoginUser() {
  return (
    <div style={styles.container}>
      <h1>Welcome, User!</h1>
      <p>You have successfully logged in.</p>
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
    backgroundColor: '#f0f0f0',
  },
};

export default PostLoginUser;
