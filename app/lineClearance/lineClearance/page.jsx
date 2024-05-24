"use client";
import { useState } from "react";
import Link from 'next/link'

export default function InputPage() {
  const [machineNum, setMachineNum] = useState("");
  const [gdNum, setGdNum] = useState("");
  const [operatorName, setOperatorName] = useState("");

  return (
    <div className="p-6 bg-gray-100 rounded-lg shadow-md">
      <div className="mb-4">
        <label className="block text-gray-700">Machine Number</label>
        <input
          type="text"
          value={machineNum}
          onChange={(e) => setMachineNum(e.target.value)}
          className="mt-1 p-2 w-full border border-gray-300 rounded-md"
        />
      </div>
      <div className="mb-4">
        <label className="block text-gray-700">GD Number</label>
        <input
          type="text"
          value={gdNum}
          onChange={(e) => setGdNum(e.target.value)}
          className="mt-1 p-2 w-full border border-gray-300 rounded-md"
        />
      </div>
      <div className="mb-4">
        <label className="block text-gray-700">Operator Name</label>
        <input
          type="text"
          value={operatorName}
          onChange={(e) => setOperatorName(e.target.value)}
          className="mt-1 p-2 w-full border border-gray-300 rounded-md"
        />
      </div>
      <Link href={{ pathname: "../lineClearance/lineClearance/display", query: { machineNum, gdNum, operatorName } }}>
        <button type="submit" className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">
          Submit
        </button>
      </Link>
    </div>
  );
}
