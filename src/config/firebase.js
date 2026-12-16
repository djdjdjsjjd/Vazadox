import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, collection, doc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBNV9ErzHJY0VZrCbhgSqft7rp4W2FFpxs",
  authDomain: "vazadox.firebaseapp.com",
  projectId: "vazadox",
  storageBucket: "vazadox.firebasestorage.app",
  messagingSenderId: "298663246236",
  appId: "1:298663246236:web:aef214f5a1bf1e24e1f059",
  measurementId: "G-QP71WRRKT7",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const APP_ID = "paradox_v2";
export const ADMIN_PASS = "03D10K20C11L";

export const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export const colServers = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "servers");
export const colMessages = (serverId, channelId) =>
  collection(
    db,
    "artifacts",
    APP_ID,
    "public",
    "data",
    "servers",
    serverId,
    "channels",
    channelId,
    "messages"
  );
export const colStore = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "store_items");
export const docUser = (uid) =>
  doc(db, "artifacts", APP_ID, "public", "data", "users", uid);
export const docBridge = (bridgeId) =>
  doc(db, "artifacts", APP_ID, "public", "data", "call_bridges", bridgeId);
export const colFriendRequests = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "friend_requests");
export const colDirectMessages = (dmId) =>
  collection(
    db,
    "artifacts",
    APP_ID,
    "public",
    "data",
    "direct_messages",
    dmId,
    "messages"
  );
export const colModLogs = (serverId) =>
  collection(
    db,
    "artifacts",
    APP_ID,
    "public",
    "data",
    "servers",
    serverId,
    "mod_logs"
  );
export const colAllUsers = () =>
  collection(db, "artifacts", APP_ID, "public", "data", "users");

export function buildDmId(uidA, uidB) {
  return [uidA, uidB].sort().join("_");
}