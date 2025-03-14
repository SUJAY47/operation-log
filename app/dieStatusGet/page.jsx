"use client";
import { useState } from "react";
import { collection, doc, query, getDocs } from "firebase/firestore";
import { db } from "../../firebase";

// Define the fetchDieDetails function outside the component
const fetchDieDetails = async (dieNum) => {
  try {
    // Reference the main collection
    const mainCollectionRef = doc(db, "Diestatus collection", "Die number");

    // Reference the dieNum subcollection under "Die number"
    const dieNumCollectionRef = collection(mainCollectionRef, dieNum);

    // Query the dieNum collection
    const q = query(dieNumCollectionRef);

    // Execute the query
    const querySnapshot = await getDocs(q);

    // Array to hold the fetched documents
    const dieDetails = [];

    // Loop through the documents and add them to the array
    querySnapshot.forEach((doc) => {
      dieDetails.push({ id: doc.id, ...doc.data() });
    });

    return dieDetails;
  } catch (error) {
    console.error("Error fetching documents: ", error);
    return [];
  }
};

const LineClearance = () => {
  const [dieNum, setDienum] = useState("");
  const [dieDetails, setDieDetails] = useState([]);

  const handleFetchDetails = async () => {
    if (dieNum) {
      const details = await fetchDieDetails(dieNum); // Call the fetchDieDetails function
      setDieDetails(details);
    }
  };

  // Helper function to format the date
  const formatDate = (dateData) => {
    if (!dateData) return "N/A";
    const { day, month, year } = dateData;
    return `${day}/${month}/${year}`;
  };

  // Calculate the sum of noOfsheets
  const calculateTotalSheets = () => {
    return dieDetails.reduce((total, detail) => {
      // Convert to number and add to total, handling non-numeric values
      const sheets = Number(detail.noOfsheets) || 0;
      return total + sheets;
    }, 0);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10">
      <div className="w-full max-w-4xl bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Fetch Die Details
        </h1>
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="dienum">
            Die Number
          </label>
          <div className="flex gap-4">
            <input
              type="text"
              id="dienum"
              value={dieNum}
              onChange={(e) => setDienum(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter Die Number"
              required
            />
            <button
              onClick={handleFetchDetails}
              className="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Fetch Details
            </button>
          </div>
        </div>

        {/* Display the fetched details in a table */}
        {dieDetails.length > 0 && (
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {dieDetails.map((detail) => (
                    <tr key={detail.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.dieNum}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.dieStatus}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.gdnum}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.machineNo}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{detail.noOfsheets}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {formatDate(detail.dateData)}
                      </td>
                    </tr>
                  ))}
                  {/* Sum row at the bottom */}
                  <tr className="bg-gray-100 font-medium">
                    <td colSpan="5" className="px-6 py-4 text-sm text-right text-gray-800 font-bold">
                      Total Sheets:
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-800 font-bold">
                      {calculateTotalSheets()}
                    </td>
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