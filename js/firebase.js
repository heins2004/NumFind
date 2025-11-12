// ===============================
// 🔥 firebase.js — Firebase Initialization (Fixed)
// ===============================

// Import Firebase SDK from CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  onValue,
  push,
  child,
  remove,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js";

// ⚠️ REPLACE THESE with your own Firebase project credentials
const firebaseConfig = {
    apiKey: "AIzaSyDZaVF_hD4uvD8y4b_huDOGlMLU12-1wBc",
    authDomain: "numfind-007.firebaseapp.com",
    databaseURL: "https://numfind-007-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "numfind-007",
    storageBucket: "numfind-007.firebasestorage.app",
    messagingSenderId: "60003050731",
    appId: "1:60003050731:web:1e8450924793849adbcaae"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// ✅ Export all needed functions, including onDisconnect
export {
  ref,
  set,
  get,
  update,
  onValue,
  push,
  child,
  remove,
  serverTimestamp,
};
