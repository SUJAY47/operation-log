'use client'
import { useRouter } from 'next/navigation';

const Home = () => {
  const router = useRouter();

  const handleLineClearanceClick = () => {
    router.push('./lineClearance');
  };

  return (
    <div className="min-h-screen flex justify-center items-center">
      <div className="p-10 text-gray-700">
        <h1 className="text-3xl font-semibold mb-6">Machine Log</h1>

        {/* Button Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <button
            className="bg-white p-6 rounded-lg shadow-md hover:bg-gray-100 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
            onClick={handleLineClearanceClick}
          >
            <h2 className="text-xl font-bold">Line clearance</h2>
          </button>
          <button className="bg-white p-6 rounded-lg shadow-md hover:bg-gray-100 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50">
            <h2 className="text-xl font-bold">Line clearance 2</h2>
          </button>
          <button className="bg-white p-6 rounded-lg shadow-md hover:bg-gray-100 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50">
            <h2 className="text-xl font-bold">Die inspection</h2>
          </button>
          <button className="bg-white p-6 rounded-lg shadow-md hover:bg-gray-100 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50">
            <h2 className="text-xl font-bold">Skid label generator</h2>
          </button>
          <button className="bg-white p-6 rounded-lg shadow-md hover:bg-gray-100 transition duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50">
            <h2 className="text-xl font-bold">Maintanance log</h2>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;
