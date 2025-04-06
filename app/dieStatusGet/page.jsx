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

  const handleFetchVersions = async () => {
    if (!dieNum) return;
    
    setIsLoading(true);
    setSelectedVersion("");
    setSelectedVersionData([]);
    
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
      <div className="w-full max-w-4xl bg-white rounded-lg shadow-lg p-8">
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
                      Die Status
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
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Timestamp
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
                        {formatDate(detail.dateData)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {detail.timestamp instanceof Date 
                          ? detail.timestamp.toLocaleString() 
                          : detail.timestamp.toDate().toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-100 font-medium">
                    <td colSpan="6" className="px-6 py-4 text-sm text-right text-gray-800 font-bold">
                      Total Sheets:
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800 font-bold">
                      {calculateTotalSheets()}
                    </td>
                    <td className="px-6 py-4"></td>
                    <td className="px-6 py-4"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LineClearance;