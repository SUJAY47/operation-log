'use client'
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../../firebase';
import { CheckCircleIcon, ExclamationCircleIcon, ArrowLeftIcon, TrashIcon } from '@heroicons/react/solid';

export default function RemoveFromInventoryPage() {
    const router = useRouter();
    const [dieNumber, setDieNumber] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [searchResult, setSearchResult] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
  
    const handleDieNumberChange = (e) => {
      setDieNumber(e.target.value);
      // Reset states when die number changes
      setSearchResult(null);
      setError('');
      setSuccess(false);
    };
  
    const searchDie = async (e) => {
      e.preventDefault();
      if (!dieNumber.trim()) {
        setError('Please enter a Die Number');
        return;
      }
      
      setIsSearching(true);
      setError('');
      
      try {
        const dieQuery = query(
          collection(db, 'dieInventory'), 
          where('dieNumber', '==', dieNumber.trim())
        );
        
        const querySnapshot = await getDocs(dieQuery);
        
        if (querySnapshot.empty) {
          setError('Die not found in inventory');
          setSearchResult(null);
        } else {
          // Get the first matching document
          const dieDoc = querySnapshot.docs[0];
          setSearchResult({
            id: dieDoc.id,
            ...dieDoc.data()
          });
        }
      } catch (err) {
        console.error("Error searching for die:", err);
        setError('An error occurred while searching. Please try again.');
      } finally {
        setIsSearching(false);
      }
    };
    
    const confirmDelete = async () => {
      if (!searchResult) return;
      
      setIsDeleting(true);
      try {
        // Delete the document
        await deleteDoc(doc(db, 'dieInventory', searchResult.id));
        
        setSuccess(true);
        setSearchResult(null);
        setDieNumber('');
        
        // Redirect after a short delay
        setTimeout(() => {
          router.push('/dieInventory');
        }, 2000);
        
      } catch (err) {
        console.error("Error deleting die:", err);
        setError('An error occurred while deleting. Please try again.');
      } finally {
        setIsDeleting(false);
      }
    };
  
    return (
      <>
        <Head>
          <title>Remove Die from Inventory</title>
        </Head>
        
        <div className="min-h-screen bg-gradient-to-r from-blue-200 to-purple-200 py-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button
                onClick={() => router.push('/dieInventory')}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800"
              >
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                Back to Inventory Management
              </button>
            </div>
            
            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              <div className="bg-gray-800 px-6 py-4">
                <h1 className="text-2xl font-bold text-white">Remove Die from Inventory</h1>
              </div>
              
              {error && (
                <div className="bg-red-50 border-l-4 border-red-400 p-4 m-4">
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
              
              {success && (
                <div className="bg-green-50 border-l-4 border-green-400 p-4 m-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <CheckCircleIcon className="h-5 w-5 text-green-400" aria-hidden="true" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-green-700">Die successfully removed from inventory! Redirecting...</p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="px-6 py-8 space-y-6">
                <form onSubmit={searchDie} className="space-y-4">
                  <div>
                    <label htmlFor="dieNumber" className="block text-sm font-medium text-gray-700 mb-1">
                      Die Number <span className="text-red-500">*</span>
                    </label>
                    <div className="flex space-x-3">
                      <input
                        type="text"
                        id="dieNumber"
                        value={dieNumber}
                        onChange={handleDieNumberChange}
                        className="shadow-sm focus:ring-gray-500 focus:border-gray-500 block w-full sm:text-sm border-gray-300 rounded-md"
                        placeholder="Enter the die number to remove"
                        required
                      />
                      <button
                        type="submit"
                        disabled={isSearching || !dieNumber.trim()}
                        className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gray-800 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 ${isSearching || !dieNumber.trim() ? 'opacity-70 cursor-not-allowed' : ''}`}
                      >
                        {isSearching ? 'Searching...' : 'Search'}
                      </button>
                    </div>
                  </div>
                </form>
                
                {searchResult && (
                  <div className="mt-6 border border-gray-200 rounded-lg p-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Die Found</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <p className="text-sm font-medium text-gray-500">Die Number</p>
                        <p className="mt-1 text-sm text-gray-900">{searchResult.dieNumber}</p>
                      </div>
                      
                      <div>
                        <p className="text-sm font-medium text-gray-500">Location</p>
                        <p className="mt-1 text-sm text-gray-900">{searchResult.location || 'Not specified'}</p>
                      </div>
                      
                      <div>
                        <p className="text-sm font-medium text-gray-500">Aisle Number</p>
                        <p className="mt-1 text-sm text-gray-900">{searchResult.fileNumber || 'Not specified'}</p>
                      </div>
                      
                      <div>
                        <p className="text-sm font-medium text-gray-500">Rack Name</p>
                        <p className="mt-1 text-sm text-gray-900">{searchResult.rackName || 'Not specified'}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-6">
                      <div className="flex items-center">
                        <span className={`inline-flex h-4 w-4 rounded-full ${searchResult.hasStrippingBoard ? 'bg-green-400' : 'bg-red-400'}`}></span>
                        <span className="ml-2 text-sm text-gray-700">Stripping Board</span>
                      </div>
                      
                      <div className="flex items-center">
                        <span className={`inline-flex h-4 w-4 rounded-full ${searchResult.hasCounterPlate ? 'bg-green-400' : 'bg-red-400'}`}></span>
                        <span className="ml-2 text-sm text-gray-700">Counter Plate</span>
                      </div>
                      
                      <div className="flex items-center">
                        <span className={`inline-flex h-4 w-4 rounded-full ${searchResult.hasUpperStripper ? 'bg-green-400' : 'bg-red-400'}`}></span>
                        <span className="ml-2 text-sm text-gray-700">Upper Stripper</span>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={confirmDelete}
                          disabled={isDeleting}
                          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                        >
                          <TrashIcon className="h-5 w-5 mr-2" />
                          {isDeleting ? 'Removing...' : 'Remove from Inventory'}
                        </button>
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