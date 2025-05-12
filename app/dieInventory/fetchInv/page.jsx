'use client'
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase';
import { SearchIcon, ExclamationCircleIcon, DocumentTextIcon, ArrowLeftIcon } from '@heroicons/react/solid';

export default function FetchInventoryPage() {
    const router = useRouter();
    const [dieNumber, setDieNumber] = useState('');
    const [dieDetails, setDieDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [notFound, setNotFound] = useState(false);
  
    const handleSearch = async (e) => {
      e.preventDefault();
      setIsLoading(true);
      setError('');
      setDieDetails(null);
      setNotFound(false);
      
      try {
        if (!dieNumber.trim()) {
          throw new Error('Please enter a die number');
        }
        
        const dieInventoryRef = collection(db, 'dieInventory');
        const q = query(dieInventoryRef, where("dieNumber", "==", dieNumber.trim()));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          setNotFound(true);
        } else {
          // Get the first matching document
          const doc = querySnapshot.docs[0];
          setDieDetails({ id: doc.id, ...doc.data() });
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
  
    return (
      <>
        <Head>
          <title>Fetch Die Inventory</title>
        </Head>
        
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button
                onClick={() => router.push('/dieInventory')}
                className="inline-flex items-center text-blue-600 hover:text-blue-900"
              >
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                Back to Inventory Management
              </button>
            </div>
            
            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              <div className="bg-blue-600 px-6 py-4">
                <h1 className="text-2xl font-bold text-white">Fetch Die Inventory</h1>
              </div>
              
              <div className="px-6 py-8">
                <form onSubmit={handleSearch} className="mb-8">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-grow">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <SearchIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                      </div>
                      <input
                        type="text"
                        placeholder="Enter Die Number"
                        value={dieNumber}
                        onChange={(e) => setDieNumber(e.target.value)}
                        className="w-full px-10 py-2 bg-gray-50 border text-gray-900 text-sm rounded-lg
                        transition-colors duration-200"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      {isLoading ? 'Searching...' : 'Search'}
                    </button>
                  </div>
                </form>
                
                {error && (
                  <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <ExclamationCircleIcon className="h-5 w-5 text-red-400" aria-hidden="true" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-red-700">{error}</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {notFound && (
                  <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <ExclamationCircleIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-yellow-700">No die found with number: <span className="font-medium">{dieNumber}</span></p>
                      </div>
                    </div>
                  </div>
                )}
                
                {dieDetails && (
                  <div className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                    <div className="flex items-center mb-6">
                      <DocumentTextIcon className="h-8 w-8 text-blue-500 mr-3" />
                      <h2 className="text-xl font-semibold text-gray-900">Die Details</h2>
                    </div>
                    
                    <div className="bg-white shadow overflow-hidden sm:rounded-lg">
                      <div className="border-t border-gray-200 px-4 py-5 sm:p-0">
                        <dl className="sm:divide-y sm:divide-gray-200">
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Die Number</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{dieDetails.dieNumber}</dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Stripping Board</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${dieDetails.hasStrippingBoard ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {dieDetails.hasStrippingBoard ? 'Yes' : 'No'}
                              </span>
                            </dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Counter Plate</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${dieDetails.hasCounterPlate ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {dieDetails.hasCounterPlate ? 'Yes' : 'No'}
                              </span>
                            </dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Upper Stripper</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${dieDetails.hasUpperStripper ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                {dieDetails.hasUpperStripper ? 'Yes' : 'No'}
                              </span>
                            </dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">File Number</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{dieDetails.fileNumber || 'N/A'}</dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Rack Name</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{dieDetails.rackName || 'N/A'}</dd>
                          </div>
                          <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                            <dt className="text-sm font-medium text-gray-500">Location</dt>
                            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">{dieDetails.location || 'N/A'}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }
