"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { collection, doc, setDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../context/authContext/page"; // Import the useAuth hook
import Header from "../loggedIn/header/page"
import Footer from "../loggedIn/footer/page";

const LineClearance = () => {
  const [name, setName] = useState("");
  const [gdnum, setgdnum] = useState("");
  const [dieStatus, setDiestatus] = useState("");
  const [dieNum, setDienum] = useState("");
  const [machineNo, setMachineno] = useState("");
  const [noOfsheets, setnoOfsheets] = useState("");
  const router = useRouter();
  const { currentUser } = useAuth(); // Get the current user from the useAuth hook
  const now = new Date();
  const dateData = {
    year: now.getFullYear(),
    month: now.getMonth() + 1, // Months are 0-indexed
    day: now.getDate(),
  };

  // Set the operator name when the component mounts
  useEffect(() => {
    if (currentUser) {
      // Extract the username portion of the email (remove @email.com)
      const username = currentUser.email.split("@")[0];
      setName(username);
    }
  }, [currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Reference the main collection
      const mainCollectionRef = doc(db, "Diestatus collection", "Die number");

      // Reference the dieNum subcollection under "Die number"
      const dieNumCollectionRef = collection(mainCollectionRef, dieNum);

      // Store the details in a new document under the dieNum collection
      const newDocRef = doc(dieNumCollectionRef); // Auto-generated document ID

      await setDoc(newDocRef, {
        name,
        dieNum,
        gdnum,
        dieStatus,
        machineNo,
        dateData,
        noOfsheets,
      });

      console.log("Details added to dieNum collection");
      router.push("/loggedIn");
    } catch (error) {
      console.error("Error adding document: ", error);
    }
  };

  return (
    <>
    <Header />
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
              readOnly // Make the input field non-editable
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
              type="text"
              id="dienum"
              value={dieNum}
              onChange={(e) => setDienum(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter Die Number"
              required
            />
          </div>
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
          <div>
            <button
              type="submit"
              className="w-full px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
    <Footer />
    </>
  );
};

export default LineClearance;