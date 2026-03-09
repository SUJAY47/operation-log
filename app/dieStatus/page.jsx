"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { collection, doc, setDoc, getDocs, query, orderBy, limit } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../context/authContext/page"; // Import the useAuth hook

const LineClearance = () => {
  const [name, setName] = useState("");
  const [gdnum, setgdnum] = useState("");
  const [dieStatus, setDiestatus] = useState("");
  const [dieNum, setDienum] = useState("");
  const [machineNo, setMachineno] = useState("");
  const [noOfsheets, setnoOfsheets] = useState("");
  const [isNewDie, setIsNewDie] = useState("No"); // Default value "No"
  const [dieVer, setDiever] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [dieCompany, setDieCompany] = useState(""); // New state for die company name
  const [manufacturingDate, setManufacturingDate] = useState(""); // New state for manufacturing date
  const [remarks, setRemarks] = useState(""); // State for remarks (for new dies)
  const [notes, setNotes] = useState(""); // New state for general notes
  const router = useRouter();
  const { currentUser } = useAuth(); // Get the current user from the useAuth hook
  const now = new Date();
  const dateData = {
    year: now.getFullYear(),
    month: now.getMonth() + 1, // Months are 0-indexed
    day: now.getDate(),
  };

  useEffect(() => {
    if (currentUser) {
      // Extract the username portion of the email (remove @email.com)
      const username = currentUser.email.split("@")[0];
      setName(username);
    }
  }, [currentUser]);

  // Update dieVer when isNewDie or dieNum changes
  useEffect(() => {
    if (dieNum) {
      getHighestDieVersion();
    }
  }, [dieNum]);

  // Function to get the highest die version from Firestore
  const getHighestDieVersion = async () => {
    if (!dieNum) return; // Don't proceed if dieNum is empty
    setIsLoading(true);
    
    try {
      // Reference the main collection
      const mainCollectionRef = doc(db, "Diestatus collection main", dieNum);
      
      // Reference the versions subcollection
      const versionsCollectionRef = collection(mainCollectionRef, "versions");
      
      // Query to get documents ordered by dieVer in descending order and limit to 1
      const q = query(versionsCollectionRef, orderBy("dieVer", "desc"), limit(1));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        // No documents found, set dieVer to "1"
        setDiever("1");
        console.log("No existing die versions found. Setting to 1.");
      } else {
        // Get the highest dieVer
        const highestDoc = querySnapshot.docs[0];
        const currentHighest = highestDoc.data().dieVer;
        
        if (isNewDie === "Yes") {
          // If it's a new die, increment the version
          const nextVersion = (parseInt(currentHighest) + 1).toString();
          setDiever(nextVersion);
          console.log(`Found highest die version: ${currentHighest}. Incrementing to ${nextVersion}`);
        } else {
          // If not a new die, use the current version
          setDiever(currentHighest);
          console.log(`Found highest die version: ${currentHighest}`);
        }
      }
    } catch (error) {
      console.error("Error getting die version: ", error);
      // Default to "1" in case of errors
      setDiever("1");
    } finally {
      setIsLoading(false);
    }
  };

  // Re-fetch the highest version when isNewDie changes
  useEffect(() => {
    if (dieNum) {
      getHighestDieVersion();
    }
  }, [isNewDie]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Reference the main collection
      const mainCollectionRef = doc(db, "Diestatus collection main", dieNum);

      // Reference the versions subcollection
      const versionsCollectionRef = collection(mainCollectionRef, "versions");

      // Create the data object
      const docData = {
        name,
        dieNum,
        gdnum,
        dieStatus,
        machineNo,
        dateData,
        noOfsheets,
        dieVer, // Use the dieVer state which is already set correctly
        isNewDie,
        notes, // Add general notes to the document data
        timestamp: new Date()
      };

      // Add new die information if it's a new die
      if (isNewDie === "Yes") {
        docData.dieCompany = dieCompany;
        docData.manufacturingDate = manufacturingDate;
        docData.remarks = remarks; // Add remarks only for new dies
      }

      // Create a new document in the versions collection
      const versionDocRef = doc(versionsCollectionRef);
      await setDoc(versionDocRef, docData);

      console.log("Details added successfully");
      router.push("/loggedIn");
    } catch (error) {
      console.error("Error adding document: ", error);
      alert("Error submitting form. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Log state changes for debugging
  useEffect(() => {
    console.log("isNewDie changed to:", isNewDie);
  }, [isNewDie]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center py-10">
      <div className="w-full max-w-4xl bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-6 text-center">
          Add Die Status
        </h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="name">
              Operator Name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              {/* readOnly // Make the input field non-editable */}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-100 cursor-not-allowed"
              placeholder="Operator Name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="dienum">
              Die Number
            </label>
            <input
              type="number"
              id="dienum"
              value={dieNum}
              onChange={(e) => setDienum(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter Die Number"
              required
            />
          </div>
          {/* Field for "Is this new die?" */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="isNewDie">
              Is this new die?
            </label>
            <select
              id="isNewDie"
              value={isNewDie}
              onChange={(e) => {
                console.log("Select changed to:", e.target.value);
                setIsNewDie(e.target.value);
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="No">No</option>
              <option value="Yes">Yes</option>
            </select>
          </div>
          
          {/* Conditional fields that appear only when isNewDie is "Yes" */}
          {isNewDie === "Yes" && (
            <div className="space-y-6 p-4 border border-blue-200 rounded-lg bg-blue-50">
              <div className="text-sm text-blue-700 mb-2">New Die Information</div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="dieCompany">
                  Die Company Name
                </label>
                <select
                  id="dieCompany"
                  value={dieCompany}
                  onChange={(e) => setDieCompany(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required={isNewDie === "Yes"}
                >
                  <option value="" disabled>Select a company</option>
                  <option value="Cut a die">Cut a die</option>
                  <option value="Marbach">Marbach</option>
                  <option value="DC">DC</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="manufacturingDate">
                  Manufacturing Date
                </label>
                <input
                  type="date"
                  id="manufacturingDate"
                  value={manufacturingDate}
                  onChange={(e) => setManufacturingDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required={isNewDie === "Yes"}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="remarks">
                  Remarks
                </label>
                <textarea
                  id="remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter any remarks about the new die"
                  rows="3"
                />
              </div>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="gdnum">
              GD Number
            </label>
            <input
              type="text"
              id="gdnum"
              value={gdnum}
              onChange={(e) => setgdnum(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter GD Number"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="noOfsheets">
              No of Sheets
            </label>
            <input
              type="text"
              id="noOfsheets"
              value={noOfsheets}
              onChange={(e) => setnoOfsheets(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter No of Sheets"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="machineno">
              Machine Name
            </label>
            <select
              id="machineno"
              value={machineNo}
              onChange={(e) => setMachineno(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="" disabled>
                Select a machine
              </option>
              <option value="CD3">CD3</option>
              <option value="CD4">CD4</option>
              <option value="CD5">CD5</option>
              <option value="CD6">CD6</option>
              <option value="CF1">CF1</option>
              <option value="SD1">SD1</option>
              <option value="SD2">SD2</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="diestatus">
              Is Die Good for Next Run?
            </label>
            <select
              id="diestatus"
              value={dieStatus}
              onChange={(e) => setDiestatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="" disabled>
                Select status
              </option>
              <option value="yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          {/* Notes field that's always shown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="notes">
              Notes
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter any additional notes about this die"
              rows="3"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className={`w-full px-6 py-3 ${
                isLoading ? "bg-gray-400" : "bg-blue-600 hover:bg-blue-700"
              } text-white font-semibold rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2`}
            >
              {isLoading ? "Submitting..." : "Submit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LineClearance;
