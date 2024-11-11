"use client";
import React, { useState, useEffect } from "react";
import { db } from "../../firebase";
import { collection, getDocs } from "firebase/firestore";

export default function Home() {
  const [dieNum, setDieNum] = useState("");
  const [postList, setPostList] = useState([]);
  const [filteredPostList, setFilteredPostList] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchPosts = async () => {
    const collectionRef = collection(db, "Diestatus collection");
    const postCollectionSnapshot = await getDocs(collectionRef);
    const fetchedPostList = postCollectionSnapshot.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }));
    setPostList(fetchedPostList);
    setFilteredPostList(fetchedPostList);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (dieNum) {
      const filtered = postList.filter((post) => post.dieNum === dieNum);
      setFilteredPostList(filtered);
      setLoading(true);
    } else {
      setFilteredPostList(postList); // Reset to all posts if no filter is applied
    }
  };

  useEffect(() => {
    fetchPosts(); // Fetch all posts on initial load
  }, []);

  return (
    <div className="flex flex-col">
      <form onSubmit={handleSubmit} className="mb-4">
        <label
          htmlFor="dieNum"
          className="block text-sm font-medium text-gray-700"
        >
          Die Number
        </label>
        <input
          type="text"
          id="dieNum"
          value={dieNum}
          onChange={(e) => setDieNum(e.target.value)}
          className="mt-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        />
        <button
          type="submit"
          className="mt-2 px-4 py-2 bg-blue-500 text-white font-semibold rounded-md shadow-sm hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          Submit
        </button>
      </form>
      <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
        <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
          <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
            {loading ? (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Operator Name
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Die Number
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      No of sheets
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      GD Number
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Machine Name
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 border border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Is Good for Next Run
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPostList.map((item, i) => (
                    <tr key={i}>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.name}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.dieNum}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.noOfsheets}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.gdnum}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.machineNo}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.dateData.day}/{item.dateData.month}/{item.dateData.year}
                      </td>
                      <td className="px-6 py-4 border border-gray-200">
                        {item.dieStatus}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              ""
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
