// pages/api/fetchData.js
import { collection, getDocs } from "firebase/firestore";
import { db,app } from "../../../firebase"; // Adjust the path as needed

// const db = getFirestore(app);

export default async function handler() {
  const citiesRef = db.collection("222");
  const snapshot = await citiesRef.get();
  snapshot.forEach((doc) => {
    console.log(doc.id, "=>", doc.data());
  });
}
