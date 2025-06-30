import React from 'react';
import Link from 'next/link';
import Head from 'next/head';

export default function DieInventoryPage() {
  return (
    <>
      <Head>
        <title>Die Inventory Management</title>
      </Head>
      
      <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200 py-12">
        <div className="p-8 bg-white rounded-lg shadow-xl text-gray-800 max-w-4xl w-full mx-4">
          <h1 className="text-5xl font-bold mb-10 text-center text-gray-900">Die Inventory Management</h1>
          <p className="text-xl text-gray-500 text-center mb-10">
            Manage your die inventory with ease - add, search, or remove items
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link href="/dieInventory/addToinv">
              <button
                className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center"
              >
                <h2 className="text-2xl font-bold text-center">Add to Inventory</h2>
                <p className="mt-2 text-gray-500 text-center">
                  Add a new die to your inventory system
                </p>
              </button>
            </Link>

            <Link href="/dieInventory/fetchInv">
              <button
                className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center"
              >
                <h2 className="text-2xl font-bold text-center">Fetch Die Inventory</h2>
                <p className="mt-2 text-gray-500 text-center">
                  Search and retrieve die information
                </p>
              </button>
            </Link>
            
            <Link href="/dieInventory/removeFromInv">
              <button
                className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center"
              >
                <h2 className="text-2xl font-bold text-center">Remove from Inventory</h2>
                <p className="mt-2 text-gray-500 text-center">
                  Remove a die from your inventory system
                </p>
              </button>
            </Link>
            <Link href="/dieInventory/viewAllinv">
              <button
                className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex flex-col items-center justify-center"
              >
                <h2 className="text-2xl font-bold text-center">Library</h2>
                <p className="mt-2 text-gray-500 text-center">
                  To view whole inventory
                </p>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}