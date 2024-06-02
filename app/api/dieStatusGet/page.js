// pages/api/fetchData.js
import { getFirestore, collection, getDocs } from "firebase/firestore";
import { app } from "../../../firebase"; // Adjust the path as needed

const db = getFirestore(app);

export default async function handler(req, res) {
  const  dieNum  = req.query;

  if (!dieNum) {
    // return res.status(400).json({ error: "Missing dieNum parameter" });
  }

  try {
    const querySnapshot = await getDocs(collection(db, dieNum));
    const data = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.status(200).JSON.stringify(data);
  } catch (error) {
    console.error("Error fetching data: ", error);
    // return res.status(500).json({ error: "Error fetching data" });
  }
}
