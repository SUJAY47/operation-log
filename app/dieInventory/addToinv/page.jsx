'use client'
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Head from 'next/head';
import { addDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase';
import { CheckCircleIcon, ExclamationCircleIcon, ArrowLeftIcon } from '@heroicons/react/solid';

export default function AddInventoryPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
      dieNumber: '',
      hasStrippingBoard: false,
      hasCounterPlate: false,
      hasUpperStripper: false,
      fileNumber: '',
      rackName: '',
      location: ''
    });
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isChecking, setIsChecking] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [dieExists, setDieExists] = useState(false);
  
    const handleChange = (e) => {
      const { name, value, type, checked } = e.target;
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? checked : value
      });
      
      // Reset die exists state when die number changes
      if (name === 'dieNumber') {
        setDieExists(false);
        setError('');
      }
    };

    // Check if die number exists when user finishes typing
    const checkDieExists = async (dieNumber) => {
      if (!dieNumber) return;
      
      setIsChecking(true);
      try {
        const dieQuery = query(
          collection(db, 'dieInventory'), 
          where('dieNumber', '==', dieNumber)
        );
        
        const querySnapshot = await getDocs(dieQuery);
        const exists = !querySnapshot.empty;
        
        setDieExists(exists);
        if (exists) {
          setError('This Die Number already exists in the inventory');
        } else {
          setError('');
        }
      } catch (err) {
        console.error("Error checking die existence:", err);
      } finally {
        setIsChecking(false);
      }
    };

    // Debounce function for checking die existence
    useEffect(() => {
      const delayCheck = setTimeout(() => {
        if (formData.dieNumber) {
          checkDieExists(formData.dieNumber);
        }
      }, 500); // Wait 500ms after user stops typing
      
      return () => clearTimeout(delayCheck);
    }, [formData.dieNumber]);
  
    const handleSubmit = async (e) => {
      e.preventDefault();
      setIsSubmitting(true);
      setError('');
      
      try {
        if (!formData.dieNumber) {
          throw new Error('Die Number is required');
        }
        
        // Check again if die exists before submitting
        const dieQuery = query(
          collection(db, 'dieInventory'), 
          where('dieNumber', '==', formData.dieNumber)
        );
        
        const querySnapshot = await getDocs(dieQuery);
        if (!querySnapshot.empty) {
          throw new Error('This Die Number already exists in the inventory');
        }
        
        // Add document to Firestore
        const dieInventoryRef = collection(db, 'dieInventory');
        await addDoc(dieInventoryRef, {
          ...formData,
          createdAt: new Date()
        });
        
        setSuccess(true);
        
        // Reset form after successful submission
        setFormData({
          dieNumber: '',
          hasStrippingBoard: false,
          hasCounterPlate: false,
          hasUpperStripper: false,
          fileNumber: '',
          rackName: '',
          location: ''
        });
        
        // Redirect after a short delay
        setTimeout(() => {
          router.push('/dieInventory/fetchInv');
        }, 2000);
        
      } catch (err) {
        setError(err.message);
      } finally {
        setIsSubmitting(false);
      }
    };
  
    return (
      <>
        <Head>
          <title>Add Die to Inventory</title>
        </Head>
        
        <div className="min-h-screen bg-gradient-to-r from-blue-100 to-indigo-100 py-12">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <button
                onClick={() => router.push('/dieInventory')}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800 transition-colors duration-200"
              >
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                Back to Inventory Management
              </button>
            </div>
            
            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              <div className="bg-indigo-600 px-6 py-4">
                <h1 className="text-2xl font-bold text-white">Add Die to Inventory</h1>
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
                      <p className="text-sm text-green-700">Die added to inventory successfully! Redirecting...</p>
                    </div>
                  </div>
                </div>
              )}
              
              <form onSubmit={handleSubmit} className="px-6 py-8 space-y-6">
                <div>
                  <label htmlFor="dieNumber" className="block text-sm font-medium text-gray-700 mb-1">
                    Die Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      id="dieNumber"
                      name="dieNumber"
                      value={formData.dieNumber}
                      onChange={handleChange}
                      className={`w-full px-4 py-2 bg-gray-50 border text-gray-900 text-sm rounded-lg
                        transition-colors duration-200 ${
                          dieExists 
                            ? 'border-red-300 focus:ring-red-500 focus:border-red-500' 
                            : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500 hover:border-indigo-300'
                        }`}
                      placeholder="Enter the die number"
                      required
                    />
                    {isChecking && (
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                        <div className="h-5 w-5 border-t-2 border-gray-500 rounded-full animate-spin"></div>
                      </div>
                    )}
                    {dieExists && !isChecking && (
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                        <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
                      </div>
                    )}
                  </div>
                  {dieExists && (
                    <p className="mt-1 text-xs text-red-600">This Die Number already exists in the inventory</p>
                  )}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hasStrippingBoard"
                      name="hasStrippingBoard"
                      checked={formData.hasStrippingBoard}
                      onChange={handleChange}
                      className="h-5 w-5 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded
                                transition-colors duration-200 cursor-pointer"
                    />
                    <label htmlFor="hasStrippingBoard" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                      Is there Stripping Board?
                    </label>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hasCounterPlate"
                      name="hasCounterPlate"
                      checked={formData.hasCounterPlate}
                      onChange={handleChange}
                      className="h-5 w-5 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded
                                transition-colors duration-200 cursor-pointer"
                    />
                    <label htmlFor="hasCounterPlate" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                      Is there Counter Plate?
                    </label>
                  </div>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hasUpperStripper"
                      name="hasUpperStripper"
                      checked={formData.hasUpperStripper}
                      onChange={handleChange}
                      className="h-5 w-5 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded
                                transition-colors duration-200 cursor-pointer"
                    />
                    <label htmlFor="hasUpperStripper" className="ml-2 block text-sm text-gray-700 cursor-pointer">
                      Is there Upper Stripper?
                    </label>
                  </div>
                </div>
                
                <div>
                  <label htmlFor="fileNumber" className="block text-sm font-medium text-gray-700 mb-1">
                    Aisle number
                  </label>
                  <input
                    type="text"
                    id="fileNumber"
                    name="fileNumber"
                    value={formData.fileNumber}
                    onChange={handleChange}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                              focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                              hover:border-indigo-300 transition-colors duration-200"
                    placeholder="Enter the aisle number"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="rackName" className="block text-sm font-medium text-gray-700 mb-1">
                      Rack Name
                    </label>
                    <input
                      type="text"
                      id="rackName"
                      name="rackName"
                      value={formData.rackName}
                      onChange={handleChange}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                                focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                                hover:border-indigo-300 transition-colors duration-200"
                      placeholder="Enter the rack name"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                                focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                                hover:border-indigo-300 transition-colors duration-200"
                      placeholder="Enter the location"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => router.push('/loggedIn')}
                    className="px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-lg 
                              text-gray-700 bg-white hover:bg-gray-50 
                              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                              transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || dieExists}
                    className={`px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm 
                              text-white bg-indigo-600 hover:bg-indigo-700 
                              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                              transition-colors duration-200
                              ${(isSubmitting || dieExists) ? 'opacity-70 cursor-not-allowed' : ''}`}
                  >
                    {isSubmitting ? 'Saving...' : 'Add to Inventory'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </>
    );
  }