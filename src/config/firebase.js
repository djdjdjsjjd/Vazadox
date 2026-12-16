
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBNV9ErzHJY0VZrCbhgSqft7rp4W2FFpxs",
  authDomain: "vazadox.firebaseapp.com",
  projectId: "vazadox",
  storageBucket: "vazadox.firebasestorage.app",
  messagingSenderId: "298663246236",
  appId: "1:298663246236:web:aef214f5a1bf1e24e1f059",
  measurementId: "G-QP71WRRKT7"
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const APP_ID = "vazadox";

// Analytics é opcional e só funciona em ambientes compatíveis.
export let analytics = null;

if (typeof window !== "undefined") {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch((error) => {
      console.warn("Analytics indisponível:", error);
    });
}

export const colFriendRequests = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "friend_requests");

export const colDirectMessages = (dmId) =>
  collection(db, "artifacts", APP_ID, "public", "data", "direct_messages", dmId, "messages");

export const colModLogs = (serverId) =>
  collection(db, "artifacts", APP_ID, "public", "data", "servers", serverId, "mod_logs");

export const colAllUsers = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "users");

export function buildDmId(uidA, uidB) {
  return [uidA, uidB].sort().join("_");
}

export default app;
