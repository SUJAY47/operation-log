"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "./header/page";
import Footer from "./footer/page";
import ProtectedRoute from "../withAuth/page";
import { auth } from "../../firebase";
import { onAuthStateChanged } from "firebase/auth";

const Home = () => {
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const email = user.email.toLowerCase();
        
        // Determine user role based on email domain
        if (email.endsWith("@diecutting.com")) {
          setUserRole("diecutting");
        } else if (email.endsWith("@shipping.com") || email.endsWith("@printing.com")) {
          setUserRole("limited");
        } else {
          setUserRole("none");
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-grow flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading...</p>
            </div>
          </main>
          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  // Show only Job Line Up Request for limited users
  if (userRole === "limited") {
    return (
      <ProtectedRoute>
        <div className="flex flex-col min-h-screen">
          <Header />
          
          <main className="flex-grow">
            <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200 py-12">
              <div className="p-8 bg-white rounded-lg shadow-xl text-gray-800 max-w-md w-full mx-4">
                <h1 className="text-4xl font-bold mb-8 text-center text-gray-900">Operation Portal</h1>
                
                <Link href="../jobLineupRequest">
                  <button className="w-full h-40 bg-gradient-to-r from-blue-100 to-indigo-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-blue-200 hover:to-indigo-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-blue-200">
                    <svg className="w-10 h-10 mb-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                    <h2 className="text-xl font-bold text-center text-blue-700">Job Line Up Request</h2>
                    <p className="text-sm text-blue-600 text-center mt-1">Submit job requests</p>
                  </button>
                </Link>
              </div>
            </div>
          </main>
          
          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  // Show no access message for unauthorized users
  if (userRole === "none") {
    return (
      <ProtectedRoute>
        <div className="flex flex-col min-h-screen">
          <Header />
          
          <main className="flex-grow flex items-center justify-center bg-gradient-to-r from-blue-200 to-purple-200">
            <div className="p-8 bg-white rounded-lg shadow-xl text-center max-w-md">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Restricted</h2>
              <p className="text-gray-600">Please contact your administrator for access to this portal.</p>
            </div>
          </main>
          
          <Footer />
        </div>
      </ProtectedRoute>
    );
  }

  // Show full interface for diecutting users
  return (
    <ProtectedRoute>
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow">
          <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200 py-12">
            <div className="p-8 bg-white rounded-lg shadow-xl text-gray-800 max-w-6xl w-full mx-4">
              <h1 className="text-5xl font-bold mb-10 text-center text-gray-900">Die Cutting Log</h1>
              
              {/* Button Cards - Full access for diecutting.com users */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                <Link href="../dieStatus">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Add Die Status</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Update die information</p>
                  </button>
                </Link>
                
                <Link href="../dieStatusGet">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Get Die Status</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Search die information</p>
                  </button>
                </Link>
                
                <Link href="#">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Pre Operational Checklist</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Pre-operation checks</p>
                  </button>
                </Link>
                
                <Link href="#">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Line Clearance and QA</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Quality assurance</p>
                  </button>
                </Link>
                
                <Link href="../skidLabelG">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Skid Label Generator</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Generate shipping labels</p>
                  </button>
                </Link>
                
                <Link href="../dieInventory">
                  <button className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center">
                    <svg className="w-8 h-8 mb-2 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <h2 className="text-xl font-bold text-center">Die Inventory</h2>
                    <p className="text-sm text-gray-500 text-center mt-1">Manage die inventory</p>
                  </button>
                </Link>
                
                <Link href="../jobLineupRequest">
                  <button className="w-full h-40 bg-gradient-to-r from-blue-100 to-indigo-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-blue-200 hover:to-indigo-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-blue-200">
                    <svg className="w-8 h-8 mb-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                    </svg>
                    <h2 className="text-xl font-bold text-center text-blue-700">Job Line Up Request</h2>
                    <p className="text-sm text-blue-600 text-center mt-1">Submit job requests</p>
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    </ProtectedRoute>
  );
};

export default Home;