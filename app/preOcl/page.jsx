'use client'
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  where,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  PrinterIcon,
  PlusIcon,
  SearchIcon,
  CalendarIcon,
  DocumentTextIcon
} from '@heroicons/react/solid';

export default function PreOperationalChecklist() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('new'); // 'new', 'search', 'print'
  const [loading, setLoading] = useState(false);
  const [checklists, setChecklists] = useState([]);
  const [searchMachine, setSearchMachine] = useState('');
  const [searchDateFrom, setSearchDateFrom] = useState('');
  const [searchDateTo, setSearchDateTo] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Form data for new checklist
  const [formData, setFormData] = useState({
    machineNo: '',
    shift: '',
    date: new Date().toISOString().split('T')[0], // Today's date
    linePersonnelCheck: '',
    equipmentCleaned: '',
    equipmentChecked: '',
    floorsCleared: '',
    glassIntact: '',
    lightsWorking: '',
    documentationAvailable: '',
    comments: '',
    lineLeaderSignature: '',
    verifiedBy: '',
    verifiedDate: ''
  });

  // Checklist items definition
  const checklistItems = [
    {
      id: 'linePersonnelCheck',
      text: '1. Line Personals meet GMP requirements',
      subItems: [
        'No signs of illness, jewelry, nail polish, electronics, personal items, food or drink',
        'Clothing is clean and free of dirt and debris',
        'Wounds covered, hands washed and sanitized',
        'Wearing hair-restraints, beard nets and safety shoes, vest & gloves (necessary)'
      ]
    },
    {
      id: 'equipmentCleaned',
      text: '2. Equipment, Fillers, tables, and secondary equipment are cleaned and sanitized'
    },
    {
      id: 'equipmentChecked',
      text: '3. Equipment, fillers, tables, and secondary equipment has been checked and shows no signs of wear or damage',
      subText: 'If any damage, issue Maintenance Request'
    },
    {
      id: 'floorsCleared',
      text: '4. Floors around work area are clear of any unrelated packaging, product, samples'
    },
    {
      id: 'glassIntact',
      text: '5. All glass / brittle plastic (i.e., gauges, dials, eye glasses, magnifying glass) on or near equipment are intact'
    },
    {
      id: 'lightsWorking',
      text: '6. All lights are functioning and intact.'
    },
    {
      id: 'documentationAvailable',
      text: '7. All documentation for production is available on the line'
    }
  ];

  useEffect(() => {
    if (activeTab === 'search') {
      fetchAllChecklists();
    }
  }, [activeTab]);

  const fetchAllChecklists = async () => {
    try {
      setLoading(true);
      const checklistQuery = query(
        collection(db, 'preOpChecklists'),
        orderBy('date', 'desc')
      );
      
      const querySnapshot = await getDocs(checklistQuery);
      const checklistData = [];
      
      querySnapshot.forEach((doc) => {
        checklistData.push({
          id: doc.id,
          ...doc.data(),
          date: doc.data().date // Keep as string for display
        });
      });
      
      setChecklists(checklistData);
    } catch (err) {
      console.error('Error fetching checklists:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSelectAllYes = () => {
    setFormData({
      ...formData,
      linePersonnelCheck: 'yes',
      equipmentCleaned: 'yes',
      equipmentChecked: 'yes',
      floorsCleared: 'yes',
      glassIntact: 'yes',
      lightsWorking: 'yes',
      documentationAvailable: 'yes'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const checklistData = {
        ...formData,
        createdAt: new Date(),
        submittedBy: 'current_user', // Replace with actual user
        verifiedDate: formData.verifiedDate || new Date().toISOString().split('T')[0]
      };

      await addDoc(collection(db, 'preOpChecklists'), checklistData);
      
      alert('Pre-Operational Checklist saved successfully!');
      
      // Reset form
      setFormData({
        machineNo: '',
        shift: '',
        date: new Date().toISOString().split('T')[0],
        linePersonnelCheck: '',
        equipmentCleaned: '',
        equipmentChecked: '',
        floorsCleared: '',
        glassIntact: '',
        lightsWorking: '',
        documentationAvailable: '',
        comments: '',
        lineLeaderSignature: '',
        verifiedBy: '',
        verifiedDate: ''
      });
    } catch (err) {
      console.error('Error saving checklist:', err);
      alert('Error saving checklist. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    // If no search criteria provided, show message
    if (!searchMachine && !searchDateFrom && !searchDateTo) {
      setSearchResults([]);
      return;
    }

    // Filter checklists based on search criteria
    const filtered = checklists.filter(checklist => {
      let matches = true;
      
      // Filter by machine name
      if (searchMachine) {
        matches = matches && checklist.machineNo.toLowerCase().includes(searchMachine.toLowerCase());
      }
      
      // Filter by date range
      if (searchDateFrom) {
        matches = matches && checklist.date >= searchDateFrom;
      }
      
      if (searchDateTo) {
        matches = matches && checklist.date <= searchDateTo;
      }
      
      return matches;
    });
    
    setSearchResults(filtered);
  };

  const handlePrint = (checklist) => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(generatePrintHTML(checklist));
    printWindow.document.close();
    printWindow.print();
  };

  const generatePrintHTML = (data) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Pre-Operational Checklist</title>
      <style>
        @page {
          size: letter;
          margin: 0.5in;
        }
        body { 
          font-family: Arial, sans-serif; 
          margin: 0; 
          padding: 0;
          font-size: 11px; 
          height: 100vh;
          width: 100%;
        }
        .header { 
          text-align: center; 
          font-weight: bold; 
          font-size: 16px; 
          margin-bottom: 10px; 
          height: auto;
        }
        .main-table { 
          width: 100%; 
          border-collapse: collapse; 
          height: auto;
          min-height: 600px;
          table-layout: fixed;
        }
        .main-table td, .main-table th { 
          border: 1px solid #000; 
          padding: 8px; 
          vertical-align: top; 
          word-wrap: break-word;
        }
        .header-row { 
          background-color: #f0f0f0; 
          font-weight: bold; 
          text-align: center; 
          height: 8%;
        }
        .instruction-row { 
          font-weight: bold; 
          padding: 10px; 
          height: 8%;
        }
        .question-text { 
          padding: 10px; 
          font-weight: normal; 
          height: 12%;
        }
        .question-1 {
          height: 15%; /* Extra space for question 1 with sub-items */
        }
        .sub-items { 
          margin-left: 10px; 
          margin-top: 5px; 
          font-size: 10px; 
          line-height: 1.4; 
        }
        .comments-label { 
          font-weight: bold; 
          padding: 8px; 
          height: 5%;
        }
        .comments-area { 
          height: 15%; 
          padding: 10px; 
          vertical-align: top;
        }
        .signature-row { 
          height: 15%; 
          text-align: center; 
          font-weight: bold; 
          vertical-align: middle;
          padding: 12px;
        }
        .footer-info { 
          font-size: 9px; 
          height: 5%;
          margin-top: 5px;
        }
        .footer-left { 
          float: left; 
        }
        .footer-right { 
          float: right; 
        }
        .clear { 
          clear: both; 
        }
        @media print { 
          * {
            box-sizing: border-box;
          }
          html, body { 
            margin: 0; 
            padding: 0;
            height: 100%;
            font-size: 10px;
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
          .header {
            height: 30px !important;
            margin-bottom: 5px !important;
            font-size: 14px !important;
          }
          .main-table {
            height: 70vh !important;
            page-break-inside: avoid;
            table-layout: fixed !important;
          }
          .header-row { 
            height: 30px !important;
          }
          .instruction-row { 
            height: 35px !important;
            font-size: 10px !important;
          }
          .question-text { 
            height: 35px !important;
            font-size: 10px !important;
            padding: 4px !important;
          }
          .question-1 {
            height: 50px !important;
          }
          .sub-items {
            font-size: 9px !important;
            line-height: 1.2 !important;
            margin-top: 2px !important;
          }
          .comments-label { 
            height: 20px !important;
            font-size: 10px !important;
          }
          .comments-area { 
            height: 45px !important;
            font-size: 10px !important;
          }
          .signature-row { 
            height: 55px !important;
            font-size: 10px !important;
          }
          .footer-info {
            height: 30px !important;
            position: fixed;
            bottom: 5px;
            width: calc(100% - 20px);
            left: 10px;
            font-size: 8px !important;
            margin-top: 20px !important;
          }
          @page {
            size: letter;
            margin: 0.4in;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">PRE-OPERATIONAL CHECKLIST</div>
      
      <table class="main-table">
        <!-- Header Information -->
        <tr class="header-row">
          <td style="width: 15%;">Machine No#</td>
          <td style="width: 25%;">${data.machineNo}</td>
          <td style="width: 10%;">Shift</td>
          <td style="width: 25%;">${data.shift}</td>
          <td style="width: 10%;">Date</td>
          <td style="width: 15%;">${data.date}</td>
        </tr>
        
        <!-- Instruction Row -->
        <tr>
          <td colspan="6" class="instruction-row">
            <strong>START OF EACH PRODUCTION SHIFT:</strong><br>
            Use Yes, no. If no, stop immediately and inform your supervisor.
          </td>
        </tr>
        
        <!-- Question 1 -->
        <tr>
          <td colspan="5" class="question-text question-1">
            <strong>1. Line Personals meet GMP requirements</strong>
            <div class="sub-items">
              • No signs of illness, jewelry, nail polish, electronics, personal items, food or drink<br>
              • Clothing is clean and free of dirt and debris<br>
              • Wounds covered, hands washed and sanitized<br>
              • Wearing hair-restraints, beard nets and safety shoes, vest & gloves (necessary)
            </div>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.linePersonnelCheck === 'yes' ? 'YES' : data.linePersonnelCheck === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 2 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>2. Equipment, Fillers, tables, and secondary equipment are cleaned and sanitized</strong>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.equipmentCleaned === 'yes' ? 'YES' : data.equipmentCleaned === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 3 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>3. Equipment, fillers, tables, and secondary equipment has been checked and shows no signs of wear or damage</strong><br>
            <span style="font-style: italic; margin-left: 20px;">If any damage, issue Maintenance Request</span>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.equipmentChecked === 'yes' ? 'YES' : data.equipmentChecked === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 4 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>4. Floors around work area are clear of any unrelated packaging, product, samples</strong>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.floorsCleared === 'yes' ? 'YES' : data.floorsCleared === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 5 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>5. All glass / brittle plastic (i.e., gauges, dials, eye glasses, magnifying glass) on or near equipment are intact</strong>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.glassIntact === 'yes' ? 'YES' : data.glassIntact === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 6 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>6. All lights are functioning and intact.</strong>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.lightsWorking === 'yes' ? 'YES' : data.lightsWorking === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Question 7 -->
        <tr>
          <td colspan="5" class="question-text">
            <strong>7. All documentation for production is available on the line</strong>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 14px;">${data.documentationAvailable === 'yes' ? 'YES' : data.documentationAvailable === 'no' ? 'NO' : ''}</td>
        </tr>
        
        <!-- Comments -->
        <tr>
          <td colspan="6" class="comments-label">Comments:</td>
        </tr>
        <tr>
          <td colspan="6" class="comments-area">${data.comments}</td>
        </tr>
        
        <!-- Signatures -->
        <tr class="signature-row">
          <td colspan="1" style="width: 20%;">
            <strong>Line Leader<br>(Signature)</strong>
          </td>
          <td colspan="2" style="width: 30%;">
            ${data.lineLeaderSignature}
          </td>
          <td colspan="2" style="width: 35%;">
            <strong>Verified By:<br>(Signature & Date)</strong>
          </td>
          <td colspan="1" style="width: 15%;"></td>
        </tr>
      </table>

      <div class="footer-info">
        <div class="footer-left">
          <strong>Revision #02</strong><br>
          <strong>Effective date:</strong> 10 April 2023<br>
          <strong>Supersedes:</strong> 9 November 2021
        </div>
        <div class="footer-right">
          <strong>Prepared by:</strong> QA<br>
          <strong>Document:</strong> RE-01
        </div>
        <div class="clear"></div>
      </div>
    </body>
    </html>
    `;
  };

  return (
    <>
      <Head>
        <title>Pre-Operational Checklist</title>
      </Head>

      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold text-gray-900">Pre-Operational Checklist</h1>
              <Link href="/loggedIn">
                <button className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition duration-300">
                  Back to Home
                </button>
              </Link>
            </div>

            {/* Tab Navigation */}
            <div className="mt-6 border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => setActiveTab('new')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'new'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <PlusIcon className="h-5 w-5 inline mr-2" />
                  New Checklist
                </button>
                <button
                  onClick={() => setActiveTab('search')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'search'
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <SearchIcon className="h-5 w-5 inline mr-2" />
                  Search & Print
                </button>
              </nav>
            </div>
          </div>

          {/* New Checklist Tab */}
          {activeTab === 'new' && (
            <div className="bg-white rounded-lg shadow-md p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Header Information */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Machine No#
                    </label>
                    <input
                      type="text"
                      name="machineNo"
                      value={formData.machineNo}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Shift
                    </label>
                    <select
                      name="shift"
                      value={formData.shift}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    >
                      <option value="">Select Shift</option>
                      <option value="Day Shift">Day Shift</option>
                      <option value="Night Shift">Night Shift</option>
                      <option value="Morning Shift">Morning Shift</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                {/* Instruction */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">START OF EACH PRODUCTION SHIFT:</h3>
                      <p className="text-sm text-gray-700">Use Yes, no. If no, stop immediately and inform your supervisor.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSelectAllYes}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition duration-300 text-sm font-medium"
                    >
                      Select Yes for All
                    </button>
                  </div>
                </div>

                {/* Checklist Items */}
                <div className="space-y-4">
                  {checklistItems.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <label className="font-medium text-gray-900">
                            {item.text}
                          </label>
                          {item.subItems && (
                            <ul className="mt-2 text-sm text-gray-600 list-disc list-inside space-y-1">
                              {item.subItems.map((subItem, index) => (
                                <li key={index}>{subItem}</li>
                              ))}
                            </ul>
                          )}
                          {item.subText && (
                            <p className="mt-1 text-sm italic text-gray-600">{item.subText}</p>
                          )}
                        </div>
                        <div className="ml-6 flex items-center space-x-6">
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name={item.id}
                              value="yes"
                              checked={formData[item.id] === 'yes'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-green-600">Yes</span>
                          </label>
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name={item.id}
                              value="no"
                              checked={formData[item.id] === 'no'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-red-600">No</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Comments */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Comments:
                  </label>
                  <textarea
                    name="comments"
                    value={formData.comments}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Enter any additional comments..."
                  />
                </div>

                {/* Signatures */}
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Line Leader Signature
                    </label>
                    <input
                      type="text"
                      name="lineLeaderSignature"
                      value={formData.lineLeaderSignature}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Line Leader Name"
                      required
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition duration-300 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Checklist'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Search & Print Tab */}
          {activeTab === 'search' && (
            <div className="bg-white rounded-lg shadow-md p-6">
              {/* Search Section */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Search Checklists</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Machine Name
                    </label>
                    <input
                      type="text"
                      value={searchMachine}
                      onChange={(e) => setSearchMachine(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Enter machine name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date From
                    </label>
                    <input
                      type="date"
                      value={searchDateFrom}
                      onChange={(e) => setSearchDateFrom(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date To
                    </label>
                    <input
                      type="date"
                      value={searchDateTo}
                      onChange={(e) => setSearchDateTo(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <button
                    onClick={handleSearch}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition duration-300 flex items-center"
                  >
                    <SearchIcon className="h-5 w-5 mr-2" />
                    Search Checklists
                  </button>
                </div>
              </div>

              {/* Search Results */}
              {searchResults.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Search Results ({searchResults.length} found)</h3>
                  {searchResults.map((checklist) => (
                    <div key={checklist.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            Machine: {checklist.machineNo} | Shift: {checklist.shift}
                          </h4>
                          <p className="text-sm text-gray-600">Date: {checklist.date}</p>
                          <p className="text-sm text-gray-600">Line Leader: {checklist.lineLeaderSignature}</p>
                        </div>
                        <button
                          onClick={() => handlePrint(checklist)}
                          className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition duration-300"
                        >
                          <PrinterIcon className="h-5 w-5 mr-2" />
                          Print
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (searchMachine || searchDateFrom || searchDateTo) ? (
                <div className="text-center py-8">
                  <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Results Found</h3>
                  <p className="text-gray-500">No checklists match your search criteria. Try adjusting your filters.</p>
                </div>
              ) : (
                <div className="text-center py-12">
                  <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">Search for Checklists</h3>
                  <p className="text-gray-500">Enter search criteria above to find and print checklists.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}