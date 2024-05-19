// pages/login-success.js

import React from 'react';

const LoginSuccess = () => {
  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>Login Successful</h1>
      <p style={styles.message}>You have logged in successfully!</p>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    height: '100vh',
    backgroundColor: '#f0f0f0',
  },
  heading: {
    fontSize: '2rem',
    color: '#333',
  },
  message: {
    fontSize: '1.2rem',
    color: '#666',
  },
};

export default LoginSuccess;
