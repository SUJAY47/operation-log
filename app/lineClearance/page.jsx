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

export default function LineClearanceChecklist() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('new'); // 'new', 'search'
  const [loading, setLoading] = useState(false);
  const [checklists, setChecklists] = useState([]);
  const [searchMachine, setSearchMachine] = useState('');
  const [searchDateFrom, setSearchDateFrom] = useState('');
  const [searchDateTo, setSearchDateTo] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Form data for new checklist
  const [formData, setFormData] = useState({
    machineNo: '',
    dateOfProduction: new Date().toISOString().split('T')[0],
    workOrderNo: '',
    
    // Before Start of Production
    printedSheetsMatch: '',
    dieInspected: '',
    
    // QA Checklist - Changed to match the print function expectations
    creases: '',
    noCracking: '',
    registrationCorrect: '',
    noOffCut: '',
    nicksCorrect: '',
    noInkScratch: '',
    noStrippingDamage: '',
    
    // Line Clearance and Sanitation
    dieCondition: '',
    totalDieCutSheets: '',
    documentsRemoved: '',
    wasteDiscarded: '',
    dieComponentsRemoved: '',
    equipmentReturned: '',
    floorsSwept: '',
    sanitizationCompleted: '',
    areasClean: '',
    
    comments: '',
    lineLeaderSignature: ''
  });

  useEffect(() => {
    if (activeTab === 'search') {
      fetchAllChecklists();
    }
  }, [activeTab]);

  const fetchAllChecklists = async () => {
    try {
      setLoading(true);
      const checklistQuery = query(
        collection(db, 'lineClearanceChecklists'),
        orderBy('dateOfProduction', 'desc')
      );
      
      const querySnapshot = await getDocs(checklistQuery);
      const checklistData = [];
      
      querySnapshot.forEach((doc) => {
        checklistData.push({
          id: doc.id,
          ...doc.data(),
          dateOfProduction: doc.data().dateOfProduction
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
      printedSheetsMatch: 'yes',
      dieInspected: 'yes',
      creases: 'yes',
      noCracking: 'yes',
      registrationCorrect: 'yes',
      noOffCut: 'yes',
      nicksCorrect: 'yes',
      noInkScratch: 'yes',
      noStrippingDamage: 'yes',
      dieCondition: 'yes',
      totalDieCutSheets: 'yes',
      documentsRemoved: 'yes',
      wasteDiscarded: 'yes',
      dieComponentsRemoved: 'yes',
      equipmentReturned: 'yes',
      floorsSwept: 'yes',
      sanitizationCompleted: 'yes',
      areasClean: 'yes'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const checklistData = {
        ...formData,
        createdAt: new Date(),
        submittedBy: 'current_user'
      };

      await addDoc(collection(db, 'lineClearanceChecklists'), checklistData);
      
      alert('Line Clearance Checklist saved successfully!');
      
      // Reset form
      setFormData({
        machineNo: '',
        dateOfProduction: new Date().toISOString().split('T')[0],
        workOrderNo: '',
        printedSheetsMatch: '',
        dieInspected: '',
        creases: '',
        noCracking: '',
        registrationCorrect: '',
        noOffCut: '',
        nicksCorrect: '',
        noInkScratch: '',
        noStrippingDamage: '',
        dieCondition: '',
        totalDieCutSheets: '',
        documentsRemoved: '',
        wasteDiscarded: '',
        dieComponentsRemoved: '',
        equipmentReturned: '',
        floorsSwept: '',
        sanitizationCompleted: '',
        areasClean: '',
        comments: '',
        lineLeaderSignature: ''
      });
    } catch (err) {
      console.error('Error saving checklist:', err);
      alert('Error saving checklist. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (!searchMachine && !searchDateFrom && !searchDateTo) {
      setSearchResults([]);
      return;
    }

    const filtered = checklists.filter(checklist => {
      let matches = true;
      
      if (searchMachine) {
        matches = matches && checklist.machineNo.toLowerCase().includes(searchMachine.toLowerCase());
      }
      
      if (searchDateFrom) {
        matches = matches && checklist.dateOfProduction >= searchDateFrom;
      }
      
      if (searchDateTo) {
        matches = matches && checklist.dateOfProduction <= searchDateTo;
      }
      
      return matches;
    });
    
    setSearchResults(filtered);
  };

  const handlePrint = (checklist) => {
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
      <title>Line Clearance Checklist</title>
      <style>
        @page {
          size: letter;
          margin: 0.5in;
        }
        body { 
          font-family: Arial, sans-serif; 
          margin: 0; 
          padding: 0;
          font-size: 10px; 
          width: 100%;
          line-height: 1.2;
        }
        .header { 
          text-align: center; 
          font-weight: bold; 
          font-size: 14px; 
          margin-bottom: 15px; 
          border: 2px solid #000;
          padding: 8px;
        }
        
        /* Main Header Table */
        .header-table {
          width: 100%;
          border: 2px solid #000;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        .header-table td {
          border: 1px solid #000;
          padding: 6px;
          font-size: 10px;
          font-weight: bold;
          background-color: #e0e0e0;
        }
        .header-table .input-cell {
          background-color: white;
          font-weight: normal;
        }
        
        /* Section Tables */
        .section-table {
          width: 100%;
          border: 2px solid #000;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        .section-table td {
          border: 1px solid #000;
          padding: 5px;
          font-size: 10px;
          vertical-align: top;
        }
        .section-header {
          background-color: #c0c0c0;
          font-weight: bold;
          text-align: left;
          padding: 6px;
        }
        .instruction-text {
          background-color: #f0f0f0;
          font-style: italic;
          padding: 5px;
          font-size: 9px;
        }
        .question-number {
          width: 8%;
          text-align: left;
          font-weight: bold;
        }
        .question-text {
          width: 77%;
          text-align: left;
        }
        .answer-column {
          width: 15%;
          text-align: center;
          background-color: #f8f8f8;
          font-weight: bold;
        }
        
        /* Comments Table */
        .comments-table {
          width: 100%;
          border: 2px solid #000;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        .comments-table td {
          border: 1px solid #000;
          padding: 5px;
          font-size: 10px;
          vertical-align: top;
        }
        .comments-header {
          background-color: #c0c0c0;
          font-weight: bold;
          padding: 6px;
        }
        .comments-area {
          height: 80px;
          background-color: white;
        }
        
        /* Signature Table */
        .signature-table {
          width: 100%;
          border: 2px solid #000;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        .signature-table td {
          border: 1px solid #000;
          padding: 8px;
          font-size: 10px;
          text-align: center;
          vertical-align: middle;
          height: 60px;
        }
        .signature-label {
          background-color: #c0c0c0;
          font-weight: bold;
        }
        .signature-input {
          background-color: white;
        }
        
        .footer-info { 
          font-size: 8px; 
          margin-top: 10px;
          display: flex;
          justify-content: space-between;
        }
        
        @media print { 
          * {
            box-sizing: border-box;
          }
          html, body { 
            margin: 0; 
            padding: 0;
            height: 100%;
            -webkit-print-color-adjust: exact;
            color-adjust: exact;
          }
          .footer-info {
            position: fixed;
            bottom: 5px;
            width: calc(100% - 40px);
            left: 20px;
            font-size: 8px !important;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">Die-cutting – Line Clearance, Sanitation and QA Checklist</div>
      
      <!-- Header Information Table -->
      <table class="header-table">
        <tr>
          <td style="width: 20%;">Machine No.</td>
          <td class="input-cell" style="width: 30%;">${data.machineNo}</td>
          <td style="width: 25%;">Work order no. ERP#</td>
          <td class="input-cell" style="width: 25%;">${data.workOrderNo}</td>
        </tr>
        <tr>
          <td>Date of Production</td>
          <td class="input-cell" colspan="3">${data.dateOfProduction}</td>
        </tr>
      </table>
      
      <!-- Before Start of Production Table -->
      <table class="section-table">
        <tr>
          <td colspan="4" class="section-header">Before Start of the Production</td>
        </tr>
        <tr>
          <td colspan="4" class="instruction-text">Use Yes=Y, No=N. If no, stop immediately and inform your supervisor or QA.</td>
        </tr>
        <tr>
          <td class="question-number">1.</td>
          <td class="question-text">Do the printed sheets and die being used match the work order?</td>
          <td colspan="2" class="answer-column">${data.printedSheetsMatch === 'yes' ? 'Y' : data.printedSheetsMatch === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">2.</td>
          <td class="question-text">Is the die being used inspected for any damaged or flat cutting knives that might cause fiber dust?</td>
          <td colspan="2" class="answer-column">${data.dieInspected === 'yes' ? 'Y' : data.dieInspected === 'no' ? 'N' : ''}</td>
        </tr>
      </table>
      
      <!-- QA Checklist Table -->
      <table class="section-table">
        <tr>
          <td colspan="3" class="section-header">After completing the production run</td>
          <td class="section-header">QA Checklist</td>
        </tr>
        <tr>
          <td colspan="4" class="instruction-text">The following QA checks must be performed at least once on every skid on every die position throughout the run:</td>
        </tr>
        <tr>
          <td colspan="4" class="instruction-text">Use &quot;√&quot; to confirm once all the below checks performed as per above frequency and found acceptable</td>
        </tr>
        <tr>
          <td class="question-number">1.</td>
          <td class="question-text">Creases- Ensure creases are the correct depth and there are no cut-throughs.</td>
          <td colspan="2" class="answer-column">${data.creases === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">2.</td>
          <td class="question-text">Ensure no Cracking</td>
          <td colspan="2" class="answer-column">${data.noCracking === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">3.</td>
          <td class="question-text">Ensure registration is set correctly</td>
          <td colspan="2" class="answer-column">${data.registrationCorrect === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">4.</td>
          <td class="question-text">No Off Cut</td>
          <td colspan="2" class="answer-column">${data.noOffCut === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">5.</td>
          <td class="question-text">Nicks are correctly spaced and correct size</td>
          <td colspan="2" class="answer-column">${data.nicksCorrect === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">6.</td>
          <td class="question-text">No ink or scratch mark</td>
          <td colspan="2" class="answer-column">${data.noInkScratch === 'yes' ? '√' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">7.</td>
          <td class="question-text">No stripping and blanking damage</td>
          <td colspan="2" class="answer-column">${data.noStrippingDamage === 'yes' ? '√' : ''}</td>
        </tr>
      </table>
      
      <!-- Line Clearance and Sanitation Table -->
      <table class="section-table">
        <tr>
          <td colspan="3" class="section-header">After completing the production run</td>
          <td class="section-header">Line Clearance and Sanitation</td>
        </tr>
        <tr>
          <td colspan="4" class="instruction-text">Use Yes=Y, No=N, NA or notes</td>
        </tr>
        <tr>
          <td class="question-number">1.</td>
          <td class="question-text">Is the condition of the die inspected to confirm it can be used in the next run?</td>
          <td colspan="2" class="answer-column">${data.dieCondition === 'yes' ? 'Y' : data.dieCondition === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">2.</td>
          <td class="question-text">Is the total number of die-cut sheets noted on the die inspection record label?</td>
          <td colspan="2" class="answer-column">${data.totalDieCutSheets === 'yes' ? 'Y' : data.totalDieCutSheets === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">3.</td>
          <td class="question-text">Are all item documents and samples removed from the line?</td>
          <td colspan="2" class="answer-column">${data.documentsRemoved === 'yes' ? 'Y' : data.documentsRemoved === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">4.</td>
          <td class="question-text">Are all make-ready and waste sheets discarded appropriately?</td>
          <td colspan="2" class="answer-column">${data.wasteDiscarded === 'yes' ? 'Y' : data.wasteDiscarded === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">5.</td>
          <td class="question-text">Are die and components removed from the line and placed into their designated location?</td>
          <td colspan="2" class="answer-column">${data.dieComponentsRemoved === 'yes' ? 'Y' : data.dieComponentsRemoved === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">6.</td>
          <td class="question-text">Are all equipment and tools removed from the production line and returned to their designated locations?</td>
          <td colspan="2" class="answer-column">${data.equipmentReturned === 'yes' ? 'Y' : data.equipmentReturned === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">7.</td>
          <td class="question-text">Are floors swept and all brooms, dustpans, and bins returned to their designated locations?</td>
          <td colspan="2" class="answer-column">${data.floorsSwept === 'yes' ? 'Y' : data.floorsSwept === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">8.</td>
          <td class="question-text">Has area and equipment sanitization been completed?</td>
          <td colspan="2" class="answer-column">${data.sanitizationCompleted === 'yes' ? 'Y' : data.sanitizationCompleted === 'no' ? 'N' : ''}</td>
        </tr>
        <tr>
          <td class="question-number">9.</td>
          <td class="question-text">Are all areas visually clean, workstations cleared of clutter, and the line free of previous job materials?</td>
          <td colspan="2" class="answer-column">${data.areasClean === 'yes' ? 'Y' : data.areasClean === 'no' ? 'N' : ''}</td>
        </tr>
      </table>
      
      <!-- Comments Table -->
      <table class="comments-table">
        <tr>
          <td class="comments-header">Comments:</td>
        </tr>
        <tr>
          <td class="comments-area">${data.comments}</td>
        </tr>
      </table>
      
      <!-- Signature Table -->
      <table class="signature-table">
        <tr>
          <td class="signature-label" style="width: 25%;">Line Leader<br>(Signature)</td>
          <td class="signature-input" style="width: 25%;">${data.lineLeaderSignature}</td>
          <td class="signature-label" style="width: 25%;">Verified By:<br>(Signature & Date)</td>
          <td class="signature-input" style="width: 25%;"></td>
        </tr>
      </table>
  
      <div class="footer-info">
        <div class="footer-left">
          <strong>Revision #05</strong><br>
          <strong>Effective date:</strong> 01 November, 2024<br>
          <strong>Supersedes:</strong> 16 October, 2024
        </div>
        <div class="footer-right">
          <strong>Prepared by:</strong> QA<br>
          <strong>Document:</strong> RE-52
        </div>
      </div>
    </body>
    </html>
    `;
  };

  return (
    <>
      <Head>
        <title>Line Clearance Checklist</title>
      </Head>

      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold text-gray-900">Die-cutting – Line Clearance, Sanitation and QA Checklist</h1>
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
                      Machine No.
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
                      Date of Production
                    </label>
                    <input
                      type="date"
                      name="dateOfProduction"
                      value={formData.dateOfProduction}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Work order no. ERP#
                    </label>
                    <input
                      type="text"
                      name="workOrderNo"
                      value={formData.workOrderNo}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                {/* Select All Yes Button */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-2">Quick Fill Option:</h3>
                      <p className="text-sm text-gray-700">Click below to select &quot;Yes&quot; for all checklist items.</p>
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

                {/* Before Start of Production */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 bg-gray-100 p-2 rounded">
                    Before Start of the Production
                  </h3>
                  <p className="text-sm text-gray-600 mb-4 italic">
                    Use Yes=Y, No=N. If no, stop immediately and inform your supervisor or QA.
                  </p>
                  
                  <div className="space-y-4">
                    <div className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <label className="font-medium text-gray-900">
                            1. Do the printed sheets and die being used match the work order?
                          </label>
                        </div>
                        <div className="ml-6 flex items-center space-x-6">
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="printedSheetsMatch"
                              value="yes"
                              checked={formData.printedSheetsMatch === 'yes'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-green-600">Yes</span>
                          </label>
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="printedSheetsMatch"
                              value="no"
                              checked={formData.printedSheetsMatch === 'no'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-red-600">No</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <label className="font-medium text-gray-900">
                            2. Is the die being used inspected for any damaged or flat cutting knives that might cause fiber dust?
                          </label>
                        </div>
                        <div className="ml-6 flex items-center space-x-6">
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="dieInspected"
                              value="yes"
                              checked={formData.dieInspected === 'yes'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-green-600">Yes</span>
                          </label>
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="dieInspected"
                              value="no"
                              checked={formData.dieInspected === 'no'}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300"
                              required
                            />
                            <span className="ml-2 text-sm font-medium text-red-600">No</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* QA Checklist */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 bg-gray-100 p-2 rounded">
                    After completing the production run - QA Checklist
                  </h3>
                  <div className="space-y-2 mb-4">
                    <p className="text-sm text-gray-600 italic">
                      The following QA checks must be performed at least once on every skid on every die position throughout the run:
                    </p>
                    <p className="text-sm text-gray-600 italic">
                      Use &quot;√&quot; to confirm once all the below checks performed as per above frequency and found acceptable
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    {[
                      { id: 'creases', text: '1. Creases- Ensure creases are the correct depth and there are no cut-throughs.' },
                      { id: 'noCracking', text: '2. Ensure no Cracking' },
                      { id: 'registrationCorrect', text: '3. Ensure registration is set correctly' },
                      { id: 'noOffCut', text: '4. No Off Cut' },
                      { id: 'nicksCorrect', text: '5. Nicks are correctly spaced and correct size' },
                      { id: 'noInkScratch', text: '6. No ink or scratch mark' },
                      { id: 'noStrippingDamage', text: '7. No stripping and blanking damage' }
                    ].map((item) => (
                      <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <label className="font-medium text-gray-900">
                              {item.text}
                            </label>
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
                </div>

                {/* Line Clearance and Sanitation */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 bg-gray-100 p-2 rounded">
                    After completing the production run - Line Clearance and Sanitation
                  </h3>
                  <p className="text-sm text-gray-600 mb-4 italic">
                    Use Yes=Y, No=N, NA or notes
                  </p>
                  
                  <div className="space-y-4">
                    {[
                      { id: 'dieCondition', text: '1. Is the condition of the die inspected to confirm it can be used in the next run?' },
                      { id: 'totalDieCutSheets', text: '2. Is the total number of die-cut sheets noted on the die inspection record label?' },
                      { id: 'documentsRemoved', text: '3. Are all item documents and samples removed from the line?' },
                      { id: 'wasteDiscarded', text: '4. Are all make-ready and waste sheets discarded appropriately?' },
                      { id: 'dieComponentsRemoved', text: '5. Are die and components removed from the line and placed into their designated location?' },
                      { id: 'equipmentReturned', text: '6. Are all equipment and tools removed from the production line and returned to their designated locations?' },
                      { id: 'floorsSwept', text: '7. Are floors swept and all brooms, dustpans, and bins returned to their designated locations?' },
                      { id: 'sanitizationCompleted', text: '8. Has area and equipment sanitization been completed?' },
                      { id: 'areasClean', text: '9. Are all areas visually clean, workstations cleared of clutter, and the line free of previous job materials?' }
                    ].map((item) => (
                      <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <label className="font-medium text-gray-900">
                              {item.text}
                            </label>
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

                {/* Signature */}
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
                            Machine: {checklist.machineNo} | Work Order: {checklist.workOrderNo}
                          </h4>
                          <p className="text-sm text-gray-600">Date: {checklist.dateOfProduction}</p>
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