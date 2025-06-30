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
    
    const [inventoryPlaces, setInventoryPlaces] = useState([]);
    const [occupiedPlaces, setOccupiedPlaces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isChecking, setIsChecking] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [dieExists, setDieExists] = useState(false);

    useEffect(() => {
      fetchAvailablePlaces();
    }, []);

    // Fetch available inventory places and occupied spots
    const fetchAvailablePlaces = async () => {
      try {
        setLoading(true);
        
        // Fetch all configured inventory places
        const placesQuery = collection(db, 'inventoryPlaces');
        const placesSnapshot = await getDocs(placesQuery);
        const allPlaces = [];
        
        placesSnapshot.forEach((doc) => {
          allPlaces.push({
            id: doc.id,
            ...doc.data()
          });
        });

        // Fetch all dies to know which places are occupied
        const dieQuery = collection(db, 'dieInventory');
        const dieSnapshot = await getDocs(dieQuery);
        const occupied = [];
        
        dieSnapshot.forEach((doc) => {
          const data = doc.data();
          if (data.fileNumber && data.rackName && data.location) {
            occupied.push(`${data.fileNumber}-${data.rackName}-${data.location}`);
          }
        });

        setInventoryPlaces(allPlaces);
        setOccupiedPlaces(occupied);
      } catch (err) {
        console.error('Error fetching available places:', err);
        setError('Failed to load available inventory places');
      } finally {
        setLoading(false);
      }
    };

    // Get unique aisles from available places
    const getAvailableAisles = () => {
      const aisles = [...new Set(inventoryPlaces.map(place => place.aisleNumber))];
      return aisles.sort((a, b) => parseInt(a) - parseInt(b));
    };

    // Get available racks for selected aisle
    const getAvailableRacks = () => {
      if (!formData.fileNumber) return [];
      
      const racks = [...new Set(
        inventoryPlaces
          .filter(place => place.aisleNumber === formData.fileNumber)
          .map(place => place.rackName)
      )];
      return racks.sort();
    };

    // Get available locations for selected aisle and rack
    const getAvailableLocations = () => {
      if (!formData.fileNumber || !formData.rackName) return [];
      
      const locations = inventoryPlaces
        .filter(place => 
          place.aisleNumber === formData.fileNumber && 
          place.rackName === formData.rackName
        )
        .map(place => place.location)
        .filter(location => {
          // Only show locations that are not occupied
          const placeKey = `${formData.fileNumber}-${formData.rackName}-${location}`;
          return !occupiedPlaces.includes(placeKey);
        })
        .sort((a, b) => parseInt(a) - parseInt(b));
      
      return locations;
    };
  
    const handleChange = (e) => {
      const { name, value, type, checked } = e.target;
      
      // Reset dependent fields when parent changes
      let newFormData = {
        ...formData,
        [name]: type === 'checkbox' ? checked : value
      };

      // Clear rack and location when aisle changes
      if (name === 'fileNumber') {
        newFormData.rackName = '';
        newFormData.location = '';
      }
      
      // Clear location when rack changes
      if (name === 'rackName') {
        newFormData.location = '';
      }

      setFormData(newFormData);
      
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

        if (!formData.fileNumber || !formData.rackName || !formData.location) {
          throw new Error('Please select a complete location (Aisle, Rack, and Location)');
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

        // Check if the selected location is still available
        const locationKey = `${formData.fileNumber}-${formData.rackName}-${formData.location}`;
        if (occupiedPlaces.includes(locationKey)) {
          throw new Error('This location has been occupied by another die. Please refresh and select a different location.');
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
        
        // Refresh available places
        fetchAvailablePlaces();
        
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

    if (loading) {
      return (
        <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-100 to-indigo-100">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <div className="text-xl text-gray-700">Loading available locations...</div>
          </div>
        </div>
      );
    }

    if (inventoryPlaces.length === 0) {
      return (
        <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-100 to-indigo-100">
          <div className="text-center">
            <ExclamationCircleIcon className="h-16 w-16 text-orange-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-700 mb-4">No Inventory Places Configured</h2>
            <p className="text-gray-600 mb-6">You need to configure inventory places first before adding dies.</p>
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition duration-300"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      );
    }

    const availableAisles = getAvailableAisles();
    const availableRacks = getAvailableRacks();
    const availableLocations = getAvailableLocations();
  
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
                <p className="text-indigo-100 text-sm mt-1">
                  {inventoryPlaces.length - occupiedPlaces.length} of {inventoryPlaces.length} locations available
                </p>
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
                    Aisle Number <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="fileNumber"
                    name="fileNumber"
                    value={formData.fileNumber}
                    onChange={handleChange}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                              focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                              hover:border-indigo-300 transition-colors duration-200"
                    required
                  >
                    <option value="">Select an aisle number</option>
                    {availableAisles.map((aisle) => (
                      <option key={aisle} value={aisle}>
                        Aisle {aisle}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="rackName" className="block text-sm font-medium text-gray-700 mb-1">
                      Rack Name <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="rackName"
                      name="rackName"
                      value={formData.rackName}
                      onChange={handleChange}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                                focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                                hover:border-indigo-300 transition-colors duration-200"
                      disabled={!formData.fileNumber}
                      required
                    >
                      <option value="">
                        {!formData.fileNumber ? 'First select an aisle' : 'Select a rack'}
                      </option>
                      {availableRacks.map((rack) => (
                        <option key={rack} value={rack}>
                          Rack {rack}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
                      Location <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleChange}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg 
                                focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 
                                hover:border-indigo-300 transition-colors duration-200"
                      disabled={!formData.fileNumber || !formData.rackName}
                      required
                    >
                      <option value="">
                        {!formData.fileNumber || !formData.rackName 
                          ? 'First select aisle and rack' 
                          : availableLocations.length === 0 
                            ? 'No available locations'
                            : 'Select a location'
                        }
                      </option>
                      {availableLocations.map((location) => (
                        <option key={location} value={location}>
                          Location {location}
                        </option>
                      ))}
                    </select>
                    {formData.fileNumber && formData.rackName && availableLocations.length === 0 && (
                      <p className="mt-1 text-xs text-orange-600">All locations in this aisle-rack combination are occupied</p>
                    )}
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => router.push('/dieInventory')}
                    className="px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-lg 
                              text-gray-700 bg-white hover:bg-gray-50 
                              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                              transition-colors duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || dieExists || availableLocations.length === 0}
                    className={`px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm 
                              text-white bg-indigo-600 hover:bg-indigo-700 
                              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500
                              transition-colors duration-200
                              ${(isSubmitting || dieExists || availableLocations.length === 0) ? 'opacity-70 cursor-not-allowed' : ''}`}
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