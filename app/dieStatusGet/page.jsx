"use client";
import { useState } from "react";
import { collection, doc, query, getDocs } from "firebase/firestore";
import { db } from "../../firebase";

const fetchDieVersions = async (dieNum) => {
  try {
    const mainCollectionRef = doc(db, "Diestatus collection main", dieNum);
    const versionsCollectionRef = collection(mainCollectionRef, "versions");
    const q = query(versionsCollectionRef);
    const querySnapshot = await getDocs(q);
    
    const versionsData = [];
    querySnapshot.forEach((doc) => {
      versionsData.push({ id: doc.id, ...doc.data() });
    });
    
    return versionsData;
  } catch (error) {
    console.error("Error fetching versions: ", error);
    return [];
  }
};

const LineClearance = () => {
  const [dieNum, setDienum] = useState("");
  const [allData, setAllData] = useState([]);
  const [uniqueVersions, setUniqueVersions] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState("");
  const [selectedVersionData, setSelectedVersionData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [dieCompany, setDieCompany] = useState("");
  const [manufacturingDate, setManufacturingDate] = useState("");
  const [remarks, setRemarks] = useState(""); // State for remarks (for new dies)
  const [notes, setNotes] = useState(""); // New state for general notes

  const handleFetchVersions = async () => {
    if (!dieNum) return;
    
    setIsLoading(true);
    setSelectedVersion("");
    setSelectedVersionData([]);
    setDieCompany("");
    setManufacturingDate("");
    setRemarks(""); // Reset remarks
    setNotes(""); // Reset notes
    
    const versionsData = await fetchDieVersions(dieNum);
    // Sort all data by dieVer in ascending order initially
    const sortedData = versionsData.sort((a, b) => 
      parseInt(a.dieVer) - parseInt(b.dieVer)
    );
    setAllData(sortedData);
    
    // Extract unique versions
    const unique = [...new Set(sortedData.map(item => item.dieVer))];
    setUniqueVersions(unique);
    
    setIsLoading(false);
  };

  const handleVersionChange = (e) => {
    const version = e.target.value;
    setSelectedVersion(version);
    
    // Filter all data for the selected version and sort by timestamp
    const filteredData = allData
      .filter(item => item.dieVer === version)
      .sort((a, b) => {
        // Assuming timestamp is a Firestore Timestamp or Date object
        const timeA = a.timestamp instanceof Date ? a.timestamp : a.timestamp.toDate();
        const timeB = b.timestamp instanceof Date ? b.timestamp : b.timestamp.toDate();
        return timeA - timeB; // Ascending order
      });
    setSelectedVersionData(filteredData);
    
    // Get die company, manufacturing date, remarks, and notes from the first item in the SELECTED version
    if (filteredData.length > 0) {
      // Get the first entry of the selected version (earliest timestamp)
      const firstEntry = filteredData[0];
      
      // Check if it has company, date info, remarks, and notes
      if (firstEntry.dieCompany && firstEntry.manufacturingDate) {
        setDieCompany(firstEntry.dieCompany);
        setManufacturingDate(firstEntry.manufacturingDate);
        // Set remarks if available, otherwise "Not Available"
        setRemarks(firstEntry.remarks || "Not Available");
      } else {
        // If first entry doesn't have info, try to find any entry that does
        const dieInfoEntry = filteredData.find(item => item.dieCompany && item.manufacturingDate);
        
        if (dieInfoEntry) {
          setDieCompany(dieInfoEntry.dieCompany);
          setManufacturingDate(dieInfoEntry.manufacturingDate);
          setRemarks(dieInfoEntry.remarks || "Not Available");
        } else {
          setDieCompany("Not Available");
          setManufacturingDate("Not Available");
          setRemarks("Not Available");
        }
      }
      
      // Set the latest notes (from the most recent entry)
      const latestEntry = filteredData[filteredData.length - 1];
      setNotes(latestEntry.notes || "No notes available");
    } else {
      setDieCompany("Not Available");
      setManufacturingDate("Not Available");
      setRemarks("Not Available");
      setNotes("No notes available");
    }
  };

  const formatDate = (dateData) => {
    if (!dateData) return "N/A";
    const { day, month, year } = dateData;
    return `${day}/${month}/${year}`;
  };

  const calculateTotalSheets = () => {
    return selectedVersionData.reduce((total, detail) => {
      return total + (Number(detail.noOfsheets) || 0);
    }, 0);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10">
      <div className="w-full max-w-6xl bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Fetch Die Details
        </h1>
        
        {/* Search Section */}
        <div className="mb-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="dienum">
              Die Number
            </label>
            <div className="flex gap-4">
              <input
                type="text"
                id="dienum"
                value={dieNum}
                onChange={(e) => setDienum(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter Die Number"
                required
              />
              <button
                onClick={handleFetchVersions}
                disabled={isLoading}
                className={`px-6 py-2 ${
                  isLoading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
                } text-white font-semibold rounded-lg`}
              >
                {isLoading ? "Fetching..." : "Fetch Versions"}
              </button>
            </div>
          </div>

          {/* Version Selection */}
          {uniqueVersions.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="versionSelect">
                Select Version
              </label>
              <select
                id="versionSelect"
                value={selectedVersion}
                onChange={handleVersionChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="" disabled>
                  Select a version
                </option>
                {uniqueVersions.map((version) => (
                  <option key={version} value={version}>
                    Version {version}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Display Selected Version Data in Table */}
        {selectedVersionData.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Die Details</h2>
            
            {/* Die Company, Manufacturing Date, and Remarks Information */}
            <div className="bg-blue-50 p-4 mb-4 rounded-lg border border-blue-200">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div>
                  <span className="text-sm font-medium text-gray-700">Die Manufacturer:</span>
                  <span className="ml-2 text-sm font-bold text-gray-900">{dieCompany}</span>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">Manufacturing Date:</span>
                  <span className="ml-2 text-sm font-bold text-gray-900">{manufacturingDate}</span>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">Remarks:</span>
                  <span className="ml-2 text-sm font-bold text-gray-900">{remarks}</span>
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Die Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Die Version
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Is the die good<br/> for next run
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      GD Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Machine Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Operator Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      No of Sheets
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date and time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {selectedVersionData.map((detail) => (
                    <tr key={detail.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.dieNum}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.dieVer}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.dieStatus}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.gdnum}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.machineNo}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.noOfsheets}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {detail.timestamp instanceof Date 
                          ? detail.timestamp.toLocaleString() 
                          : detail.timestamp.toDate().toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">
                        {detail.notes || "No notes"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {/* Total Sheets at bottom left with enhanced styling */}
              <div className="mt-4 mb-2 inline-block bg-yellow-100 border-l-4 border-yellow-500 rounded-md px-4 py-2 shadow-sm">
                <div className="flex items-center">
                  <span className="text-base font-semibold text-gray-800">Total Sheets:</span>
                  <span className="ml-2 text-lg font-bold text-blue-700">{calculateTotalSheets()}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LineClearance;