"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "../../firebase";
import { collection, addDoc } from "firebase/firestore";

const LineClearance = () => {
  const [name, setName] = useState("");
  const [gdnum, setgdnum] = useState("");
  const [dieStatus, setDiestatus] = useState("");
  const [dieNum, setDienum] = useState('')
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await addDoc(collection(db, "dieInspection"), {
        name,
        dieNum,
        gdnum,
        dieStatus,
        timestamp: new Date(),
      });
      console.log("working");
      // router.push("/");
    } catch (error) {
      console.error("Error adding document: ", error);
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center">
      <div className="p-10 text-gray-700">
        <h1 className="text-3xl font-semibold mb-6">Line Clearance</h1>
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
            <label className="block text-sm font-bold mb-2" htmlFor="diestatus">
              Die status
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
              <option value="Good">Good</option>
              <option value="Bad">Bad</option>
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
