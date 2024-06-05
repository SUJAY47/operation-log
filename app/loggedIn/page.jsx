"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
const Home = () => {
 

  return (
    <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200">
      <div className="p-10 bg-white rounded-lg shadow-lg text-gray-700">
        <h1 className="text-4xl font-bold mb-6 text-center">Machine Log</h1>
        {/* Button Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link href="../dieStatus">
          <button
            className="bg-blue-200 text-white p-6 rounded-lg shadow-lg hover:bg-blue-400 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-opacity-50"
            style={{ minHeight: "100px", maxHeight: "150px" }}
          >
            <h2 className="text-2xl font-bold">Add Diestatus</h2>
          </button>
          </Link>
          <Link href="../dieStatusGet">
            <button
              className="bg-green-300 text-white p-6 rounded-lg shadow-lg hover:bg-green-400 transition duration-300 focus:outline-none focus:ring-2 focus:ring-green-300 focus:ring-opacity-50"
              style={{ minHeight: "100px", maxHeight: "150px" }}
            >
              <h2 className="text-2xl font-bold">Get DiesStatus</h2>
            </button>
          </Link>
          <Link href="">
          <button
            className="bg-yellow-300 text-white p-6 rounded-lg shadow-lg hover:bg-yellow-400 transition duration-300 focus:outline-none focus:ring-2 focus:ring-yellow-300 focus:ring-opacity-50"
            style={{ minHeight: "100px", maxHeight: "150px" }}
          >
            <h2 className="text-2xl font-bold">Pre operational checklist</h2>
          </button>
          </Link>
          <Link href="">
          <button
            className="bg-red-300 text-white p-6 rounded-lg shadow-lg hover:bg-red-400 transition duration-300 focus:outline-none focus:ring-2 focus:ring-red-300 focus:ring-opacity-50"
            style={{ minHeight: "100px", maxHeight: "150px" }}
          >
            <h2 className="text-2xl font-bold">Line clearance and QA</h2>
          </button>
          </Link>
          <Link href="">
          <button
            className="bg-purple-300 text-white p-6 rounded-lg shadow-lg hover:bg-purple-400 transition duration-300 focus:outline-none focus:ring-2 focus:ring-purple-300 focus:ring-opacity-50"
            style={{ minHeight: "100px", maxHeight: "150px" }}
          >
            <h2 className="text-2xl font-bold">Skid label generator</h2>
          </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;
