"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../context/authContext/page';
import Header from '../loggedIn/header/page';
import Footer from '../loggedIn/footer/page';

export default function ShippingSkidRequest() {
  const router = useRouter();
  const { currentUser, department, shippingRole, isAdmin } = useAuth();

  const canManage = shippingRole === 'manager' || isAdmin;
  const hasAccess = department === 'shipping' || isAdmin;

  const [requests, setRequests] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [remarkInput, setRemarkInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editRequestId, setEditRequestId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    customerName: '',
    poNumber: '',
    noOfSkids: '',
    driverName: '',
    deliveryDate: '',
  });

  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteRequestId, setDeleteRequestId] = useState(null);

  const [formData, setFormData] = useState({
    customerName: '',
    poNumber: '',
    noOfSkids: '',
    driverName: '',
    deliveryDate: '',
  });

  // Today's date as YYYY-MM-DD, matching how deliveryDate is stored, so string comparison works.
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const getRowColor = (request) => {
    if (request.status === 'Completed') {
      return 'bg-green-50 hover:bg-green-100';
    }
    if (request.deliveryDate && request.deliveryDate < getTodayDate()) {
      return 'bg-red-50 hover:bg-red-100';
    }
    return 'bg-yellow-50 hover:bg-yellow-100';
  };

  // Earliest delivery date first; requests with no delivery date go last.
  const sortByDeliveryDate = (list) =>
    [...list].sort((a, b) => {
      if (!a.deliveryDate && !b.deliveryDate) return 0;
      if (!a.deliveryDate) return 1;
      if (!b.deliveryDate) return -1;
      return a.deliveryDate.localeCompare(b.deliveryDate);
    });

  const fetchRequests = async () => {
    setIsLoading(true);
    setError('');
    try {
      const requestsRef = collection(db, 'shippingSkidRequests');
      const querySnapshot = await getDocs(requestsRef);

      const data = [];
      querySnapshot.forEach((docSnap) => {
        data.push({ id: docSnap.id, ...docSnap.data() });
      });

      setRequests(sortByDeliveryDate(data));
    } catch (err) {
      setError('Error fetching requests: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (hasAccess) {
      fetchRequests();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAccess]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleAddRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      if (!formData.customerName || !formData.poNumber || !formData.noOfSkids) {
        throw new Error('Please fill in Customer Name, PO Number and No of Skids');
      }

      const currentTime = new Date();

      await addDoc(collection(db, 'shippingSkidRequests'), {
        customerName: formData.customerName,
        poNumber: formData.poNumber,
        noOfSkids: formData.noOfSkids,
        driverName: formData.driverName,
        deliveryDate: formData.deliveryDate,
        status: 'Pending',
        remark: '',
        createdBy: currentUser.email,
        createdAt: currentTime,
        timestamp: currentTime.getTime(),
      });

      setSuccess('Skid request added successfully!');
      setFormData({ customerName: '', poNumber: '', noOfSkids: '', driverName: '', deliveryDate: '' });
      setShowAddForm(false);
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openCompleteModal = (requestId) => {
    setSelectedRequestId(requestId);
    setRemarkInput('');
    setShowCompleteModal(true);
  };

  const handleCompleteRequest = async (e) => {
    e.preventDefault();
    if (!selectedRequestId) return;
    setSubmitting(true);
    setError('');

    try {
      const requestRef = doc(db, 'shippingSkidRequests', selectedRequestId);
      await updateDoc(requestRef, {
        status: 'Completed',
        remark: remarkInput,
        completedBy: currentUser.email,
        completedAt: new Date(),
      });

      setSuccess('Request marked as completed');
      setShowCompleteModal(false);
      setSelectedRequestId(null);
      setRemarkInput('');
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Error completing request: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (request) => {
    setEditRequestId(request.id);
    setEditFormData({
      customerName: request.customerName || '',
      poNumber: request.poNumber || '',
      noOfSkids: request.noOfSkids || '',
      driverName: request.driverName || '',
      deliveryDate: request.deliveryDate || '',
    });
    setShowEditModal(true);
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditFormData({ ...editFormData, [name]: value });
  };

  const handleEditRequest = async (e) => {
    e.preventDefault();
    if (!editRequestId) return;
    setSubmitting(true);
    setError('');

    try {
      if (!editFormData.customerName || !editFormData.poNumber || !editFormData.noOfSkids) {
        throw new Error('Please fill in Customer Name, PO Number and No of Skids');
      }

      const requestRef = doc(db, 'shippingSkidRequests', editRequestId);
      await updateDoc(requestRef, {
        customerName: editFormData.customerName,
        poNumber: editFormData.poNumber,
        noOfSkids: editFormData.noOfSkids,
        driverName: editFormData.driverName,
        deliveryDate: editFormData.deliveryDate,
      });

      setSuccess('Request updated successfully');
      setShowEditModal(false);
      setEditRequestId(null);
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (requestId) => {
    setDeleteRequestId(requestId);
    setShowDeleteConfirmModal(true);
  };

  const handleDeleteRequest = async () => {
    if (!deleteRequestId) return;
    setSubmitting(true);
    setError('');

    try {
      await deleteDoc(doc(db, 'shippingSkidRequests', deleteRequestId));
      setSuccess('Request deleted successfully');
      setShowDeleteConfirmModal(false);
      setDeleteRequestId(null);
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Error deleting request: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRequests = requests.filter((request) =>
    request.poNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderActionButtons = (request) => (
    <div className="flex flex-wrap gap-1">
      {request.status !== 'Completed' && (
        <button
          onClick={() => openCompleteModal(request.id)}
          className="text-green-600 hover:text-green-800 font-medium px-2 py-1 rounded border border-green-600 hover:bg-green-50 transition-colors duration-200"
        >
          Complete
        </button>
      )}
      {canManage && (
        <>
          <button
            onClick={() => openEditModal(request)}
            className="text-blue-600 hover:text-blue-800 font-medium px-2 py-1 rounded border border-blue-600 hover:bg-blue-50 transition-colors duration-200"
          >
            Edit
          </button>
          <button
            onClick={() => openDeleteModal(request.id)}
            className="text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded border border-red-600 hover:bg-red-50 transition-colors duration-200"
          >
            Delete
          </button>
        </>
      )}
    </div>
  );

  if (!hasAccess) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow flex items-center justify-center bg-gradient-to-r from-blue-200 to-purple-200">
          <div className="p-8 bg-white rounded-lg shadow-xl text-center max-w-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Restricted</h2>
            <p className="text-gray-600">Please contact your administrator for access to this page.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-grow bg-gradient-to-r from-blue-50 to-indigo-100 py-12">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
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
            <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-white">Shipping Skid Requests</h1>
                <p className="text-blue-100 mt-1">
                  {canManage ? 'Schedule and track skid shipments' : 'View and complete your assigned requests'}
                </p>
              </div>
              {canManage && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="px-6 py-3 bg-white text-blue-700 rounded-lg font-medium hover:bg-blue-50 transition-colors duration-200 shadow-md whitespace-nowrap"
                >
                  + New Request
                </button>
              )}
            </div>

            <div className="px-6 py-8">
              {error && (
                <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
                  <p className="text-red-700">{error}</p>
                </div>
              )}
              {success && (
                <div className="mb-6 bg-green-50 border-l-4 border-green-500 p-4 rounded">
                  <p className="text-green-700">{success}</p>
                </div>
              )}

              <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="relative w-full sm:w-80">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by PO Number"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={fetchRequests}
                  disabled={isLoading}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors duration-200 disabled:opacity-50"
                >
                  {isLoading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              {isLoading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">
                    {searchTerm ? `No requests found for PO "${searchTerm}"` : 'No skid requests yet'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Card list - phones and small tablets */}
                  <div className="md:hidden space-y-4">
                    {filteredRequests.map((request) => (
                      <div key={request.id} className={`rounded-lg border border-gray-200 p-4 ${getRowColor(request)}`}>
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <span className="font-bold text-gray-900 break-words">PO: {request.poNumber}</span>
                          {request.status === 'Completed' ? (
                            <span className="text-green-600 font-medium text-sm whitespace-nowrap">✓ Completed</span>
                          ) : (
                            <span className="text-yellow-700 font-medium text-sm whitespace-nowrap">Pending</span>
                          )}
                        </div>
                        <dl className="text-sm text-gray-700 space-y-1 mb-3">
                          <div className="flex gap-1">
                            <dt className="font-medium">Customer:</dt>
                            <dd className="break-words">{request.customerName}</dd>
                          </div>
                          <div className="flex gap-1">
                            <dt className="font-medium">Skids:</dt>
                            <dd>{request.noOfSkids}</dd>
                          </div>
                          <div className="flex gap-1">
                            <dt className="font-medium">Driver:</dt>
                            <dd className="break-words">{request.driverName || '-'}</dd>
                          </div>
                          <div className="flex gap-1">
                            <dt className="font-medium">Delivery:</dt>
                            <dd>{request.deliveryDate || '-'}</dd>
                          </div>
                          <div className="flex gap-1">
                            <dt className="font-medium">Remark:</dt>
                            <dd className="break-words">{request.remark || '-'}</dd>
                          </div>
                        </dl>
                        {renderActionButtons(request)}
                      </div>
                    ))}
                  </div>

                  {/* Table - tablets and up */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full table-fixed bg-white border border-gray-200 rounded-lg">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">PO Number</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Customer Name</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Skids</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Driver</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Delivery</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Status</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Remark</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Action</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredRequests.map((request) => (
                          <tr key={request.id} className={`${getRowColor(request)} transition-colors duration-150`}>
                            <td className="px-3 py-3 text-sm font-medium text-gray-900 break-words">{request.poNumber}</td>
                            <td className="px-3 py-3 text-sm text-gray-600 break-words">{request.customerName}</td>
                            <td className="px-3 py-3 text-sm text-gray-600">{request.noOfSkids}</td>
                            <td className="px-3 py-3 text-sm text-gray-600 break-words">{request.driverName || '-'}</td>
                            <td className="px-3 py-3 text-sm text-gray-600">{request.deliveryDate || '-'}</td>
                            <td className="px-3 py-3 text-sm">
                              {request.status === 'Completed' ? (
                                <span className="text-green-600 font-medium">✓ Completed</span>
                              ) : (
                                <span className="text-yellow-600 font-medium">Pending</span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-sm text-gray-600 break-words">{request.remark || '-'}</td>
                            <td className="px-3 py-3 text-sm">{renderActionButtons(request)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {showAddForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">New Skid Request</h2>
            </div>
            <form onSubmit={handleAddRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">PO Number</label>
                <input
                  type="text"
                  name="poNumber"
                  value={formData.poNumber}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">No of Skids</label>
                <input
                  type="number"
                  name="noOfSkids"
                  min="1"
                  value={formData.noOfSkids}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Driver Name</label>
                <input
                  type="text"
                  name="driverName"
                  value={formData.driverName}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Optional - can be assigned later"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date</label>
                <input
                  type="date"
                  name="deliveryDate"
                  value={formData.deliveryDate}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Adding...' : 'Add Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-green-400 to-emerald-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">Complete Request</h2>
            </div>
            <form onSubmit={handleCompleteRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Remark</label>
                <textarea
                  value={remarkInput}
                  onChange={(e) => setRemarkInput(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Any notes about this shipment"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCompleteModal(false);
                    setSelectedRequestId(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Mark Completed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">Edit Skid Request</h2>
            </div>
            <form onSubmit={handleEditRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  name="customerName"
                  value={editFormData.customerName}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">PO Number</label>
                <input
                  type="text"
                  name="poNumber"
                  value={editFormData.poNumber}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">No of Skids</label>
                <input
                  type="number"
                  name="noOfSkids"
                  min="1"
                  value={editFormData.noOfSkids}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Driver Name</label>
                <input
                  type="text"
                  name="driverName"
                  value={editFormData.driverName}
                  onChange={handleEditInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Date</label>
                <input
                  type="date"
                  name="deliveryDate"
                  value={editFormData.deliveryDate}
                  onChange={handleEditInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditRequestId(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-red-500 to-orange-500 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">Confirm Deletion</h2>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-6">
                Are you sure you want to permanently delete this skid request? This action cannot be undone.
              </p>
              <div className="flex space-x-4">
                <button
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    setDeleteRequestId(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteRequest}
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors duration-200 disabled:opacity-50"
                >
                  {submitting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
