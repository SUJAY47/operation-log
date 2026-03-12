"use client";
import { useState } from "react";
import { collection, doc, query, getDocs, collectionGroup, orderBy, limit } from "firebase/firestore";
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
  const [remarks, setRemarks] = useState("");
  const [notes, setNotes] = useState("");

  // ← NEW states for last 20 logs
  const [lastLogs, setLastLogs] = useState([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [showLastLogs, setShowLastLogs] = useState(false);

  // ← NEW: Fetch last 20 logs across all dies
  const fetchLastLogs = async () => {
    setIsLoadingLogs(true);
    setShowLastLogs(false);
    try {
      // No orderBy - fetch all and sort client side to avoid index issues
      const q = query(
        collectionGroup(db, "versions"),
        // limit(100) // fetch more, then we'll take latest 20 after sorting
      );
      const querySnapshot = await getDocs(q);
  
      const logs = [];
      querySnapshot.forEach((doc) => {
        logs.push({ id: doc.id, ...doc.data() });
      });
  
      // Sort by dateData fields
      const sorted = logs.sort((a, b) => {
        const dateA = new Date(a.dateData.year, a.dateData.month - 1, a.dateData.day);
        const dateB = new Date(b.dateData.year, b.dateData.month - 1, b.dateData.day);
        return dateB - dateA; // latest first
      }).slice(0, 30); // take only latest 20
  
      setLastLogs(sorted);
      setShowLastLogs(true);
    } catch (error) {
      console.error("Error fetching last logs:", error);
    } finally {
      setIsLoadingLogs(false);
    }
  };
  const handleFetchVersions = async () => {
    if (!dieNum) return;
    setIsLoading(true);
    setSelectedVersion("");
    setSelectedVersionData([]);
    setDieCompany("");
    setManufacturingDate("");
    setRemarks("");
    setNotes("");
    
    const versionsData = await fetchDieVersions(dieNum);
    const sortedData = versionsData.sort((a, b) => parseInt(a.dieVer) - parseInt(b.dieVer));
    setAllData(sortedData);
    
    const unique = [...new Set(sortedData.map(item => item.dieVer))];
    setUniqueVersions(unique);
    setIsLoading(false);
  };

  const handleVersionChange = (e) => {
    const version = e.target.value;
    setSelectedVersion(version);
    
    const filteredData = allData
      .filter(item => item.dieVer === version)
      .sort((a, b) => {
        const timeA = a.timestamp instanceof Date ? a.timestamp : a.timestamp.toDate();
        const timeB = b.timestamp instanceof Date ? b.timestamp : b.timestamp.toDate();
        return timeA - timeB;
      });
    setSelectedVersionData(filteredData);
    
    if (filteredData.length > 0) {
      const firstEntry = filteredData[0];
      if (firstEntry.dieCompany && firstEntry.manufacturingDate) {
        setDieCompany(firstEntry.dieCompany);
        setManufacturingDate(firstEntry.manufacturingDate);
        setRemarks(firstEntry.remarks || "Not Available");
      } else {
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
      const latestEntry = filteredData[filteredData.length - 1];
      setNotes(latestEntry.notes || "No notes available");
    } else {
      setDieCompany("Not Available");
      setManufacturingDate("Not Available");
      setRemarks("Not Available");
      setNotes("No notes available");
    }
  };

  const calculateTotalSheets = () => {
    return selectedVersionData.reduce((total, detail) => {
      return total + (Number(detail.noOfsheets) || 0);
    }, 0);
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "N/A";
    const date = timestamp instanceof Date ? timestamp : timestamp.toDate();
    return date.toLocaleString();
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
                } text-white font-semibold rounded-lg whitespace-nowrap`}
              >
                {isLoading ? "Fetching..." : "Fetch Versions"}
              </button>

              {/* ← NEW: View Last 20 Logs button */}
              <button
                onClick={fetchLastLogs}
                disabled={isLoadingLogs}
                className={`px-6 py-2 ${
                  isLoadingLogs ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"
                } text-white font-semibold rounded-lg whitespace-nowrap`}
              >
                {isLoadingLogs ? "Loading..." : "View Last Logs"}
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
                <option value="" disabled>Select a version</option>
                {uniqueVersions.map((version) => (
                  <option key={version} value={version}>
                    Version {version}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* ← NEW: Last 20 Logs Table */}
        {showLastLogs && (
          <div className="mt-6 mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-800">View lastLogs</h2>
              <button
                onClick={() => setShowLastLogs(false)}
                className="text-sm text-gray-500 hover:text-red-500 underline"
              >
                Hide
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200 rounded-lg overflow-hidden">
                <thead className="bg-green-50">
                  <tr>
                    {["Die No", "Version", "Operator", "Machine", "Die Status", "No of Sheets", "Notes", "Date & Time"].map((h) => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {lastLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-700">{log.dieNum}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{log.dieVer}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{log.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{log.machineNo}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          log.dieStatus?.toLowerCase() === "yes"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}>
                          {log.dieStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{log.noOfsheets}</td>
                      <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">{log.notes || "—"}</td>
                      <td className="px-6 py-4 text-sm text-gray-700 whitespace-nowrap">{formatTimestamp(log.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Existing: Display Selected Version Data in Table */}
        {selectedVersionData.length > 0 && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Die Details</h2>
            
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
                    {["Die Number", "Die Version", "Is the die good for next run", "GD Number", "Machine Number", "Operator Name", "No of Sheets", "Date and time", "Notes"].map((h) => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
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
                      <td className="px-6 py-4 text-sm text-gray-700">{formatTimestamp(detail.timestamp)}</td>
                      <td className="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">{detail.notes || "No notes"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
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