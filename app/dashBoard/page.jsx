'use client'
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { useAuth } from '../context/authContext/page';
import { useRouter } from 'next/navigation';
import { 
  collection, 
  addDoc, 
  getDocs, 
  deleteDoc, 
  doc, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  CogIcon, 
  PlusIcon, 
  TrashIcon, 
  XIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  LocationMarkerIcon,
  ChartBarIcon,
  UsersIcon,
  DatabaseIcon
} from '@heroicons/react/solid';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const router = useRouter();
  
  // State management
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [inventoryPlaces, setInventoryPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form data for adding new inventory place
  const [newPlace, setNewPlace] = useState({
    aisleNumber: '',
    rackName: '',
    locationFrom: '',
    locationTo: ''
  });

  // Form data for removing inventory place
  const [removePlace, setRemovePlace] = useState({
    aisleNumber: '',
    rackName: '',
    locationFrom: '',
    locationTo: ''
  });

  // Options for dropdowns
  const rackOptions = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const locationNumbers = Array.from({length: 50}, (_, i) => (i + 1).toString()); // 1-50 range

  // Check if user is admin
  const isAdmin = currentUser?.email === "sujay@diecutting.com";

  useEffect(() => {
    if (!isAdmin) {
      router.push('/loggedIn');
      return;
    }
    fetchInventoryPlaces();
  }, [isAdmin, router]);

  const fetchInventoryPlaces = async () => {
    try {
      const placesQuery = query(
        collection(db, 'inventoryPlaces'),
        orderBy('aisleNumber', 'asc')
      );
      
      const querySnapshot = await getDocs(placesQuery);
      const places = [];
      
      querySnapshot.forEach((doc) => {
        places.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setInventoryPlaces(places);
    } catch (err) {
      console.error('Error fetching inventory places:', err);
      setError('Failed to load inventory places');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlace = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      // Validate location range
      const fromNum = parseInt(newPlace.locationFrom);
      const toNum = parseInt(newPlace.locationTo);
      
      if (fromNum > toNum) {
        throw new Error('Location "From" cannot be greater than "To"');
      }
      
      // Check if any place in the range already exists
      for (let i = fromNum; i <= toNum; i++) {
        const existingPlaceQuery = query(
          collection(db, 'inventoryPlaces'),
          where('aisleNumber', '==', newPlace.aisleNumber),
          where('rackName', '==', newPlace.rackName),
          where('location', '==', i.toString())
        );
        
        const existingSnapshot = await getDocs(existingPlaceQuery);
        
        if (!existingSnapshot.empty) {
          throw new Error(`Location ${i} in Aisle ${newPlace.aisleNumber}, Rack ${newPlace.rackName} already exists`);
        }
      }
      
      // Add all locations in the range
      const batch = [];
      for (let i = fromNum; i <= toNum; i++) {
        batch.push(addDoc(collection(db, 'inventoryPlaces'), {
          aisleNumber: newPlace.aisleNumber,
          rackName: newPlace.rackName,
          location: i.toString(),
          locationFrom: newPlace.locationFrom,
          locationTo: newPlace.locationTo,
          createdAt: new Date(),
          createdBy: currentUser.email
        }));
      }
      
      await Promise.all(batch);
      
      const count = toNum - fromNum + 1;
      setSuccess(`${count} inventory place${count > 1 ? 's' : ''} added successfully!`);
      setNewPlace({ aisleNumber: '', rackName: '', locationFrom: '', locationTo: '' });
      setShowAddModal(false);
      fetchInventoryPlaces();
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemovePlace = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      // Validate location range
      const fromNum = parseInt(removePlace.locationFrom);
      const toNum = parseInt(removePlace.locationTo);
      
      if (fromNum > toNum) {
        throw new Error('Location "From" cannot be greater than "To"');
      }
      
      // Find and delete all places in the range
      const placesToDelete = [];
      for (let i = fromNum; i <= toNum; i++) {
        const placeQuery = query(
          collection(db, 'inventoryPlaces'),
          where('aisleNumber', '==', removePlace.aisleNumber),
          where('rackName', '==', removePlace.rackName),
          where('location', '==', i.toString())
        );
        
        const querySnapshot = await getDocs(placeQuery);
        querySnapshot.docs.forEach(doc => placesToDelete.push(doc));
      }
      
      if (placesToDelete.length === 0) {
        throw new Error('No inventory places found in the specified range');
      }
      
      // Delete all found places
      const deletePromises = placesToDelete.map(docRef => 
        deleteDoc(doc(db, 'inventoryPlaces', docRef.id))
      );
      
      await Promise.all(deletePromises);
      
      setSuccess(`${placesToDelete.length} inventory place${placesToDelete.length > 1 ? 's' : ''} removed successfully!`);
      setRemovePlace({ aisleNumber: '', rackName: '', locationFrom: '', locationTo: '' });
      setShowRemoveModal(false);
      fetchInventoryPlaces();
      
      setTimeout(() => setSuccess(''), 3000);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAdmin) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-700">Loading dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Admin Dashboard - Die Cutting Management</title>
      </Head>
      
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="mt-2 text-gray-600">Manage your die cutting operations</p>
          </div>

          {/* Success/Error Messages */}
          {error && (
            <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-lg">
              <div className="flex">
                <ExclamationCircleIcon className="h-5 w-5 text-red-400" />
                <p className="ml-3 text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {success && (
            <div className="mb-6 bg-green-50 border-l-4 border-green-400 p-4 rounded-lg">
              <div className="flex">
                <CheckCircleIcon className="h-5 w-5 text-green-400" />
                <p className="ml-3 text-sm text-green-700">{success}</p>
              </div>
            </div>
          )}

          {/* Dashboard Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex items-center">
                <DatabaseIcon className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Inventory Places</p>
                  <p className="text-2xl font-semibold text-gray-900">{inventoryPlaces.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex items-center">
                <ChartBarIcon className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">System Status</p>
                  <p className="text-2xl font-semibold text-green-600">Online</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex items-center">
                <UsersIcon className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Admin</p>
                  <p className="text-2xl font-semibold text-gray-900">1</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <div className="flex items-center">
                <LocationMarkerIcon className="h-8 w-8 text-orange-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Max Capacity</p>
                  <p className="text-2xl font-semibold text-gray-900">Unlimited</p>
                </div>
              </div>
            </div>
          </div>

          {/* Management Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Die Inventory Management */}
            <div className="bg-white rounded-lg shadow-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                  <CogIcon className="h-6 w-6 text-indigo-600" />
                  <h2 className="ml-3 text-xl font-semibold text-gray-900">Manage Die Inventory</h2>
                </div>
                <p className="mt-2 text-gray-600">Add or remove inventory storage locations</p>
              </div>
              
              <div className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center justify-center px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors duration-200 shadow-md"
                  >
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Add Inventory Place
                  </button>
                  
                  <button
                    onClick={() => setShowRemoveModal(true)}
                    className="flex items-center justify-center px-6 py-4 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 shadow-md"
                  >
                    <TrashIcon className="h-5 w-5 mr-2" />
                    Remove Inventory Place
                  </button>
                </div>
              </div>
            </div>

            {/* Current Inventory Places */}
            <div className="bg-white rounded-lg shadow-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Current Inventory Places</h2>
                <p className="mt-2 text-gray-600">Overview of configured storage locations</p>
              </div>
              
              <div className="p-6">
                <div className="max-h-80 overflow-y-auto">
                  {inventoryPlaces.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No inventory places configured</p>
                  ) : (
                    <div className="space-y-2">
                      {inventoryPlaces.slice(0, 10).map((place) => (
                        <div key={place.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-medium text-gray-900">
                            Aisle {place.aisleNumber} - Rack {place.rackName} - Location {place.location}
                          </span>
                        </div>
                      ))}
                      {inventoryPlaces.length > 10 && (
                        <p className="text-xs text-gray-500 text-center mt-4">
                          +{inventoryPlaces.length - 10} more places...
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Inventory Place Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Add Inventory Place</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              
              <form onSubmit={handleAddPlace} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Aisle Number
                  </label>
                  <input
                    type="number"
                    value={newPlace.aisleNumber}
                    onChange={(e) => setNewPlace({...newPlace, aisleNumber: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter aisle number"
                    min="1"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rack Name
                  </label>
                  <select
                    value={newPlace.rackName}
                    onChange={(e) => setNewPlace({...newPlace, rackName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  >
                    <option value="">Select Rack (A-H)</option>
                    {rackOptions.map((rack) => (
                      <option key={rack} value={rack}>Rack {rack}</option>
                    ))}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location From
                    </label>
                    <select
                      value={newPlace.locationFrom}
                      onChange={(e) => setNewPlace({...newPlace, locationFrom: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      <option value="">From</option>
                      {locationNumbers.map((num) => (
                        <option key={num} value={num}>{num}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location To
                    </label>
                    <select
                      value={newPlace.locationTo}
                      onChange={(e) => setNewPlace({...newPlace, locationTo: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      <option value="">To</option>
                      {locationNumbers.map((num) => (
                        <option key={num} value={num}>{num}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md disabled:opacity-50"
                  >
                    {submitting ? 'Adding...' : 'Add Place'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Remove Inventory Place Modal */}
      {showRemoveModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Remove Inventory Place</h3>
                <button
                  onClick={() => setShowRemoveModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              
              <form onSubmit={handleRemovePlace} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Aisle Number
                  </label>
                  <input
                    type="number"
                    value={removePlace.aisleNumber}
                    onChange={(e) => setRemovePlace({...removePlace, aisleNumber: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="Enter aisle number"
                    min="1"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rack Name
                  </label>
                  <select
                    value={removePlace.rackName}
                    onChange={(e) => setRemovePlace({...removePlace, rackName: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  >
                    <option value="">Select Rack (A-H)</option>
                    {rackOptions.map((rack) => (
                      <option key={rack} value={rack}>Rack {rack}</option>
                    ))}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location From
                    </label>
                    <select
                      value={removePlace.locationFrom}
                      onChange={(e) => setRemovePlace({...removePlace, locationFrom: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      required
                    >
                      <option value="">From</option>
                      {locationNumbers.map((num) => (
                        <option key={num} value={num}>{num}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location To
                    </label>
                    <select
                      value={removePlace.locationTo}
                      onChange={(e) => setRemovePlace({...removePlace, locationTo: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      required
                    >
                      <option value="">To</option>
                      {locationNumbers.map((num) => (
                        <option key={num} value={num}>{num}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-sm text-red-700">
                    <strong>Warning:</strong> This will permanently remove the inventory place. This action cannot be undone.
                  </p>
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowRemoveModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md disabled:opacity-50"
                  >
                    {submitting ? 'Removing...' : 'Remove Place'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}