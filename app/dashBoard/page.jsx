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
  const { currentUser, isAdmin } = useAuth();
  const router = useRouter();
  
  // State management
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showJobDataModal, setShowJobDataModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [inventoryPlaces, setInventoryPlaces] = useState([]);
  const [monthlyJobData, setMonthlyJobData] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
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

  // Fetch monthly job lineup data
  const fetchMonthlyJobData = async () => {
    try {
      setLoading(true);
      const jobRequestsRef = collection(db, 'jobLineupRequests');
      const querySnapshot = await getDocs(jobRequestsRef);
      
      const monthlyData = {};
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const requestDate = data.requestDate || data.submittedAt?.toDate?.()?.toISOString().split('T')[0];
        
        if (requestDate) {
          const monthKey = requestDate.substring(0, 7); // YYYY-MM format
          
          if (!monthlyData[monthKey]) {
            monthlyData[monthKey] = {
              month: monthKey,
              count: 0,
              requests: []
            };
          }
          
          monthlyData[monthKey].count++;
          monthlyData[monthKey].requests.push({
            id: doc.id,
            ...data
          });
        }
      });
      
      // Convert to array and sort by month (newest first)
      const sortedData = Object.values(monthlyData).sort((a, b) => b.month.localeCompare(a.month));
      setMonthlyJobData(sortedData);
      
    } catch (err) {
      console.error('Error fetching monthly job data:', err);
      setError('Failed to load monthly job data');
    } finally {
      setLoading(false);
    }
  };

  // Delete all data for a specific month
  const deleteMonthData = async (monthKey) => {
    try {
      setSubmitting(true);
      setError('');
      
      const monthData = monthlyJobData.find(data => data.month === monthKey);
      if (!monthData) {
        throw new Error('Month data not found');
      }
      
      // Delete all requests for the selected month
      const deletePromises = monthData.requests.map(request => 
        deleteDoc(doc(db, 'jobLineupRequests', request.id))
      );
      
      await Promise.all(deletePromises);
      
      setSuccess(`Successfully deleted ${monthData.count} job requests from ${monthKey}`);
      setShowDeleteConfirmModal(false);
      setSelectedMonth('');
      
      // Refresh the data
      fetchMonthlyJobData();
      
      setTimeout(() => setSuccess(''), 5000);
      
    } catch (err) {
      setError('Error deleting month data: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Format month for display
  const formatMonth = (monthKey) => {
    const [year, month] = monthKey.split('-');
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${monthNames[parseInt(month) - 1]} ${year}`;
  };

  // Users log in with made-up emails, so Firebase's email-link password reset
  // can never reach them - this resets a password directly via the Admin SDK.
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (resetNewPassword !== resetConfirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (resetNewPassword.length < 6) {
      setError('Password should be at least 6 characters');
      return;
    }

    setSubmitting(true);

    try {
      const idToken = await currentUser.getIdToken();

      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ email: resetEmail, newPassword: resetNewPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password');
      }

      setSuccess(`Password updated for ${resetEmail}`);
      setResetEmail('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setShowResetPasswordModal(false);
      setTimeout(() => setSuccess(''), 5000);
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
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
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

            {/* Job Line Up Request Data Management */}
            <div className="bg-white rounded-lg shadow-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                  <ChartBarIcon className="h-6 w-6 text-blue-600" />
                  <h2 className="ml-3 text-xl font-semibold text-gray-900">Manage Job Line Up Request Data</h2>
                </div>
                <p className="mt-2 text-gray-600">View monthly data and manage job requests</p>
              </div>
              
              <div className="p-6">
                <button
                  onClick={() => {
                    fetchMonthlyJobData();
                    setShowJobDataModal(true);
                  }}
                  className="w-full flex items-center justify-center px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 shadow-md"
                >
                  <DatabaseIcon className="h-5 w-5 mr-2" />
                  View Monthly Data
                </button>
              </div>
            </div>

            {/* User Password Reset */}
            <div className="bg-white rounded-lg shadow-lg border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                  <UsersIcon className="h-6 w-6 text-purple-600" />
                  <h2 className="ml-3 text-xl font-semibold text-gray-900">Reset User Password</h2>
                </div>
                <p className="mt-2 text-gray-600">Users log in with made-up emails, so they can't use email-link recovery - set a new password for them directly here</p>
              </div>

              <div className="p-6">
                <button
                  onClick={() => setShowResetPasswordModal(true)}
                  className="w-full flex items-center justify-center px-6 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors duration-200 shadow-md"
                >
                  <UsersIcon className="h-5 w-5 mr-2" />
                  Reset a User's Password
                </button>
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

      {/* Job Data Management Modal */}
      {showJobDataModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Job Line Up Request Data - Monthly Summary</h3>
                <button
                  onClick={() => setShowJobDataModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              
              <div className="max-h-96 overflow-y-auto">
                {monthlyJobData.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No job request data found</p>
                ) : (
                  <div className="space-y-4">
                    {monthlyJobData.map((monthData) => (
                      <div key={monthData.month} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-lg font-semibold text-gray-900">
                              {formatMonth(monthData.month)}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Total Requests: <span className="font-medium">{monthData.count}</span>
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedMonth(monthData.month);
                              setShowDeleteConfirmModal(true);
                            }}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md text-sm transition-colors duration-200"
                          >
                            Delete Month Data
                          </button>
                        </div>
                        
                        {/* Sample of requests for this month */}
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <p className="text-xs text-gray-500 mb-2">Recent requests:</p>
                          <div className="space-y-1">
                            {monthData.requests.slice(0, 3).map((request) => (
                              <div key={request.id} className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
                                <span className="font-medium">{request.machineName}</span> - 
                                <span className="ml-1">{request.gdNumber}</span> - 
                                <span className="ml-1">{request.customerName}</span>
                                {request.requestDate && (
                                  <span className="ml-2 text-gray-400">({request.requestDate})</span>
                                )}
                              </div>
                            ))}
                            {monthData.requests.length > 3 && (
                              <p className="text-xs text-gray-400">
                                +{monthData.requests.length - 3} more requests...
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="flex justify-end pt-4 border-t border-gray-200 mt-4">
                <button
                  onClick={() => setShowJobDataModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Confirm Deletion</h3>
                <button
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    setSelectedMonth('');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>
              
              <div className="mb-4">
                <p className="text-gray-700">
                  Are you sure you want to delete all job requests for{' '}
                  <span className="font-semibold">{formatMonth(selectedMonth)}</span>?
                </p>
                <p className="text-sm text-red-600 mt-2">
                  This action cannot be undone and will permanently remove all data for this month.
                </p>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    setSelectedMonth('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteMonthData(selectedMonth)}
                  disabled={submitting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Deleting...' : 'Delete Month Data'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset User Password Modal */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Reset User Password</h3>
                <button
                  onClick={() => setShowResetPasswordModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    User's Email (their login username)
                  </label>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="e.g. sharik@shipping.com"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowResetPasswordModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : 'Reset Password'}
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