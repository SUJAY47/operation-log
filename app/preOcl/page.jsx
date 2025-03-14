'use client';

import React, { useRef } from 'react';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
// Import your existing Firebase configuration
import { app } from '../../firebase'; // Update this path

const PreOperationalChecklist = () => {
  const contentRef = useRef(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadSuccess, setUploadSuccess] = React.useState(false);
  const [uploadError, setUploadError] = React.useState(null);
  
  // Get Firebase storage from your existing configuration
  const storage = getStorage(app);

  const generateAndUploadPDF = async () => {
    if (!contentRef.current) return;
    
    setUploading(true);
    setUploadSuccess(false);
    setUploadError(null);
    
    try {
      // Generate canvas from the checklist content
      const canvas = await html2canvas(contentRef.current, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
        logging: false
      });
      
      // Create PDF from canvas
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, '', 'FAST');
      
      // Convert PDF to blob
      const pdfBlob = pdf.output('blob');
      
      // Create a unique filename with date and time
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `pre-operational-checklist-${timestamp}.pdf`;
      
      // Try uploading to a different location or with different path
      // Option 1: Upload to root directory
      const storageRef = ref(storage, `Pre operational check list/${filename}`);
      
      // Upload to Firebase Storage
      await uploadBytes(storageRef, pdfBlob);
      
      // Get the download URL
      const downloadURL = await getDownloadURL(storageRef);
      console.log('File uploaded successfully. Download URL:', downloadURL);
      
      setUploadSuccess(true);
    } catch (error) {
      console.error('Error generating or uploading PDF:', error);
      setUploadError(error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100 p-4 print:p-0 print:bg-white">
      <div className="bg-white w-full max-w-4xl shadow-md print:shadow-none print:max-w-none">
        <div ref={contentRef} className="p-6 print:p-2 print:scale-98">
          
          <h1 className="text-center text-xl font-bold mb-4 print:mb-2">PRE-OPERATIONAL CHECKLIST</h1>
          
          {/* First table */}
          <table className="w-full border-collapse mb-0 text-sm">
            <thead>
              <tr >
                <th className="border border-gray-400 p-1 text-left">Machine No#</th>
                <th className="border border-gray-400 p-1"></th>
                <th className="border border-gray-400 p-1 text-left">Shift</th>
                <th className="border border-gray-400 p-1"></th>
                <th className="border border-gray-400 p-1 text-left">Date</th>
                <th className="border border-gray-400 p-1"></th>
              </tr>
            </thead>
          </table>
          
          {/* Main content as a table for consistent borders */}
          <table className="w-full border-collapse text-sm">
            <tbody>
              {/* Start of production shift header */}
              <tr>
                <td colSpan="2" className="border border-t-0 border-gray-400 p-1 font-bold text-center">
                  START OF EACH PRODUCTION SHIFT:
                </td>
              </tr>
              
              {/* Use Yes, no... row */}
              <tr>
                <td colSpan="2" className="border border-t-0 border-gray-400 p-1">
                  Use Yes, no. If no, stop immediately and inform your supervisor.
                </td>
              </tr>
              
              {/* Line 1 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1 w-4/5">
                  <p className="font-medium">1. Line Personals meet GMP requirements</p>
                  <ul className="list-disc pl-6 print:pl-5 text-sm">
                    <li>No signs of illness, jewelry, nail polish, electronics, personal items, food or drink</li>
                    <li>Clothing is clean and free of dirt and debris</li>
                    <li>Wounds covered, hands washed and sanitized</li>
                    <li>Wearing hair-restraints, beard nets and safety shoes, vest & gloves (necessary)</li>
                  </ul>
                </td>
                <td className="border border-t-0 border-gray-400 p-1 w-1/5"></td>
              </tr>
              
              {/* Line 2 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">2. Equipment, Fillers, tables, and secondary equipment are cleaned and sanitized</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Line 3 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">3. Equipment, fillers, tables, and secondary equipment has been checked and shows no signs of wear or damage</p>
                  <p className="text-sm">If any damage, issue Maintenance Request</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Line 4 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">4. Floors around work area are clear of any unrelated packaging, product, samples</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Line 5 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">5. All glass / brittle plastic (i.e., gauges, dials, eye glasses, magnifying glass) on or near equipment are intact</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Line 6 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">6. All lights are functioning and intact.</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Line 7 */}
              <tr>
                <td className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">7. All documentation for production is available on the line</p>
                </td>
                <td className="border border-t-0 border-gray-400 p-1"></td>
              </tr>
              
              {/* Comments */}
              <tr>
                <td colSpan="2" className="border border-t-0 border-gray-400 p-1">
                  <p className="font-medium">Comments:</p>
                  <div className="h-12 print:h-8"></div>
                </td>
              </tr>
            </tbody>
          </table>
          
          {/* Signature table */}
          <table className="w-full border-collapse text-sm border-t-0">
            <tbody>
              <tr>
                <td className="border border-gray-400 border-t-0 p-1 w-1/3 text-center">
                  <p className="font-medium">Line Leader</p>
                  <p>(Signature)</p>
                </td>
                <td className="border border-gray-400 border-t-0 p-1 w-1/3"></td>
                <td className="border border-gray-400 border-t-0 p-1 w-1/3 text-center">
                  <p className="font-medium">Verified By:</p>
                  <p>(Signature & Date)</p>
                </td>
              </tr>
            </tbody>
          </table>
          
          {/* Footer */}
          <div className="mt-2 text-xs text-gray-500 flex justify-between">
            <div>
              <p>Revision #02</p>
              <p>Effective date: 10 April,2023</p>
              <p>Supersedes: 9 November,2021</p>
            </div>
            <div className="text-right">
              <p>Prepared by: QA</p>
              <p>Document: PE-01</p>
            </div>
          </div>
        </div>
        
        {/* Button and status section - will not show when printing */}
        <div className="p-4 print:hidden">
          <button 
            onClick={generateAndUploadPDF}
            disabled={uploading} 
            className={`mb-4 px-4 py-2 rounded ${uploading ? 'bg-gray-400' : 'bg-blue-500 hover:bg-blue-600'} text-white`}>
            {uploading ? 'Uploading...' : 'Submit & Save as PDF'}
          </button>
          
          {uploadSuccess && (
            <div className="text-green-600 mb-2">
              Checklist was successfully saved to Firebase!
            </div>
          )}
          
          {uploadError && (
            <div className="text-red-600 mb-2">
              Error: {uploadError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PreOperationalChecklist;