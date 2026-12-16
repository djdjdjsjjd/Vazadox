// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBNV9ErzHJY0VZrCbhgSqft7rp4W2FFpxs",
  authDomain: "vazadox.firebaseapp.com",
  projectId: "vazadox",
  storageBucket: "vazadox.firebasestorage.app",
  messagingSenderId: "298663246236",
  appId: "1:298663246236:web:aef214f5a1bf1e24e1f059",
  measurementId: "G-QP71WRRKT7"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);