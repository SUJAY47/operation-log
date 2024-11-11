"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../../firebase";
import axios from "axios";

const LineClearance = () => {
  const [name, setName] = useState("");
  const [gdnum, setgdnum] = useState("");
  const [dieStatus, setDiestatus] = useState("");
  const [dieNum, setDienum] = useState("");
  const [machineNo, setMachineno] = useState("");
  const [noOfsheets, setnoOfsheets] = useState("");
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const now = new Date();
  const dateData = {
    year: now.getFullYear(),
    month: now.getMonth() + 1, // Months are 0-indexed
    day: now.getDate(),
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "Diestatus collection"), {
        name,
        dieNum,
        gdnum,
        dieStatus,
        machineNo,
        dateData,
        noOfsheets,
      });
      console.log("document added");
      router.push("/loggedIn");
      // if (dieStatus.toLowerCase() === "no") {
      //   axios.post('./api/dieStatusAdd', {
      //     body : "222"
      //   })
      // }
    } catch (error) {
      console.error("Error adding document: ", error);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center">
      <div className="p-10 text-gray-700">
        <h1 className="text-3xl font-semibold mb-6">Add die status</h1>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="name">
              Operator name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="name">
              Die number
            </label>
            <input
              type="text"
              id="dienum"
              value={dieNum}
              onChange={(e) => setDienum(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="name">
              Gd number
            </label>
            <input
              type="text"
              id="gdnum"
              value={gdnum}
              onChange={(e) => setgdnum(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="name">
              No of sheets
            </label>
            <input
              type="text"
              id="noOfsheets"
              value={noOfsheets}
              onChange={(e) => setnoOfsheets(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="machineno">
              Machine Name
            </label>
            <select
              id="machineno"
              value={machineNo}
              onChange={(e) => setMachineno(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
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

          <div className="mb-4">
            <label className="block text-sm font-bold mb-2" htmlFor="diestatus">
              Is die good for next run?
            </label>
            <select
              id="diestatus"
              value={dieStatus}
              onChange={(e) => setDiestatus(e.target.value)}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            >
              <option value="" disabled>
                Select status
              </option>
              <option value="yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          >
            Submit
          </button>
        </form>
      </div>
    </div>
  );
};

export default LineClearance;
