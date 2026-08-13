"use client";
import Link from "next/link";

const DepartmentLanding = ({ department }) => {
  return (
    <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-200 to-purple-200 py-12">
      <div className="p-8 bg-white rounded-lg shadow-xl text-gray-800 max-w-6xl w-full mx-4">
        <h1 className="text-5xl font-bold mb-10 text-center text-gray-900">{department.tagline}</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {department.tiles.map((tile) => (
            <Link href={tile.href} key={tile.href}>
              <button
                className={`w-full h-40 p-6 rounded-lg shadow-md transition duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-opacity-50 flex flex-col items-center justify-center ${
                  tile.accent
                    ? "bg-gradient-to-r from-blue-100 to-indigo-100 hover:from-blue-200 hover:to-indigo-200 border-2 border-blue-200 focus:ring-blue-200"
                    : "bg-gray-100 hover:bg-gray-200 focus:ring-gray-200"
                }`}
              >
                <svg
                  className={`w-8 h-8 mb-2 ${tile.accent ? "text-blue-600" : "text-gray-600"}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={tile.iconPath} />
                </svg>
                <h2 className={`text-xl font-bold text-center ${tile.accent ? "text-blue-700" : ""}`}>{tile.title}</h2>
                <p className={`text-sm text-center mt-1 ${tile.accent ? "text-blue-600" : "text-gray-500"}`}>
                  {tile.description}
                </p>
              </button>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DepartmentLanding;
