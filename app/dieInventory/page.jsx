import React from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { ClipboardListIcon, PlusCircleIcon, SearchIcon } from '@heroicons/react/outline';

export default function DieInventoryPage() {
  return (
    <>
      <Head>
        <title>Die Inventory Management</title>
      </Head>
      
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <ClipboardListIcon className="mx-auto h-16 w-16 text-indigo-600" aria-hidden="true" />
            <h1 className="mt-4 text-4xl font-extrabold text-gray-900 tracking-tight sm:text-5xl">
              Die Inventory Management
            </h1>
            <p className="mt-3 max-w-2xl mx-auto text-xl text-gray-500 sm:mt-4">
              Manage your die inventory with ease - add new items or search existing ones
            </p>
          </div>

          <div className="mt-10">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              <Link href="/dieInventory/addToinv">
                <div className="relative group bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1">
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="relative h-full px-8 py-10 sm:px-10 flex flex-col">
                    <div className="flex items-center justify-center h-14 w-14 rounded-md bg-indigo-500 text-white mx-auto sm:mx-0">
                      <PlusCircleIcon className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <div className="mt-6 text-center sm:text-left">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-white transition-colors duration-300">
                        Add to Inventory
                      </h3>
                      <p className="mt-3 text-lg text-gray-500 group-hover:text-indigo-100 transition-colors duration-300">
                        Add a new die to your inventory system with detailed specifications
                      </p>
                    </div>
                    <div className="mt-auto pt-6 text-center sm:text-left">
                      <span className="inline-flex items-center text-indigo-600 group-hover:text-white transition-colors duration-300 font-medium">
                        Add a new die
                        <svg className="ml-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              </Link>

              <Link href="/dieInventory/fetchInv">
                <div className="relative group bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-teal-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="relative h-full px-8 py-10 sm:px-10 flex flex-col">
                    <div className="flex items-center justify-center h-14 w-14 rounded-md bg-blue-500 text-white mx-auto sm:mx-0">
                      <SearchIcon className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <div className="mt-6 text-center sm:text-left">
                      <h3 className="text-2xl font-bold text-gray-900 group-hover:text-white transition-colors duration-300">
                        Fetch Die Inventory
                      </h3>
                      <p className="mt-3 text-lg text-gray-500 group-hover:text-blue-100 transition-colors duration-300">
                        Search and retrieve detailed information about existing dies
                      </p>
                    </div>
                    <div className="mt-auto pt-6 text-center sm:text-left">
                      <span className="inline-flex items-center text-blue-600 group-hover:text-white transition-colors duration-300 font-medium">
                        Search inventory
                        <svg className="ml-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}