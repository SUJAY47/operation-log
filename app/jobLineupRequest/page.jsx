"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, getDocs, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../context/authContext/page';
import Header from '../loggedIn/header/page';
import Footer from '../loggedIn/footer/page';

export default function JobLineupRequest() {
  const router = useRouter();
  const { currentUser } = useAuth();
  const [currentView, setCurrentView] = useState('options');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requests, setRequests] = useState([]);
  const [userRole, setUserRole] = useState('');
  const [canViewRequests, setCanViewRequests] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState('');
  const [filteredRequests, setFilteredRequests] = useState([]);
  
  const [formData, setFormData] = useState({
    machineName: '',
    gdNumber: '',
    customerName: '',
    jobDescription: '',
    priority: 'Normal',
    requestedBy: '',
    requestDate: new Date().toISOString().split('T')[0],
    estimatedDuration: '',
    notes: '',
    requiredCompletionDate: '',
    materialType: '',
    quantity: '',
    specialInstructions: ''
  });

  // Check user permissions
  useEffect(() => {
    if (currentUser) {
      const userEmail = currentUser.email;
      
      // Define users who can view requests
      const viewRequestsUsers = [
        'senthuran@shipping.com',
        'sujay@diecutting.com'
      ];
      
      // Check if user can view requests
      if (viewRequestsUsers.includes(userEmail)) {
        setCanViewRequests(true);
        
        if (userEmail === 'senthuran@shipping.com') {
          setUserRole('shipping');
        } else if (userEmail === 'sujay@diecutting.com') {
          setUserRole('diecutting');
        }
      } else {
        setCanViewRequests(false);
        setUserRole('general');
      }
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
      if (!formData.machineName || !formData.gdNumber || !formData.customerName) {
        throw new Error('Please fill in Machine Name, GD Number, and Customer Name');
      }

      // Auto-fill requestedBy if empty
      const requestedByName = formData.requestedBy || currentUser.email.split('@')[0];

      // Add document to Firebase
      const jobRequestsRef = collection(db, 'jobLineupRequests');
      const docRef = await addDoc(jobRequestsRef, {
        ...formData,
        requestedBy: requestedByName,
        status: 'Pending',
        submittedAt: new Date(),
        requestId: `JLR-${Date.now()}`,
        submittedBy: currentUser.email,
        lastUpdated: new Date()
      });

      setSuccess(`Job request added successfully! Request ID: JLR-${Date.now()}`);
      
      // Reset form
      setFormData({
        machineName: '',
        gdNumber: '',
        customerName: '',
        jobDescription: '',
        priority: 'Normal',
        requestedBy: '',
        requestDate: new Date().toISOString().split('T')[0],
        estimatedDuration: '',
        notes: '',
        requiredCompletionDate: '',
        materialType: '',
        quantity: '',
        specialInstructions: ''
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
      const q = query(jobRequestsRef, orderBy('machineName', 'asc'));
      const querySnapshot = await getDocs(q);
      
      const requestsData = [];
      querySnapshot.forEach((doc) => {
        requestsData.push({ id: doc.id, ...doc.data() });
      });
      
      setRequests(requestsData);
      // Apply machine filter if selected
      filterRequestsByMachine(requestsData, selectedMachine);
    } catch (err) {
      setError('Error fetching requests: ' + err.message);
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

  // Get unique machine names for the filter dropdown
  const getUniqueMachines = () => {
    const machines = [...new Set(requests.map(request => request.machineName))];
    return machines.sort();
  };

  const updateRequestStatus = async (requestId, newStatus) => {
    try {
      const requestRef = doc(db, 'jobLineupRequests', requestId);
      await updateDoc(requestRef, {
        status: newStatus,
        lastUpdated: new Date()
      });
      
      setSuccess(`Request status updated to: ${newStatus}`);
      fetchRequests(); // Refresh the list
    } catch (err) {
      setError('Error updating status: ' + err.message);
    }
  };

  const viewRequestDetails = (request) => {
    setSelectedRequest(request);
    setShowDetails(true);
  };

  useEffect(() => {
    if (currentView === 'view') {
      fetchRequests();
    }
  }, [currentView]);

  // Update filtered requests when selectedMachine changes
  useEffect(() => {
    filterRequestsByMachine(requests, selectedMachine);
  }, [selectedMachine, requests]);

  // Request Details Modal
  if (showDetails && selectedRequest) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <div className="mb-8">
              <button
                onClick={() => setShowDetails(false)}
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-md hover:bg-gray-50 text-gray-800 transition-colors duration-200"
              >
                <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
                Back to Requests
              </button>
            </div>

            <div className="bg-white shadow-xl rounded-lg overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-400 to-purple-500 px-6 py-4">
                <h1 className="text-3xl font-bold text-white">Request Details</h1>
                <p className="text-purple-100 mt-1">Request ID: {selectedRequest.requestId}</p>
              </div>

              {/* Details Content */}
              <div className="px-6 py-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Machine Name:</span> {selectedRequest.machineName}</p>
                      <p><span className="font-medium">GD Number:</span> {selectedRequest.gdNumber}</p>
                      <p><span className="font-medium">Customer:</span> {selectedRequest.customerName}</p>
                      <p><span className="font-medium">Priority:</span> 
                        <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${
                          selectedRequest.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                          selectedRequest.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                          selectedRequest.priority === 'Normal' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {selectedRequest.priority}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Request Details</h3>
                    <div className="space-y-2">
                      <p><span className="font-medium">Requested By:</span> {selectedRequest.requestedBy}</p>
                      <p><span className="font-medium">Request Date:</span> {selectedRequest.requestDate}</p>
                      <p><span className="font-medium">Duration:</span> {selectedRequest.estimatedDuration ? `${selectedRequest.estimatedDuration}h` : 'Not specified'}</p>
                      <p><span className="font-medium">Status:</span> 
                        <span className="ml-2 px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                          {selectedRequest.status}
                        </span>
                      </p>
                    </div>
                  </div>

                  {selectedRequest.jobDescription && (
                    <div className="md:col-span-2 bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Job Description</h3>
                      <p className="text-gray-700">{selectedRequest.jobDescription}</p>
                    </div>
                  )}

                  {selectedRequest.notes && (
                    <div className="md:col-span-2 bg-gray-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Notes</h3>
                      <p className="text-gray-700">{selectedRequest.notes}</p>
                    </div>
                  )}

                  {(userRole === 'diecutting' || userRole === 'shipping') && (
                    <div className="md:col-span-2 bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">
                        {userRole === 'diecutting' ? 'Die Cutting Actions' : 'Shipping Actions'}
                      </h3>
                      <div className="flex space-x-3">
                        <button
                          onClick={() => updateRequestStatus(selectedRequest.id, 'In Progress')}
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
                        >
                          Mark In Progress
                        </button>
                        <button
                          onClick={() => updateRequestStatus(selectedRequest.id, 'Completed')}
                          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors duration-200"
                        >
                          Mark Completed
                        </button>
                        <button
                          onClick={() => updateRequestStatus(selectedRequest.id, 'On Hold')}
                          className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors duration-200"
                        >
                          Put On Hold
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
        
        <Footer />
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
                <p className="text-blue-100 mt-1">
                  {canViewRequests ? 'Choose an option to manage job requests' : 'Submit a new job request'}
                </p>
                {userRole === 'shipping' && (
                  <p className="text-blue-200 text-sm mt-1">🚚 Shipping Department Access</p>
                )}
                {userRole === 'diecutting' && (
                  <p className="text-blue-200 text-sm mt-1">⚙️ Die Cutting Department Access</p>
                )}
                {userRole === 'general' && (
                  <p className="text-blue-200 text-sm mt-1">👤 General User Access</p>
                )}
              </div>

              {/* Options */}
              <div className="p-8">
                {canViewRequests ? (
                  // Show both options for authorized users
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
                      <h2 className="text-2xl font-bold text-center text-blue-700">View Requests</h2>
                      <p className="text-sm text-blue-600 text-center mt-2">View all job requests by machine</p>
                    </button>
                  </div>
                ) : (
                  // Show only Add Request for general users
                  <div className="flex justify-center">
                    <button
                      onClick={() => setCurrentView('add')}
                      className="w-full max-w-md h-40 bg-gradient-to-r from-green-100 to-emerald-100 text-gray-800 p-6 rounded-lg shadow-md hover:from-green-200 hover:to-emerald-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-green-200 focus:ring-opacity-50 flex flex-col items-center justify-center border-2 border-green-200"
                    >
                      <svg className="w-12 h-12 mb-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      <h2 className="text-2xl font-bold text-center text-green-700">Add Job Request</h2>
                      <p className="text-sm text-green-600 text-center mt-2">Create a new job lineup request</p>
                    </button>
                  </div>
                )}

                {/* Information for general users */}
                {!canViewRequests && (
                  <div className="mt-8 text-center">
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600">
                        <svg className="inline h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        You can submit job requests here. To view existing requests, contact the shipping or die cutting department.
                      </p>
                    </div>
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

  // Add Request View (Available for all users)
  if (currentView === 'add') {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        
        <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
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

                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Required Information */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Required Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <label htmlFor="machineName" className="block text-sm font-medium text-gray-700 mb-1">
                          Machine Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="machineName"
                          name="machineName"
                          value={formData.machineName}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Machine name/number"
                        />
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
                          placeholder="GD identification number"
                        />
                      </div>

                      <div>
                        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                          Customer Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          id="customerName"
                          name="customerName"
                          value={formData.customerName}
                          onChange={handleInputChange}
                          required
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Customer name"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Job Details */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Details</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label htmlFor="jobDescription" className="block text-sm font-medium text-gray-700 mb-1">
                          Job Description
                        </label>
                        <textarea
                          id="jobDescription"
                          name="jobDescription"
                          value={formData.jobDescription}
                          onChange={handleInputChange}
                          rows="3"
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Detailed description of the job requirements..."
                        />
                      </div>

                      <div>
                        <label htmlFor="materialType" className="block text-sm font-medium text-gray-700 mb-1">
                          Material Type
                        </label>
                        <input
                          type="text"
                          id="materialType"
                          name="materialType"
                          value={formData.materialType}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Type of material"
                        />
                      </div>

                      <div>
                        <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">
                          Quantity
                        </label>
                        <input
                          type="number"
                          id="quantity"
                          name="quantity"
                          value={formData.quantity}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Number of pieces"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor="specialInstructions" className="block text-sm font-medium text-gray-700 mb-1">
                          Special Instructions
                        </label>
                        <textarea
                          id="specialInstructions"
                          name="specialInstructions"
                          value={formData.specialInstructions}
                          onChange={handleInputChange}
                          rows="2"
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Any special handling or processing instructions..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Schedule & Priority */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Schedule & Priority</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div>
                        <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                          Priority
                        </label>
                        <select
                          id="priority"
                          name="priority"
                          value={formData.priority}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                        >
                          <option value="Low">Low</option>
                          <option value="Normal">Normal</option>
                          <option value="High">High</option>
                          <option value="Critical">Critical</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="requestDate" className="block text-sm font-medium text-gray-700 mb-1">
                        </label>
                        <input
                          type="date"
                          id="requestDate"
                          name="requestDate"
                          value={formData.requestDate}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                        />
                      </div>

                      <div>
                        <label htmlFor="requiredCompletionDate" className="block text-sm font-medium text-gray-700 mb-1">
                          Required Completion
                        </label>
                        <input
                          type="date"
                          id="requiredCompletionDate"
                          name="requiredCompletionDate"
                          value={formData.requiredCompletionDate}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                        />
                      </div>

                      <div>
                        <label htmlFor="estimatedDuration" className="block text-sm font-medium text-gray-700 mb-1">
                          Duration (hours)
                        </label>
                        <input
                          type="number"
                          id="estimatedDuration"
                          name="estimatedDuration"
                          value={formData.estimatedDuration}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Hours"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Additional Information */}
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">Additional Information</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="requestedBy" className="block text-sm font-medium text-gray-700 mb-1">
                          Requested By
                        </label>
                        <input
                          type="text"
                          id="requestedBy"
                          name="requestedBy"
                          value={formData.requestedBy}
                          onChange={handleInputChange}
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Your name (auto-filled if empty)"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                          Additional Notes
                        </label>
                        <textarea
                          id="notes"
                          name="notes"
                          value={formData.notes}
                          onChange={handleInputChange}
                          rows="3"
                          className="w-full px-4 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 hover:border-green-300 transition-colors duration-200"
                          placeholder="Any additional notes or comments..."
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

  // View Requests (Only for authorized users: senthuran@shipping.com and sujay@diecutting.com)
  if (currentView === 'view' && canViewRequests) {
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
              {/* Header */}
              <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4">
                <h1 className="text-3xl font-bold text-white">Job Requests Dashboard</h1>
                <p className="text-blue-100 mt-1">All requests ordered by machine name</p>
                {userRole === 'shipping' && (
                  <p className="text-blue-200 text-sm mt-1">🚚 Shipping Department Access</p>
                )}
                {userRole === 'diecutting' && (
                  <p className="text-blue-200 text-sm mt-1">⚙️ Die Cutting Department Access</p>
                )}
              </div>

              {/* Content */}
              <div className="px-6 py-8">
                {/* Status Messages */}
                {error && !error.includes('Access denied') && (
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
                <div className="mb-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      Job Requests ({filteredRequests.length})
                      {selectedMachine && (
                        <span className="text-sm font-normal text-gray-600 ml-2">
                          - Filtered by: {selectedMachine}
                        </span>
                      )}
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">Click on any request to view detailed information</p>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                    {/* Machine Filter Dropdown */}
                    <div className="min-w-48">
                      <label htmlFor="machineFilter" className="block text-xs font-medium text-gray-700 mb-1">
                        Filter by Machine
                      </label>
                      <select
                        id="machineFilter"
                        value={selectedMachine}
                        onChange={(e) => handleMachineFilterChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-blue-300 transition-colors duration-200"
                      >
                        <option value="">All Machines</option>
                        {getUniqueMachines().map((machine) => (
                          <option key={machine} value={machine}>
                            {machine}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Refresh Button */}
                    <div className="flex flex-col justify-end">
                      <button
                        onClick={fetchRequests}
                        disabled={isLoading}
                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors duration-200 disabled:opacity-50 whitespace-nowrap"
                      >
                        {isLoading ? (
                          <span className="flex items-center">
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Refreshing...
                          </span>
                        ) : (
                          <span className="flex items-center">
                            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Summary Cards */}
                {filteredRequests.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-blue-800">
                        {selectedMachine ? `${selectedMachine} Requests` : 'Total Requests'}
                      </h3>
                      <p className="text-2xl font-bold text-blue-900">{filteredRequests.length}</p>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-yellow-800">Pending</h3>
                      <p className="text-2xl font-bold text-yellow-900">
                        {filteredRequests.filter(r => r.status === 'Pending').length}
                      </p>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-orange-800">In Progress</h3>
                      <p className="text-2xl font-bold text-orange-900">
                        {filteredRequests.filter(r => r.status === 'In Progress').length}
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <h3 className="text-sm font-medium text-green-800">Completed</h3>
                      <p className="text-2xl font-bold text-green-900">
                        {filteredRequests.filter(r => r.status === 'Completed').length}
                      </p>
                    </div>
                  </div>
                )}

                {/* Requests List */}
                {isLoading ? (
                  <div className="text-center py-12">
                    <svg className="animate-spin h-12 w-12 mx-auto text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <p className="mt-4 text-gray-600">Loading job requests...</p>
                  </div>
                ) : filteredRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <svg className="h-16 w-16 mx-auto text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      {selectedMachine ? `No requests found for ${selectedMachine}` : 'No job requests found'}
                    </h3>
                    <p className="mt-2 text-gray-600">
                      {selectedMachine 
                        ? 'Try selecting a different machine or clear the filter to see all requests.' 
                        : 'There are currently no job requests in the system.'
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
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Machine</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">GD Number</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Customer</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Priority</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Status</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Requested By</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Date</th>
                          <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredRequests.map((request, index) => (
                          <tr 
                            key={request.id} 
                            className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 cursor-pointer transition-colors duration-150`}
                            onClick={() => viewRequestDetails(request)}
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
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                                request.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                                request.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                                request.priority === 'Normal' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {request.priority}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                                request.status === 'Completed' ? 'bg-green-100 text-green-800' :
                                request.status === 'In Progress' ? 'bg-orange-100 text-orange-800' :
                                request.status === 'On Hold' ? 'bg-red-100 text-red-800' :
                                'bg-yellow-100 text-yellow-800'
                              }`}>
                                {request.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {request.requestedBy || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {request.requestDate}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  viewRequestDetails(request);
                                }}
                                className="text-blue-600 hover:text-blue-800 font-medium"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        ))}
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