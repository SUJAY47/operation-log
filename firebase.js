// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAAHKDQTxZOpczH4lv66ShbdMsX0ct4zJE",
  authDomain: "operation-log-85c59.firebaseapp.com",
  projectId: "operation-log-85c59",
  storageBucket: "operation-log-85c59.appspot.com",
  messagingSenderId: "951695974446",
  appId: "1:951695974446:web:6e513456c176ee8a2cbfbf",
  measurementId: "G-PDXY0FFJEP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// const analytics = getAnalytics(app);