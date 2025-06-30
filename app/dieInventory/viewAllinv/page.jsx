'use client'
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '../../../firebase';
import { CheckCircleIcon, XCircleIcon, LocationMarkerIcon, FolderIcon, ViewGridIcon, ViewListIcon } from '@heroicons/react/solid';

export default function ViewAllInventory() {
  const [inventory, setInventory] = useState([]);
  const [inventoryPlaces, setInventoryPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('warehouse'); // 'warehouse', 'grid', or 'list'
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch die inventory
      const inventoryQuery = query(
        collection(db, 'dieInventory'),
        orderBy('createdAt', 'desc')
      );
      
      const inventorySnapshot = await getDocs(inventoryQuery);
      const inventoryData = [];
      
      inventorySnapshot.forEach((doc) => {
        inventoryData.push({
          id: doc.id,
          ...doc.data()
        });
      });

      // Fetch inventory places
      const placesQuery = query(
        collection(db, 'inventoryPlaces'),
        orderBy('aisleNumber', 'asc')
      );
      
      const placesSnapshot = await getDocs(placesQuery);
      const placesData = [];
      
      placesSnapshot.forEach((doc) => {
        placesData.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      setInventory(inventoryData);
      setInventoryPlaces(placesData);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  // Get unique aisles from inventory places
  const getUniqueAisles = () => {
    const aisles = [...new Set(inventoryPlaces.map(place => place.aisleNumber))];
    return aisles.sort((a, b) => parseInt(a) - parseInt(b));
  };

  // Get unique racks for a specific aisle
  const getRacksForAisle = (aisleNumber) => {
    const racks = [...new Set(
      inventoryPlaces
        .filter(place => place.aisleNumber === aisleNumber)
        .map(place => place.rackName)
    )];
    return racks.sort();
  };

  // Get locations for a specific aisle and rack
  const getLocationsForAisleRack = (aisleNumber, rackName) => {
    const locations = inventoryPlaces
      .filter(place => place.aisleNumber === aisleNumber && place.rackName === rackName)
      .map(place => place.location)
      .sort((a, b) => parseInt(a) - parseInt(b));
    return locations;
  };

  // Check if a specific location is occupied
  const isLocationOccupied = (aisle, rack, location) => {
    return inventory.some(item => {
      const itemAisle = String(item.fileNumber || '').trim();
      const itemRack = String(item.rackName || '').trim();
      const itemLocation = String(item.location || '').trim();
      
      const targetAisle = String(aisle).trim();
      const targetRack = String(rack).trim();
      const targetLocation = String(location).trim();
      
      return itemAisle === targetAisle && 
             itemRack === targetRack && 
             itemLocation === targetLocation;
    });
  };

  // Get die information for a specific location
  const getDieAtLocation = (aisle, rack, location) => {
    return inventory.find(item => {
      const itemAisle = String(item.fileNumber || '').trim();
      const itemRack = String(item.rackName || '').trim();
      const itemLocation = String(item.location || '').trim();
      
      const targetAisle = String(aisle).trim();
      const targetRack = String(rack).trim();
      const targetLocation = String(location).trim();
      
      return itemAisle === targetAisle && 
             itemRack === targetRack && 
             itemLocation === targetLocation;
    });
  };

  const getComponentsCount = (item) => {
    let count = 0;
    if (item.hasStrippingBoard) count++;
    if (item.hasCounterPlate) count++;
    if (item.hasUpperStripper) count++;
    return count;
  };

  const getComponentsStats = () => {
    const stats = {
      strippingBoard: 0,
      counterPlate: 0,
      upperStripper: 0
    };
    
    inventory.forEach(item => {
      if (item.hasStrippingBoard) stats.strippingBoard++;
      if (item.hasCounterPlate) stats.counterPlate++;
      if (item.hasUpperStripper) stats.upperStripper++;
    });
    
    return stats;
  };

  const getTotalPossibleLocations = () => {
    return inventoryPlaces.length;
  };

  const getOccupancyRate = () => {
    const totalPlaces = getTotalPossibleLocations();
    return totalPlaces > 0 ? Math.round((inventory.length / totalPlaces) * 100) : 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-100 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <div className="text-xl text-gray-700">Loading inventory...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gradient-to-r from-blue-100 to-indigo-100">
        <div className="text-center">
          <XCircleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <div className="text-xl text-red-700">{error}</div>
          <button 
            onClick={fetchData}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const componentStats = getComponentsStats();
  const uniqueAisles = getUniqueAisles();

  return (
    <>
      <Head>
        <title>View All Inventory - Die Management</title>
      </Head>
      
      <div className="min-h-screen bg-gradient-to-r from-blue-100 to-indigo-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-xl p-6 mb-8">
            <div className="flex justify-between items-center mb-6">
              <h1 className="text-4xl font-bold text-gray-900">Complete Die Inventory</h1>
              <Link href="/dieInventory">
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg transition duration-300 shadow-md">
                  Back to Menu
                </button>
              </Link>
            </div>
            
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                <h3 className="text-lg font-semibold text-indigo-800">Total Dies</h3>
                <p className="text-3xl font-bold text-indigo-600">{inventory.length}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800">Total Locations</h3>
                <p className="text-3xl font-bold text-gray-600">{getTotalPossibleLocations()}</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <h3 className="text-lg font-semibold text-yellow-800">Occupancy Rate</h3>
                <p className="text-3xl font-bold text-yellow-600">{getOccupancyRate()}%</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <h3 className="text-lg font-semibold text-green-800">Available Spots</h3>
                <p className="text-3xl font-bold text-green-600">{getTotalPossibleLocations() - inventory.length}</p>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <h3 className="text-lg font-semibold text-red-800">Occupied Spots</h3>
                <p className="text-3xl font-bold text-red-600">{inventory.length}</p>
              </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('warehouse')}
                className={`px-4 py-2 rounded-lg transition duration-300 flex items-center gap-2 ${
                  viewMode === 'warehouse' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <ViewGridIcon className="h-4 w-4" />
                Warehouse View
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-4 py-2 rounded-lg transition duration-300 flex items-center gap-2 ${
                  viewMode === 'grid' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <ViewGridIcon className="h-4 w-4" />
                Grid View
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded-lg transition duration-300 flex items-center gap-2 ${
                  viewMode === 'list' 
                    ? 'bg-indigo-600 text-white shadow-md' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <ViewListIcon className="h-4 w-4" />
                List View
              </button>
            </div>
          </div>

          {/* Content */}
          {inventoryPlaces.length === 0 && viewMode === 'warehouse' ? (
            <div className="bg-white rounded-lg shadow-xl p-12 text-center">
              <FolderIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-600 mb-2">No Inventory Places Configured</h2>
              <p className="text-gray-500 mb-6">Configure inventory places from the dashboard first.</p>
              <Link href="/dashboard">
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition duration-300">
                  Go to Dashboard
                </button>
              </Link>
            </div>
          ) : inventory.length === 0 && viewMode !== 'warehouse' ? (
            <div className="bg-white rounded-lg shadow-xl p-12 text-center">
              <FolderIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-600 mb-2">No Dies in Inventory</h2>
              <p className="text-gray-500 mb-6">Start by adding your first die to the inventory.</p>
              <Link href="/dieInventory/addToinv">
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg transition duration-300">
                  Add First Die
                </button>
              </Link>
            </div>
          ) : viewMode === 'warehouse' ? (
            <div className="space-y-8">
              {/* Legend */}
              <div className="bg-white rounded-lg shadow-xl p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Warehouse Layout</h2>
                <div className="flex items-center gap-6 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500 rounded"></div>
                    <span className="text-sm text-gray-700">Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-red-500 rounded"></div>
                    <span className="text-sm text-gray-700">Occupied</span>
                  </div>
                </div>
                
                {/* Warehouse Grid */}
                <div className="space-y-8">
                  {uniqueAisles.map((aisle) => {
                    const racksInAisle = getRacksForAisle(aisle);
                    
                    return (
                      <div key={aisle} className="border border-gray-300 rounded-lg p-4">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4 text-center bg-gray-100 py-2 rounded">
                          Aisle {aisle}
                        </h3>
                        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${racksInAisle.length}, 1fr)` }}>
                          {racksInAisle.map((rack) => {
                            const locationsInRack = getLocationsForAisleRack(aisle, rack);
                            const gridCols = Math.min(Math.ceil(Math.sqrt(locationsInRack.length)), 10);
                            
                            return (
                              <div key={rack} className="text-center">
                                <h4 className="text-sm font-medium text-gray-600 mb-2">Rack {rack}</h4>
                                <div 
                                  className="grid gap-1 justify-center"
                                  style={{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}
                                >
                                  {locationsInRack.map((location) => {
                                    const isOccupied = isLocationOccupied(aisle, rack, location);
                                    const dieInfo = getDieAtLocation(aisle, rack, location);
                                    
                                    return (
                                      <div
                                        key={location}
                                        className={`relative w-8 h-8 rounded text-xs font-bold flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-110 ${
                                          isOccupied 
                                            ? 'bg-red-500 text-white shadow-lg' 
                                            : 'bg-green-500 text-white hover:bg-green-600'
                                        }`}
                                        title={
                                          isOccupied 
                                            ? `Die #${dieInfo?.dieNumber} - Components: ${getComponentsCount(dieInfo)}/3`
                                            : `Available - Aisle ${aisle}, Rack ${rack}, Location ${location}`
                                        }
                                      >
                                        {location}
                                        {isOccupied && (
                                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full text-xs flex items-center justify-center text-black font-bold">
                                            {getComponentsCount(dieInfo)}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {inventory.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-lg shadow-lg border border-gray-200 hover:shadow-xl transform hover:scale-105 transition duration-300"
                >
                  <div className="text-center mb-4">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Die #{item.dieNumber}</h3>
                    <div className="text-sm text-gray-500">
                      {item.createdAt && new Date(item.createdAt.toDate()).toLocaleDateString()}
                    </div>
                  </div>
                  
                  {/* Components Status */}
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Stripping Board</span>
                      {item.hasStrippingBoard ? (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Counter Plate</span>
                      {item.hasCounterPlate ? (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-700">Upper Stripper</span>
                      {item.hasUpperStripper ? (
                        <CheckCircleIcon className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-5 w-5 text-red-500" />
                      )}
                    </div>
                  </div>
                  
                  {/* Location Info */}
                  <div className="border-t pt-4 space-y-2">
                    {item.fileNumber && (
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium">Aisle:</span>
                        <span className="ml-2">{item.fileNumber}</span>
                      </div>
                    )}
                    {item.rackName && (
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium">Rack:</span>
                        <span className="ml-2">{item.rackName}</span>
                      </div>
                    )}
                    {item.location && (
                      <div className="flex items-center text-sm text-gray-600">
                        <LocationMarkerIcon className="h-4 w-4 mr-1" />
                        <span>{item.location}</span>
                      </div>
                    )}
                  </div>
                  
                  {/* Components Summary */}
                  <div className="mt-4 text-center">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                      {getComponentsCount(item)} of 3 components
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Die Number
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Components
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date Added
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {inventory.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">#{item.dieNumber}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              item.hasStrippingBoard ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              SB
                            </span>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              item.hasCounterPlate ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              CP
                            </span>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              item.hasUpperStripper ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              US
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="space-y-1">
                            {item.fileNumber && <div>Aisle: {item.fileNumber}</div>}
                            {item.rackName && <div>Rack: {item.rackName}</div>}
                            {item.location && <div>Location: {item.location}</div>}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {item.createdAt && new Date(item.createdAt.toDate()).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}