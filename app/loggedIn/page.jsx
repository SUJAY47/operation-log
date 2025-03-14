"use client";
import Link from "next/link";

const Home = () => {
  return (
    <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200">
      <div className="p-8 bg-white rounded-lg shadow-xl text-gray-800 max-w-4xl w-full mx-4">
        <h1 className="text-5xl font-bold mb-10 text-center text-gray-900">Machine Log</h1>
        {/* Button Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link href="../dieStatus">
            <button
              className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex items-center justify-center"
            >
              <h2 className="text-2xl font-bold text-center">Add Diestatus</h2>
            </button>
          </Link>
          <Link href="../dieStatusGet">
            <button
              className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex items-center justify-center"
            >
              <h2 className="text-2xl font-bold text-center">Get DiesStatus</h2>
            </button>
          </Link>
          <Link href="../preOcl">
            <button
              className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex items-center justify-center"
            >
              <h2 className="text-2xl font-bold text-center">Pre Operational Checklist</h2>
            </button>
          </Link>
          <Link href="">
            <button
              className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex items-center justify-center"
            >
              <h2 className="text-2xl font-bold text-center">Line Clearance and QA</h2>
            </button>
          </Link>
          <Link href="../skidLabelG">
            <button
              className="w-full h-40 bg-gray-100 text-gray-800 p-6 rounded-lg shadow-md hover:bg-gray-200 transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-gray-200 focus:ring-opacity-50 flex items-center justify-center"
            >
              <h2 className="text-2xl font-bold text-center">Skid Label Generator</h2>
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;