"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, getDocs, query, orderBy, updateDoc, doc, where, deleteDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { useAuth } from '../context/authContext/page';
import Header from '../loggedIn/header/page';
import Footer from '../loggedIn/footer/page';

export default function JobLineupRequest() {
  const router = useRouter();
  const { currentUser, department } = useAuth();
  const [currentView, setCurrentView] = useState('options');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requests, setRequests] = useState([]);
  const [userRole, setUserRole] = useState('');
  const [canViewRequests, setCanViewRequests] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState('');
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false); // State for delete modal
  const [showImageModal, setShowImageModal] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);

  // Handle image upload to Firebase Storage
  const handleImageUpload = async () => {
  if (!selectedImage || !selectedRequestId) return;

  setUploading(true);
  setError('');
  setSuccess('');

  try {
    // Step 1: Get auth params from your API route
    const authRes = await fetch('/api/imagekit-auth');
    const authData = await authRes.json();
    
    console.log('Auth data:', authData); // check this in browser console

    if (!authData.token || !authData.expire || !authData.signature) {
      throw new Error('Invalid auth response from server');
    }

    // Step 2: Upload to ImageKit
    const data = new FormData();
    data.append('file', selectedImage);
    data.append('fileName', `${Date.now()}_${selectedImage.name}`);
    data.append('folder', `/jobImages/${selectedRequestId}`);
    data.append('token', authData.token);
    data.append('expire', String(authData.expire));
    data.append('signature', authData.signature);
    data.append('publicKey', authData.publicKey); // ← comes from server now

    const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      body: data,
    });

    const uploadData = await uploadRes.json();
    console.log('Upload response:', uploadData); // check this too

    if (!uploadRes.ok) throw new Error(uploadData.message || 'Upload failed');

    // Step 3: Save URL to Firestore
    const requestRef = doc(db, 'jobLineupRequests', selectedRequestId);
    await updateDoc(requestRef, {
      imageUrl: uploadData.url,
      imageName: selectedImage.name,
      imageUploadedAt: new Date()
    });

    setSuccess('Image uploaded successfully!');
    setShowImageModal(false);
    setSelectedImage(null);
    setSelectedRequestId(null);
    fetchRequests();
  } catch (err) {
    setError('Error uploading image: ' + err.message);
  } finally {
    setUploading(false);
  }
};

  // Handle image preview
  const handleImagePreview = (imageUrl) => {
    setPreviewImageUrl(imageUrl);
    setShowImagePreview(true);
  };
  
  const [formData, setFormData] = useState({
    machineName: '',
    gdNumber: '',
    customerName: '',
    operatorName: '',
    sheets:''
  });

  // Helper function to get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Helper function to check if a date is today
  const isToday = (dateString) => {
    return dateString === getTodayDate();
  };

  // Check user permissions
  useEffect(() => {
    if (currentUser) {
      const userEmail = currentUser.email;
      // Allow all users to view requests
      setCanViewRequests(true);
      setUserRole('general');
      
      // Auto-fill operator name from username
      const username = userEmail.split('@')[0];
      setFormData(prev => ({
        ...prev,
        operatorName: username
      }));
    }
  }, [currentUser]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate required fields
      if (!formData.machineName || !formData.gdNumber) {
        throw new Error('Please fill in Machine Name and GD Number');
      }

      const currentTime = new Date();
      const requestId = `JLR-${Date.now()}`;

      // Add document to Firebase
      const jobRequestsRef = collection(db, 'jobLineupRequests');
      await addDoc(jobRequestsRef, {
        ...formData,
        status: 'Pending',
        submittedAt: currentTime,
        requestId: requestId,
        submittedBy: currentUser.email,
        requestDate: getTodayDate(),
        // Add timestamp for better sorting
        timestamp: currentTime.getTime()
      });

      setSuccess(`Job request added successfully! Request ID: ${requestId}`);
      
      // Reset form (keep operator name)
      const username = currentUser.email.split('@')[0];
      setFormData({
        machineName: '',
        gdNumber: '',
        customerName: '',
        sheets: '',
        operatorName: username
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRequests = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const jobRequestsRef = collection(db, 'jobLineupRequests');
      
      // Get today's date for filtering
      const todayDate = getTodayDate();
      
      // Query to get only today's requests, ordered by timestamp (oldest first)
      const q = query(
        jobRequestsRef, 
        where('requestDate', '==', todayDate),
        orderBy('timestamp', 'asc')
      );
      
      const querySnapshot = await getDocs(q);
      
      const requestsData = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        requestsData.push({ id: doc.id, ...data });
      });
      
      setRequests(requestsData);
      // Apply machine filter if selected
      filterRequestsByMachine(requestsData, selectedMachine);
    } catch (err) {
      // If timestamp field doesn't exist in old documents, fall back to original query
      try {
        const jobRequestsRef = collection(db, 'jobLineupRequests');
        const todayDate = getTodayDate();
        
        // Fallback query without timestamp ordering
        const q = query(
          jobRequestsRef, 
          where('requestDate', '==', todayDate)
        );
        
        const querySnapshot = await getDocs(q);
        
        const requestsData = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          requestsData.push({ id: doc.id, ...data });
        });
        
        // Sort by submittedAt if available, or by document creation time
        requestsData.sort((a, b) => {
          const timeA = a.submittedAt?.toDate?.() || new Date(a.submittedAt) || new Date(0);
          const timeB = b.submittedAt?.toDate?.() || new Date(b.submittedAt) || new Date(0);
          return timeA - timeB; // Oldest first
        });
        
        setRequests(requestsData);
        filterRequestsByMachine(requestsData, selectedMachine);
      } catch (fallbackErr) {
        setError('Error fetching requests: ' + fallbackErr.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Filter requests by selected machine
  const filterRequestsByMachine = (allRequests, machineFilter) => {
    if (!machineFilter) {
      setFilteredRequests(allRequests);
    } else {
      const filtered = allRequests.filter(request => 
        request.machineName.toLowerCase().includes(machineFilter.toLowerCase())
      );
      setFilteredRequests(filtered);
    }
  };

  // Handle machine filter change
  const handleMachineFilterChange = (machine) => {
    setSelectedMachine(machine);
    filterRequestsByMachine(requests, machine);
  };

  // Get machine options for the filter dropdown based on department
  const getMachineOptions = () => {
    if (department === 'diecutting') {
      return ['CD3', 'CD4', 'CD5', 'CD6', 'CD7', 'CD8', 'CF1'];
    }

    // Default: return all options
    return ['CD3', 'CD4', 'CD5', 'CD6', 'CD7', 'CD8', 'CF1'];
  };

  const handleCompleteAction = (requestId) => {
    setSelectedRequestId(requestId);
    setShowCompleteModal(true);
  };

  const handleDeleteAction = (requestId) => {
    setSelectedRequestId(requestId);
    setShowDeleteModal(true);
  };

  const updateRequestStatus = async (status) => {
    try {
      const requestRef = doc(db, 'jobLineupRequests', selectedRequestId);
      await updateDoc(requestRef, {
        status: status,
        lastUpdated: new Date(),
        completedBy: currentUser.email
      });
      
      setSuccess(`Request marked as ${status}`);
      setShowCompleteModal(false);
      setSelectedRequestId(null);
      fetchRequests(); // Refresh the list
    } catch (err) {
      setError('Error updating status: ' + err.message);
    }
  };

  const deleteRequest = async () => {
    if (!selectedRequestId) return;

    try {
      const requestRef = doc(db, 'jobLineupRequests', selectedRequestId);
      await deleteDoc(requestRef);
      
      setSuccess('Request deleted successfully');
      setShowDeleteModal(false);
      setSelectedRequestId(null);
      fetchRequests(); // Refresh the list
    } catch (err) {
      setError('Error deleting request: ' + err.message);
    }
  };

  useEffect(() => {
    if (currentView === 'view') {
      fetchRequests();
    }
  }, [currentView]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update filtered requests when selectedMachine changes
  useEffect(() => {
    filterRequestsByMachine(requests, selectedMachine);
  }, [selectedMachine, requests]);

  // Delete Confirmation Modal
  if (showDeleteModal) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
          <div className="bg-gradient-to-r from-red-500 to-orange-500 px-6 py-4 rounded-t-lg">
            <h2 className="text-xl font-bold text-white">Confirm Deletion</h2>
          </div>
          
          <div className="p-6">
            <p className="text-gray-700 mb-6">Are you sure you want to permanently delete this job request? This action cannot be undone.</p>
            
            <div className="flex space-x-4">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedRequestId(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={deleteRequest}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Image Upload Modal
  if (showImageModal) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
          <div className="bg-gradient-to-r from-purple-500 to-indigo-500 px-6 py-4 rounded-t-lg">
            <h2 className="text-xl font-bold text-white">Add Image</h2>
          </div>
          
          <div className="p-6">
            <p className="text-gray-700 mb-4">Select an image to upload for this job request:</p>
            
            <input 
              type="file" 
              accept="image/*"
              onChange={(e) => setSelectedImage(e.target.files[0])} 
              className="mb-4 w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500" 
            />
            
            {selectedImage && (
              <p className="text-sm text-gray-600 mb-4">
                Selected: {selectedImage.name}
              </p>
            )}
            
            <div className="flex space-x-4">
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedImage(null);
                  setSelectedRequestId(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleImageUpload}
                disabled={!selectedImage || uploading}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </span>
                ) : (
                  'Upload Image'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Image Preview Modal
  if (showImagePreview) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
        <div className="relative max-w-4xl max-h-screen mx-4 p-4">
          {/* Close button */}
          <button
            onClick={() => {
              setShowImagePreview(false);
              setPreviewImageUrl('');
            }}
            className="absolute top-2 right-2 z-10 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors duration-200"
          >
            <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          {/* Image */}
          <img
            src={previewImageUrl}
            alt="Job request image"
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            style={{ maxHeight: 'calc(100vh - 2rem)' }}
          />
        </div>
      </div>
    );
  }

  // Complete Modal
  if (showCompleteModal) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
          <div className="bg-gradient-to-r from-green-400 to-emerald-400 px-6 py-4 rounded-t-lg">
            <h2 className="text-xl font-bold text-white">Complete Task</h2>
          </div>
          
          <div className="p-6">
            <p className="text-gray-700 mb-6">Mark this job request as completed?</p>
            
            <div className="flex space-x-4">
              <button
                onClick={() => {
                  setShowCompleteModal(false);
                  setSelectedRequestId(null);
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                Cancel
              </button>
              <button
                onClick={() => updateRequestStatus('Completed')}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors duration-200"
              >
                Complete
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Options Selection View
  if (currentView === 'options') {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <div className="mb-8">
              <button
                onClick={() => router.push('../loggedIn')}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800 transition-colors duration-200"
              >
                <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Back to Dashboard
              </button>
            </div>

            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4">
                <h1 className="text-3xl font-bold text-white">Job Line Up Management</h1>
                <p className="text-blue-100 mt-1">Choose an option to manage job requests</p>
              </div>

              {/* Options */}
              <div className="p-8">
                {department === 'shipping' ? (
                  // Shipping users see only View option
                  <div className="flex justify-center">
                    <button
                      onClick={() => setCurrentView('view')}
                      className="w-full max-w-md h-40 bg-gradient-to-r from-blue-100 to-indigo-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-blue-200 hover:to-indigo-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-blue-200"
                    >
                      <svg className="w-12 h-12 mb-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                      <h2 className="text-2xl font-bold text-center text-blue-700">View Today{`'`}s Requests</h2>
                      <p className="text-sm text-blue-600 text-center mt-2">View today{`'`}s job requests by machine</p>
                    </button>
                  </div>
                ) : (
                  // All other users see both options
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button
                      onClick={() => setCurrentView('add')}
                      className="w-full h-40 bg-gradient-to-r from-green-100 to-emerald-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-green-200 hover:to-emerald-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-green-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-green-200"
                    >
                      <svg className="w-12 h-12 mb-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      <h2 className="text-2xl font-bold text-center text-green-700">Add Request</h2>
                      <p className="text-sm text-green-600 text-center mt-2">Create a new job lineup request</p>
                    </button>
                    
                    <button
                      onClick={() => setCurrentView('view')}
                      className="w-full h-40 bg-gradient-to-r from-blue-100 to-indigo-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-blue-200 hover:to-indigo-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-blue-200"
                    >
                      <svg className="w-12 h-12 mb-3 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                      </svg>
                      <h2 className="text-2xl font-bold text-center text-blue-700">View Today{`'`}s Requests</h2>
                      <p className="text-sm text-blue-600 text-center mt-2">View today{`'`}s job requests by machine</p>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    );
  }

  // Add Request View - Simplified
  if (currentView === 'add') {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <div className="mb-8">
              <button
                onClick={() => setCurrentView('options')}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800 transition-colors duration-200"
              >
                <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Back to Options
              </button>
            </div>

            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-green-400 to-emerald-400 px-6 py-4">
                <h1 className="text-3xl font-bold text-white">Add Job Request</h1>
                <p className="text-green-100 mt-1">Create a new job lineup request</p>
              </div>

              {/* Form Content */}
              <div className="px-6 py-8">
                {/* Status Messages */}
                {error && (
                  <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
                    <div className="flex">
                      <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="ml-3 text-red-700">{error}</p>
                    </div>
                  </div>
                )}

                {success && (
                  <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded">
                    <div className="flex">
                      <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <p className="ml-3 text-green-700">{success}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Simplified Form */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Request Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="machineName" className="block text-sm font-medium text-gray-700 mb-1">
                          Machine Name <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="machineName"
                          name="machineName"
                          value={formData.machineName}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                        >
                          <option value="">Select Machine</option>
                          {getMachineOptions().map((machine) => (
                            <option key={machine} value={machine}>
                              {machine}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="gdNumber" className="block text-sm font-medium text-gray-700 mb-1">
                          GD Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="gdNumber"
                          name="gdNumber"
                          value={formData.gdNumber}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Enter GD number"
                        />
                      </div>

                      <div>
                        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Name
                        </label>
                        <input
                          type="text"
                          id="customerName"
                          name="customerName"
                          value={formData.customerName}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Enter customer name"
                        />
                      </div>
                      <div>
                        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                          Number of sheets
                        </label>
                        <input
                          type="text"
                          id="sheets"
                          name="sheets"
                          value={formData.sheets}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Enter number of sheets"
                        />
                      </div>

                      <div>
                        <label htmlFor="operatorName" className="block text-sm font-medium text-gray-700 mb-1">
                          Operator Name
                        </label>
                        <input
                          type="text"
                          id="operatorName"
                          name="operatorName"
                          value={formData.operatorName}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-gray-100 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Operator name"
                        />
                      </div>

                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => setCurrentView('options')}
                      className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors duration-200 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-8 py-3 bg-gradient-to-r from-green-400 to-emerald-400 text-white rounded-lg hover:from-green-500 hover:to-emerald-500 focus:outline-none focus:ring-2 focus:ring-green-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                    >
                      {isLoading ? (
                        <span className="flex items-center">
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Adding Request...
                        </span>
                      ) : (
                        'Submit Job Request'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    );
  }

  // View Requests - Simplified Dashboard (Today's requests only, latest first)
  if (currentView === 'view') {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <div className="mb-8">
              <button
                onClick={() => setCurrentView('options')}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800 transition-colors duration-200"
              >
                <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Back to Options
              </button>
            </div>

            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4">
                <h1 className="text-3xl font-bold text-white">Today{`'`}s Job Requests Dashboard</h1>
                <p className="text-blue-100 mt-1">
                  Showing requests for {getTodayDate()} (First submitted at top)
                </p>
              </div>

              {/* Content */}
              <div className="px-6 py-8">
                {/* Status Messages */}
                {error && (
                  <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
                    <div className="flex">
                      <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="ml-3 text-red-700">{error}</p>
                    </div>
                  </div>
                )}

                {success && (
                  <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded">
                    <div className="flex">
                      <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                      <p className="ml-3 text-green-700">{success}</p>
                    </div>
                  </div>
                )}

                {/* Controls */}
                <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Today{`'`}s Requests ({filteredRequests.length})
                      {selectedMachine && (
                        <span className="text-sm font-normal text-gray-600 ml-2">
                          - Filtered by: {selectedMachine}
                        </span>
                      )}
                    </h2>
                  </div>
                  
                  <div className="flex gap-4">
                    {/* Machine Filter Dropdown */}
                    <select
                      value={selectedMachine}
                      onChange={(e) => handleMachineFilterChange(e.target.value)}
                      className="px-3 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Machines</option>
                      {getMachineOptions().map((machine) => (
                        <option key={machine} value={machine}>
                          {machine}
                        </option>
                      ))}
                    </select>

                    {/* Refresh Button */}
                    <button
                      onClick={fetchRequests}
                      disabled={isLoading}
                      className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50"
                    >
                      {isLoading ? 'Refreshing...' : 'Refresh'}
                    </button>
                  </div>
                </div>

                {/* Requests Table */}
                {isLoading ? (
                  <div className="text-center py-12">
                    <svg className="animate-spin h-12 w-12 mx-auto text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-4 text-gray-600">Loading today{`'`}s job requests...</p>
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="h-16 w-16 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      {selectedMachine 
                        ? `No requests found for ${selectedMachine} today` 
                        : 'No job requests found for today'
                      }
                    </h3>
                    <p className="mt-2 text-gray-600">
                      {selectedMachine 
                        ? 'Try selecting a different machine or clear the filter to see all today\'s requests.' 
                        : 'There are currently no job requests for today.'
                      }
                    </p>
                    {selectedMachine && (
                      <button
                        onClick={() => handleMachineFilterChange('')}
                        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
                      >
                        Clear Filter
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Machine Name</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">GD Number</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Customer Name</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">No of sheets</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Operator Name</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Add Image</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Is work done?</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredRequests.map((request, index) => {
                          // Format the submit time
                          let submitTime = 'N/A';
                          if (request.submittedAt) {
                            try {
                              const date = request.submittedAt.toDate ? request.submittedAt.toDate() : new Date(request.submittedAt);
                              submitTime = date.toLocaleTimeString('en-US', { 
                                hour: '2-digit', 
                                minute: '2-digit',
                                hour12: true 
                              });
                            } catch (e) {
                              submitTime = 'N/A';
                            }
                          }

                          return (
                            <tr
                              key={request.id}
                              className={`${
                                request.status === 'Completed'
                                  ? 'bg-green-100 hover:bg-green-200'
                                  : `${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50`
                              } transition-colors duration-150`}
                            >
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                {request.machineName}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {request.gdNumber}
                              </td>

                              
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {request.customerName}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {request.sheets}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                {request.operatorName || '-'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                {request.imageUrl ? (
                                  <div className="flex items-center space-x-2">
                                    <button
                                      onClick={() => handleImagePreview(request.imageUrl)}
                                      className="text-blue-600 hover:text-blue-800 font-medium px-3 py-1 rounded border border-blue-600 hover:bg-blue-50 transition-colors duration-200"
                                    >
                                      View Image
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setSelectedRequestId(request.id);
                                      setShowImageModal(true);
                                    }}
                                    className="text-purple-600 hover:text-purple-800 font-medium px-3 py-1 rounded border border-purple-600 hover:bg-purple-50 transition-colors duration-200"
                                  >
                                    Add Image
                                  </button>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <div className="flex items-center space-x-2">
                                  {request.status !== 'Completed' && (
                                    <button
                                      onClick={() => handleCompleteAction(request.id)}
                                      className="text-green-600 hover:text-green-800 font-medium px-3 py-1 rounded border border-green-600 hover:bg-green-50 transition-colors duration-200"
                                    >
                                      ✅
                                    </button>
                                  )}
                                  {request.status === 'Completed' && (
                                    <span className="text-green-600 font-medium">✓ Done</span>
                                  )}
                                  {/* Delete Button - only show if not completed */}
                                  {request.status !== 'Completed' && (
                                    <button
                                      onClick={() => handleDeleteAction(request.id)}
                                      className="text-red-600 hover:text-red-800 font-medium px-3 py-1 rounded border border-red-600 hover:bg-red-50 transition-colors duration-200"
                                    >
                                      ❌
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
        
        <Footer />
      </div>
    );
  }

  // Default return (shouldn't reach here)
  return null;
}