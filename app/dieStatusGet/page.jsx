'use client'
import { useState } from "react";

const FetchDataComponent = () => {
  const [dieNum, setDieNum] = useState("");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`./api/dieStatusGet?dieNum=${dieNum}`);
      if (!response.ok) {
        throw new Error("Failed to fetch data");
      }
      const result = await response.json();
      setData(result);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Enter dieNum"
        value={dieNum}
        onChange={(e) => setDieNum(e.target.value)}
      />
      <button onClick={handleFetchData}>Fetch Data</button>

      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}

      {data.length > 0 && (
        <ul>
          {data.map((item) => (
            <li key={item.id}>{JSON.stringify(item)}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default FetchDataComponent;
