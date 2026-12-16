import React, { useState, useEffect, useMemo } from "react";
import {
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { UserPlus, Check, X, MessageCircle, ShieldAlert, Send, Upload } from "lucide-react";
import {
  db,
  APP_ID,
  colAllUsers,
  colFriendRequests,
  colDirectMessages,
  docUser,
  buildDmId,
} from "../config/firebase";
import { fileToDataUrl } from "../utils/media";

export default function FriendsAndDmModal({ open, onClose, currentUser, currentProfile }) {
  const [usersList, setUsersList] = useState([]);
  const [requests, setRequests] = useState([]);
  const [targetUsername, setTargetUsername] = useState("");
  const [statusFeedback, setStatusFeedback] = useState("");
  const [activeFriend, setActiveFriend] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmText, setDmText] = useState("");
  const [dmMedia, setDmMedia] = useState("");

  useEffect(() => {
    if (!open) return;
    const unsubUsers = onSnapshot(colAllUsers(), (snap) => {
      setUsersList(snap.docs.map((d) => ({ uid: d.id, ...d.data() })));
    });
    const unsubReqs = onSnapshot(colFriendRequests(), (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => {
      unsubUsers();
      unsubReqs();
    };
  }, [open]);

  const activeDmId = useMemo(() => {
    if (!currentUser || !activeFriend) return "";
    return buildDmId(currentUser.uid, activeFriend.uid);
  }, [currentUser, activeFriend]);

  useEffect(() => {
    if (!activeDmId) return;
    return onSnapshot(colDirectMessages(activeDmId), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setDmMessages(list);
    });
  }, [activeDmId]);

  if (!open) return null;

  if (!currentUser) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-3 text-center">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-base">Amigos & Mensagens Privadas</h3>
            <button onClick={onClose}>
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-zinc-400 py-4">
            Faça login para adicionar amigos, bloquear usuários e enviar mensagens privadas.
          </p>
        </div>
      </div>
    );
  }

  const friendUids = currentProfile.friends || [];
  const blockedUids = currentProfile.blockedUsers || [];
  const friends = usersList.filter(
    (u) => friendUids.includes(u.uid) && !blockedUids.includes(u.uid)
  );
  const incomingReqs = requests.filter(
    (r) => r.toUid === currentUser.uid && r.status === "pending"
  );

  const handleSendRequest = async (e) => {
    e.preventDefault();
    setStatusFeedback("");
    const clean = targetUsername.trim().toLowerCase();
    if (!clean) return;
    const found = usersList.find(
      (u) => u.uid !== currentUser.uid && (u.username || "").toLowerCase() === clean
    );
    if (!found) {
      setStatusFeedback("Usuário não encontrado.");
      return;
    }
    if (blockedUids.includes(found.uid)) {
      setStatusFeedback("Você bloqueou este usuário.");
      return;
    }
    await addDoc(colFriendRequests(), {
      fromUid: currentUser.uid,
      fromUsername: currentProfile.username || currentUser.email,
      toUid: found.uid,
      toUsername: found.username,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    setTargetUsername("");
    setStatusFeedback(`Solicitação enviada para ${found.username}!`);
  };

  const handleAcceptRequest = async (req) => {
    await updateDoc(docUser(currentUser.uid), { friends: arrayUnion(req.fromUid) });
    await updateDoc(docUser(req.fromUid), { friends: arrayUnion(currentUser.uid) });
    await deleteDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "friend_requests", req.id)
    );
  };

  const handleDeclineRequest = async (reqId) => {
    await deleteDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "friend_requests", reqId)
    );
  };

  const handleBlockUser = async (uid) => {
    await updateDoc(docUser(currentUser.uid), {
      blockedUsers: arrayUnion(uid),
      friends: arrayRemove(uid),
    });
    if (activeFriend?.uid === uid) setActiveFriend(null);
  };

  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!activeDmId || (!dmText.trim() && !dmMedia.trim())) return;
    if (blockedUids.includes(activeFriend.uid)) {
      setStatusFeedback("Desbloqueie o usuário para enviar mensagens.");
      return;
    }
    await addDoc(colDirectMessages(activeDmId), {
      text: dmText.trim(),
      mediaUrl: dmMedia.trim(),
      senderId: currentUser.uid,
      senderName: currentProfile.username || currentUser.email,
      createdAt: serverTimestamp(),
    });
    setDmText("");
    setDmMedia("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-4xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-violet-400" /> Amigos & Mensagens Privadas
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSendRequest} className="flex gap-2">
          <input
            value={targetUsername}
            onChange={(e) => setTargetUsername(e.target.value)}
            placeholder="Nome de usuário do amigo..."
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
          <button className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" /> Adicionar
          </button>
        </form>

        {statusFeedback && <p className="text-xs text-violet-300">{statusFeedback}</p>}

        {incomingReqs.length > 0 && (
          <div className="space-y-2 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
            <p className="text-xs font-bold text-zinc-400">Solicitações Recebidas</p>
            {incomingReqs.map((req) => (
              <div key={req.id} className="flex items-center justify-between text-xs">
                <span className="font-semibold">{req.fromUsername}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleAcceptRequest(req)}
                    className="p-1.5 rounded-lg bg-emerald-600 text-white"
                    title="Aceitar"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeclineRequest(req.id)}
                    className="p-1.5 rounded-lg bg-red-600 text-white"
                    title="Recusar"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-12 gap-4 min-h-[300px]">
          <div className="md:col-span-4 space-y-2 border-r border-zinc-800 pr-2">
            <p className="text-xs font-bold uppercase text-zinc-500">Amigos ({friends.length})</p>
            {friends.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">Nenhum amigo na lista ainda.</p>
            ) : (
              friends.map((f) => (
                <div
                  key={f.uid}
                  onClick={() => setActiveFriend(f)}
                  className={`cursor-pointer p-2.5 rounded-xl flex items-center justify-between text-xs ${
                    activeFriend?.uid === f.uid
                      ? "bg-violet-600/20 border border-violet-500/40"
                      : "bg-zinc-950 border border-zinc-800"
                  }`}
                >
                  <div>
                    <p className="font-bold text-white">{f.username}</p>
                    <p className="text-[11px] text-emerald-400">{f.status || "Online"}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBlockUser(f.uid);
                    }}
                    className="p-1 text-zinc-400 hover:text-red-400"
                    title="Bloquear"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="md:col-span-8 flex flex-col justify-between bg-zinc-950 border border-zinc-800 rounded-xl p-3">
            {!activeFriend ? (
              <p className="text-xs text-zinc-500 m-auto">
                Selecione um amigo para abrir o chat privado.
              </p>
            ) : (
              <>
                <div className="border-b border-zinc-800 pb-2 mb-2 text-xs font-bold">
                  Conversa privada com {activeFriend.username}
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto max-h-52 pr-1">
                  {dmMessages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-zinc-900 text-xs space-y-1">
                      <span className="font-bold text-violet-300">{m.senderName}</span>
                      {m.text && <p className="text-zinc-200">{m.text}</p>}
                      {m.mediaUrl && <img src={m.mediaUrl} alt="" className="max-h-40 rounded" />}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={handleSendDm}
                  className="pt-2 border-t border-zinc-800 flex gap-2 mt-2"
                >
                  <input
                    value={dmText}
                    onChange={(e) => setDmText(e.target.value)}
                    placeholder="Mensagem privada..."
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <label className="p-2 rounded-lg bg-zinc-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setDmMedia(await fileToDataUrl(f));
                      }}
                    />
                  </label>
                  <button className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Enviar
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}