"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../context/authContext/page';
import Header from '../loggedIn/header/page';
import Footer from '../loggedIn/footer/page';

const METHOD_OPTIONS = ['Delivery', 'Transfer'];
const PICKING_DRIVER_OPTIONS = ['Sharik', 'Raja', 'Owen'];
const DRIVER_OPTIONS = ['Lux', 'Mike', 'Xian'];
const TRAILER_OPTIONS = ['#11', '#12', '#13', '#14'];

const formatTimestamp = (ts) => {
  if (!ts) return '-';
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

// Two views of the same request list - each surfaces the columns relevant to that job phase.
const PICKING_STAGING_COLUMNS = [
  { key: 'shNumber', label: 'SH Number' },
  { key: 'pickingStagingDate', label: 'Picking & Staging Date' },
  { key: 'orderQuantity', label: 'Order Quantity' },
  { key: 'estimatedSkid', label: 'Estimated Skid' },
  { key: 'pickingDriver', label: 'Picking Driver' },
  { key: 'startedAt', label: 'Start Time', format: formatTimestamp },
  { key: 'completedAt', label: 'End Time', format: formatTimestamp },
  { key: 'ticketPhotoUrl', label: 'Ticket Photo' },
  { key: 'ticketVerified', label: 'Ticket Verified' },
];

const LOADING_COLUMNS = [
  { key: 'shNumber', label: 'SH Number' },
  { key: 'loadingDate', label: 'Loading Date' },
  { key: 'orderQuantity', label: 'Order Quantity' },
  { key: 'estimatedSkid', label: 'Estimated Skid' },
  { key: 'method', label: 'Method' },
  { key: 'pickingDriver', label: 'Picking Driver' },
  { key: 'trailerNo', label: 'Trailer No.' },
  { key: 'driver', label: 'Driver' },
  { key: 'startedAt', label: 'Start Time', format: formatTimestamp },
  { key: 'completedAt', label: 'End Time', format: formatTimestamp },
  { key: 'ticketPhotoUrl', label: 'Ticket Photo' },
  { key: 'ticketVerified', label: 'Ticket Verified' },
];

const EMPTY_FORM = {
  shNumber: '',
  pickingStagingDate: '',
  loadingDate: '',
  orderQuantity: '',
  estimatedSkid: '',
  method: '',
  pickingDriver: '',
  trailerNo: '',
  driver: '',
};

export default function ShippingSkidRequest() {
  const router = useRouter();
  const { currentUser, department, shippingRole, isAdmin } = useAuth();

  const canManage = shippingRole === 'manager' || isAdmin;
  const hasAccess = department === 'shipping' || isAdmin;

  const [viewMode, setViewMode] = useState('pickingStaging'); // 'pickingStaging' | 'loading'
  const [requests, setRequests] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [remarkInput, setRemarkInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editRequestId, setEditRequestId] = useState(null);
  const [editFormData, setEditFormData] = useState(EMPTY_FORM);

  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteRequestId, setDeleteRequestId] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [ticketPhotoFile, setTicketPhotoFile] = useState(null);
  const [editTicketPhotoFile, setEditTicketPhotoFile] = useState(null);

  const [showImagePreview, setShowImagePreview] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState('');

  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyRequestId, setVerifyRequestId] = useState(null);
  const [verifyPhotoFile, setVerifyPhotoFile] = useState(null);
  const [verifyNote, setVerifyNote] = useState('');

  const columns = viewMode === 'loading' ? LOADING_COLUMNS : PICKING_STAGING_COLUMNS;
  const sortField = viewMode === 'loading' ? 'loadingDate' : 'pickingStagingDate';

  // Today's date as YYYY-MM-DD, matching how dates are stored, so string comparison works.
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const uploadToImageKit = async (file, folder) => {
    const authRes = await fetch('/api/imagekit-auth');
    const authData = await authRes.json();

    if (!authData.token || !authData.expire || !authData.signature) {
      throw new Error('Invalid auth response from server');
    }

    const data = new FormData();
    data.append('file', file);
    data.append('fileName', `${Date.now()}_${file.name}`);
    data.append('folder', folder);
    data.append('token', authData.token);
    data.append('expire', String(authData.expire));
    data.append('signature', authData.signature);
    data.append('publicKey', authData.publicKey);

    const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      body: data,
    });

    const uploadData = await uploadRes.json();
    if (!uploadRes.ok) throw new Error(uploadData.message || 'Upload failed');
    return uploadData.url;
  };

  const openImagePreview = (url) => {
    setPreviewImageUrl(url);
    setShowImagePreview(true);
  };

  const getRowColor = (request) => {
    if (request.status === 'Completed') {
      return 'bg-green-50 hover:bg-green-100';
    }
    if (request.loadingDate && request.loadingDate < getTodayDate()) {
      return 'bg-red-50 hover:bg-red-100';
    }
    return 'bg-yellow-50 hover:bg-yellow-100';
  };

  // Earliest date first for the active view; requests with no date for that field go last.
  const sortByDate = (list, field) =>
    [...list].sort((a, b) => {
      if (!a[field] && !b[field]) return 0;
      if (!a[field]) return 1;
      if (!b[field]) return -1;
      return a[field].localeCompare(b[field]);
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

      setRequests(data);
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
      if (!formData.shNumber || !formData.pickingStagingDate || !formData.loadingDate || !formData.orderQuantity || !formData.estimatedSkid || !formData.method) {
        throw new Error('Please fill in SH Number, Picking & Staging Date, Loading Date, Order Quantity, Estimated Skid and Method');
      }

      const currentTime = new Date();

      let ticketPhotoUrl = '';
      if (ticketPhotoFile) {
        ticketPhotoUrl = await uploadToImageKit(ticketPhotoFile, `/shippingTickets/${currentTime.getTime()}`);
      }

      await addDoc(collection(db, 'shippingSkidRequests'), {
        ...formData,
        ticketPhotoUrl,
        ticketVerified: false,
        ticketVerifiedPhotoUrl: '',
        ticketVerifiedNote: '',
        status: 'Pending',
        remark: '',
        createdBy: currentUser.email,
        createdAt: currentTime,
        timestamp: currentTime.getTime(),
      });

      setSuccess('Skid request added successfully!');
      setFormData(EMPTY_FORM);
      setTicketPhotoFile(null);
      setShowAddForm(false);
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartRequest = async (requestId) => {
    setSubmitting(true);
    setError('');

    try {
      const requestRef = doc(db, 'shippingSkidRequests', requestId);
      await updateDoc(requestRef, {
        startedAt: new Date(),
        startedBy: currentUser.email,
      });

      setSuccess('Job started');
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Error starting request: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEndModal = (requestId) => {
    setSelectedRequestId(requestId);
    setRemarkInput('');
    setShowEndModal(true);
  };

  const handleEndRequest = async (e) => {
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
      setShowEndModal(false);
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
      shNumber: request.shNumber || '',
      pickingStagingDate: request.pickingStagingDate || '',
      loadingDate: request.loadingDate || '',
      orderQuantity: request.orderQuantity || '',
      estimatedSkid: request.estimatedSkid || '',
      method: request.method || '',
      pickingDriver: request.pickingDriver || '',
      trailerNo: request.trailerNo || '',
      driver: request.driver || '',
    });
    setEditTicketPhotoFile(null);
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
      if (!editFormData.shNumber || !editFormData.pickingStagingDate || !editFormData.loadingDate || !editFormData.orderQuantity || !editFormData.estimatedSkid || !editFormData.method) {
        throw new Error('Please fill in SH Number, Picking & Staging Date, Loading Date, Order Quantity, Estimated Skid and Method');
      }

      const updates = { ...editFormData };
      if (editTicketPhotoFile) {
        updates.ticketPhotoUrl = await uploadToImageKit(editTicketPhotoFile, `/shippingTickets/${editRequestId}`);
      }

      const requestRef = doc(db, 'shippingSkidRequests', editRequestId);
      await updateDoc(requestRef, updates);

      setSuccess('Request updated successfully');
      setShowEditModal(false);
      setEditRequestId(null);
      setEditTicketPhotoFile(null);
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openVerifyModal = (requestId) => {
    setVerifyRequestId(requestId);
    setVerifyPhotoFile(null);
    setVerifyNote('');
    setShowVerifyModal(true);
  };

  const handleVerifyRequest = async (e) => {
    e.preventDefault();
    if (!verifyRequestId) return;

    if (!verifyPhotoFile || !verifyNote.trim()) {
      setError('Please upload a ticket photo and write a note to verify');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const url = await uploadToImageKit(verifyPhotoFile, `/shippingTickets/${verifyRequestId}/verification`);

      const requestRef = doc(db, 'shippingSkidRequests', verifyRequestId);
      await updateDoc(requestRef, {
        ticketVerified: true,
        ticketVerifiedPhotoUrl: url,
        ticketVerifiedNote: verifyNote,
        ticketVerifiedBy: currentUser.email,
        ticketVerifiedAt: new Date(),
      });

      setSuccess('Ticket verified successfully');
      setShowVerifyModal(false);
      setVerifyRequestId(null);
      setVerifyPhotoFile(null);
      setVerifyNote('');
      fetchRequests();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Error verifying ticket: ' + err.message);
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

  const visibleRequests = sortByDate(
    requests.filter((request) => request.shNumber?.toLowerCase().includes(searchTerm.toLowerCase())),
    sortField
  );

  const renderActionButtons = (request) => (
    <div className="flex flex-wrap gap-1">
      {request.status !== 'Completed' && !request.startedAt && (
        <button
          onClick={() => handleStartRequest(request.id)}
          disabled={submitting}
          className="text-indigo-600 hover:text-indigo-800 font-medium px-2 py-1 rounded border border-indigo-600 hover:bg-indigo-50 transition-colors duration-200 disabled:opacity-50"
        >
          Start
        </button>
      )}
      {request.status !== 'Completed' && request.startedAt && (
        <button
          onClick={() => openEndModal(request.id)}
          className="text-green-600 hover:text-green-800 font-medium px-2 py-1 rounded border border-green-600 hover:bg-green-50 transition-colors duration-200"
        >
          End
        </button>
      )}
      {!canManage && request.status === 'Completed' && !request.ticketVerified && (
        <button
          onClick={() => openVerifyModal(request.id)}
          className="text-purple-600 hover:text-purple-800 font-medium px-2 py-1 rounded border border-purple-600 hover:bg-purple-50 transition-colors duration-200"
        >
          Verify Ticket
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

  const renderCellValue = (request, col) => {
    if (col.key === 'ticketPhotoUrl') {
      return request.ticketPhotoUrl ? (
        <button onClick={() => openImagePreview(request.ticketPhotoUrl)} className="text-blue-600 hover:text-blue-800 underline">
          View
        </button>
      ) : (
        <span className="text-gray-400">-</span>
      );
    }
    if (col.key === 'ticketVerified') {
      return request.ticketVerified ? (
        <button onClick={() => openImagePreview(request.ticketVerifiedPhotoUrl)} className="text-green-600 hover:text-green-800 font-medium underline">
          ✓ Verified
        </button>
      ) : (
        <span className="text-gray-400">-</span>
      );
    }
    if (col.format) return col.format(request[col.key]);
    return request[col.key] || '-';
  };

  const renderSelectField = (label, name, options, values, onChange, required = false) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        name={name}
        value={values[name]}
        onChange={onChange}
        required={required}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="">{required ? `Select ${label}` : 'Not assigned yet'}</option>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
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
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <select
                    value={viewMode}
                    onChange={(e) => setViewMode(e.target.value)}
                    className="px-4 py-2 border border-gray-300 rounded-lg bg-white font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="pickingStaging">Picking and Staging</option>
                    <option value="loading">Loading</option>
                  </select>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by SH Number"
                    className="w-full sm:w-80 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
              ) : visibleRequests.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">
                    {searchTerm ? `No requests found for SH Number "${searchTerm}"` : 'No skid requests yet'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Card list - phones and small tablets */}
                  <div className="md:hidden space-y-4">
                    {visibleRequests.map((request) => (
                      <div key={request.id} className={`rounded-lg border border-gray-200 p-4 ${getRowColor(request)}`}>
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <span className="font-bold text-gray-900 break-words">SH: {request.shNumber}</span>
                          {request.status === 'Completed' ? (
                            <span className="text-green-600 font-medium text-sm whitespace-nowrap">✓ Completed</span>
                          ) : request.startedAt ? (
                            <span className="text-indigo-600 font-medium text-sm whitespace-nowrap">In Progress</span>
                          ) : (
                            <span className="text-yellow-700 font-medium text-sm whitespace-nowrap">Pending</span>
                          )}
                        </div>
                        <dl className="text-sm text-gray-700 space-y-1 mb-3">
                          {columns.slice(1).map((col) => (
                            <div key={col.key} className="flex gap-1">
                              <dt className="font-medium">{col.label}:</dt>
                              <dd className="break-words">{renderCellValue(request, col)}</dd>
                            </div>
                          ))}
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
                    <table className="w-full bg-white border border-gray-200 rounded-lg">
                      <thead className="bg-gray-50">
                        <tr>
                          {columns.map((col) => (
                            <th key={col.key} className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b whitespace-nowrap">
                              {col.label}
                            </th>
                          ))}
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Status</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Remark</th>
                          <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Action</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {visibleRequests.map((request) => (
                          <tr key={request.id} className={`${getRowColor(request)} transition-colors duration-150`}>
                            {columns.map((col) => (
                              <td key={col.key} className="px-3 py-3 text-sm text-gray-600 whitespace-nowrap">
                                {renderCellValue(request, col)}
                              </td>
                            ))}
                            <td className="px-3 py-3 text-sm">
                              {request.status === 'Completed' ? (
                                <span className="text-green-600 font-medium">✓ Completed</span>
                              ) : request.startedAt ? (
                                <span className="text-indigo-600 font-medium">In Progress</span>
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">New Skid Request</h2>
            </div>
            <form onSubmit={handleAddRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">SH Number</label>
                <input
                  type="text"
                  name="shNumber"
                  value={formData.shNumber}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Picking & Staging Date</label>
                <input
                  type="date"
                  name="pickingStagingDate"
                  value={formData.pickingStagingDate}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loading Date</label>
                <input
                  type="date"
                  name="loadingDate"
                  value={formData.loadingDate}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Order Quantity</label>
                <input
                  type="number"
                  name="orderQuantity"
                  min="1"
                  value={formData.orderQuantity}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Skid</label>
                <input
                  type="number"
                  name="estimatedSkid"
                  min="1"
                  value={formData.estimatedSkid}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              {renderSelectField('Method', 'method', METHOD_OPTIONS, formData, handleInputChange, true)}
              {renderSelectField('Picking Driver', 'pickingDriver', PICKING_DRIVER_OPTIONS, formData, handleInputChange)}
              {renderSelectField('Trailer No.', 'trailerNo', TRAILER_OPTIONS, formData, handleInputChange)}
              {renderSelectField('Driver', 'driver', DRIVER_OPTIONS, formData, handleInputChange)}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ticket Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setTicketPhotoFile(e.target.files[0])}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {ticketPhotoFile && (
                  <p className="text-xs text-gray-500 mt-1">Selected: {ticketPhotoFile.name}</p>
                )}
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

      {showEndModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-green-400 to-emerald-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">End Job</h2>
            </div>
            <form onSubmit={handleEndRequest} className="p-6 space-y-4">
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
                    setShowEndModal(false);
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
                  {submitting ? 'Saving...' : 'End & Mark Completed'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-blue-400 to-indigo-400 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">Edit Skid Request</h2>
            </div>
            <form onSubmit={handleEditRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">SH Number</label>
                <input
                  type="text"
                  name="shNumber"
                  value={editFormData.shNumber}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Picking & Staging Date</label>
                <input
                  type="date"
                  name="pickingStagingDate"
                  value={editFormData.pickingStagingDate}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loading Date</label>
                <input
                  type="date"
                  name="loadingDate"
                  value={editFormData.loadingDate}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Order Quantity</label>
                <input
                  type="number"
                  name="orderQuantity"
                  min="1"
                  value={editFormData.orderQuantity}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Estimated Skid</label>
                <input
                  type="number"
                  name="estimatedSkid"
                  min="1"
                  value={editFormData.estimatedSkid}
                  onChange={handleEditInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              {renderSelectField('Method', 'method', METHOD_OPTIONS, editFormData, handleEditInputChange, true)}
              {renderSelectField('Picking Driver', 'pickingDriver', PICKING_DRIVER_OPTIONS, editFormData, handleEditInputChange)}
              {renderSelectField('Trailer No.', 'trailerNo', TRAILER_OPTIONS, editFormData, handleEditInputChange)}
              {renderSelectField('Driver', 'driver', DRIVER_OPTIONS, editFormData, handleEditInputChange)}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ticket Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditTicketPhotoFile(e.target.files[0])}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                {editTicketPhotoFile && (
                  <p className="text-xs text-gray-500 mt-1">New photo selected: {editTicketPhotoFile.name}</p>
                )}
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

      {showVerifyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-500 px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-white">Verify Ticket</h2>
            </div>
            <form onSubmit={handleVerifyRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ticket Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setVerifyPhotoFile(e.target.files[0])}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                {verifyPhotoFile && (
                  <p className="text-xs text-gray-500 mt-1">Selected: {verifyPhotoFile.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Note</label>
                <textarea
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Notes about the ticket"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowVerifyModal(false);
                    setVerifyRequestId(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Uploading...' : 'Submit Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showImagePreview && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="relative max-w-4xl max-h-screen mx-4 p-4">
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
            <img
              src={previewImageUrl}
              alt="Ticket"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              style={{ maxHeight: 'calc(100vh - 2rem)' }}
            />
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
