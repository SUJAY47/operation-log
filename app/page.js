'use client'
import React from 'react';
import {auth} from '../firebase'

const LoginPage = () => {
  console.log("signin")
  const signInWithEmailAndPassword = async (email, password) => {
    try {
      await auth.signInWithEmailAndPassword(email, password);
      // Sign-in successful.
      console.log("signin",signInWithEmailAndPassword)
    } catch (error) {
      // Handle errors here.
      console.log("signout",signInWithEmailAndPassword)
    }
  };
  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-center">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md">
        <h2 className="text-3xl font-semibold text-gray-800 mb-6 text-center font-serif">Machine Operation Log</h2>
        <form className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-gray-700 font-medium">Username</label>
            <input type="text" id="username" name="username" className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50" />
          </div>
          <div>
            <label htmlFor="password" className="block text-gray-700 font-medium">Password</label>
            <input type="password" id="password" name="password" className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50" />
          </div>
          <div>
            <button onClick={LoginPage} type="submit" className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring focus:ring-indigo-200 focus:ring-opacity-50">Sign In</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
