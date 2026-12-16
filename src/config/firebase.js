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