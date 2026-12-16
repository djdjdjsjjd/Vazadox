import React, { useState, useEffect, useMemo } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import {
  UserPlus,
  Check,
  X,
  UserMinus,
  Send,
  BellOff,
  Bell,
  Search,
  Edit3,
  Trash2,
  Reply,
  Upload,
} from "lucide-react";
import { db, APP_ID } from "../config/firebase";
import { fileToDataUrl } from "../utils/media";

function getDmId(uidA, uidB) {
  return [uidA, uidB].sort().join("__");
}

export default function FriendsDmSystemModal({
  open,
  onClose,
  currentUser,
  currentProfile,
  allUsers = [],
  initialTargetUser = null,
}) {
  const [tab, setTab] = useState("dms"); // dms | friends | add | requests
  const [searchUser, setSearchUser] = useState("");
  const [requests, setRequests] = useState([]);
  const [activePeer, setActivePeer] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);
  const [dmSearch, setDmSearch] = useState("");
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingText, setEditingText] = useState("");

  useEffect(() => {
    if (initialTargetUser && initialTargetUser.uid !== currentUser?.uid) {
      setActivePeer(initialTargetUser);
      setTab("dms");
    }
  }, [initialTargetUser, currentUser]);

  useEffect(() => {
    if (!open || !currentUser?.uid) return;
    const reqCol = collection(db, "artifacts", APP_ID, "public", "data", "friendRequests");
    const q1 = query(reqCol, where("toUid", "==", currentUser.uid));
    const q2 = query(reqCol, where("fromUid", "==", currentUser.uid));

    let incoming = [];
    let outgoing = [];

    const mergeReqs = () => {
      const map = new Map();
      [...incoming, ...outgoing].forEach((r) => map.set(r.id, r));
      setRequests(Array.from(map.values()));
    };

    const u1 = onSnapshot(q1, (snap) => {
      incoming = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      mergeReqs();
    });
    const u2 = onSnapshot(q2, (snap) => {
      outgoing = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      mergeReqs();
    });

    return () => {
      u1();
      u2();
    };
  }, [open, currentUser]);

  const dmId = useMemo(() => {
    if (!currentUser?.uid || !activePeer?.uid) return "";
    return getDmId(currentUser.uid, activePeer.uid);
  }, [currentUser, activePeer]);

  useEffect(() => {
    if (!open || !dmId) return;
    const msgsCol = collection(db, "artifacts", APP_ID, "public", "data", "dms", dmId, "messages");
    return onSnapshot(msgsCol, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setDmMessages(list);
    });
  }, [open, dmId]);

  if (!open) return null;

  if (!currentUser) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
        <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-md w-full p-5 space-y-3 text-center text-zinc-100">
          <p className="font-bold text-base">Entre na sua conta para usar Amizades e DMs</p>
          <p className="text-xs text-zinc-400">
            As solicitações de amizade e mensagens privadas são salvas em tempo real na sua conta.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#5865f2] text-white text-xs font-bold"
          >
            Fechar
          </button>
        </div>
      </div>
    );
  }

  const friendUids = new Set(currentProfile?.friends || []);
  const mutedUids = new Set(currentProfile?.mutedDms || []);
  const friendsList = allUsers.filter((u) => friendUids.has(u.uid));

  const incomingPending = requests.filter((r) => r.toUid === currentUser.uid && r.status === "pending");
  const outgoingPending = requests.filter((r) => r.fromUid === currentUser.uid && r.status === "pending");

  const searchResults = allUsers.filter((u) => {
    if (u.uid === currentUser.uid) return false;
    if (!searchUser.trim()) return true;
    const needle = searchUser.trim().toLowerCase();
    return (
      (u.username || "").toLowerCase().includes(needle) ||
      (u.displayName || "").toLowerCase().includes(needle)
    );
  });

  const handleSendFriendRequest = async (target) => {
    if (!target?.uid || target.uid === currentUser.uid) return;
    if (friendUids.has(target.uid)) return alert("Vocês já são amigos.");

    const duplicate = requests.find(
      (r) =>
        r.status === "pending" &&
        ((r.fromUid === currentUser.uid && r.toUid === target.uid) ||
          (r.fromUid === target.uid && r.toUid === currentUser.uid))
    );
    if (duplicate) return alert("Já existe uma solicitação pendente entre vocês.");

    await addDoc(collection(db, "artifacts", APP_ID, "public", "data", "friendRequests"), {
      fromUid: currentUser.uid,
      fromName: currentProfile.username || currentUser.email,
      toUid: target.uid,
      toName: target.username || "Usuário",
      status: "pending",
      createdAt: serverTimestamp(),
    });

    await addDoc(collection(db, "artifacts", APP_ID, "public", "data", "notifications"), {
      recipientUid: target.uid,
      type: "friend_request",
      title: "Nova solicitação de amizade",
      body: `${currentProfile.username || "Alguém"} enviou um pedido de amizade.`,
      read: false,
      createdAt: serverTimestamp(),
    });
    alert("Solicitação enviada!");
  };

  const handleAcceptRequest = async (reqItem) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "friendRequests", reqItem.id), {
      status: "accepted",
    });
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "users", currentUser.uid), {
      friends: arrayUnion(reqItem.fromUid),
    });
    await setDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "users", reqItem.fromUid),
      { friends: arrayUnion(currentUser.uid) },
      { merge: true }
    );
  };

  const handleDeclineOrCancelRequest = async (reqItem, nextStatus) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "friendRequests", reqItem.id), {
      status: nextStatus,
    });
  };

  const handleRemoveFriend = async (targetUid) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "users", currentUser.uid), {
      friends: arrayRemove(targetUid),
    });
    await setDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "users", targetUid),
      { friends: arrayRemove(currentUser.uid) },
      { merge: true }
    );
    if (activePeer?.uid === targetUid) setActivePeer(null);
  };

  const handleToggleMuteDm = async (targetUid) => {
    const isMuted = mutedUids.has(targetUid);
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "users", currentUser.uid), {
      mutedDms: isMuted ? arrayRemove(targetUid) : arrayUnion(targetUid),
    });
  };

  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!dmId || !activePeer?.uid || (!text.trim() && !mediaUrl.trim())) return;

    await addDoc(
      collection(db, "artifacts", APP_ID, "public", "data", "dms", dmId, "messages"),
      {
        text: text.trim(),
        mediaUrl: mediaUrl.trim(),
        senderUid: currentUser.uid,
        senderName: currentProfile.username || currentUser.email,
        replyTo: replyTo ? { id: replyTo.id, text: replyTo.text || "Mídia", senderName: replyTo.senderName } : null,
        reactions: {},
        createdAt: serverTimestamp(),
      }
    );

    await setDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "dms", dmId),
      {
        participants: [currentUser.uid, activePeer.uid],
        lastMessage: text.trim() || "Enviou um anexo",
        lastAt: serverTimestamp(),
        [`unread_${activePeer.uid}`]: true,
        [`unread_${currentUser.uid}`]: false,
      },
      { merge: true }
    );

    if (!mutedUids.has(activePeer.uid)) {
      await addDoc(collection(db, "artifacts", APP_ID, "public", "data", "notifications"), {
        recipientUid: activePeer.uid,
        type: "dm",
        title: `Mensagem de ${currentProfile.username || "Usuário"}`,
        body: text.trim() || "Enviou um arquivo/imagem na conversa privada.",
        read: false,
        createdAt: serverTimestamp(),
      });
    }

    setText("");
    setMediaUrl("");
    setReplyTo(null);
  };

  const handleMarkDmRead = async () => {
    if (!dmId || !currentUser?.uid) return;
    await setDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "dms", dmId),
      { [`unread_${currentUser.uid}`]: false },
      { merge: true }
    );
  };

  const handleSaveEditMessage = async (msgId) => {
    if (!dmId || !editingText.trim()) return;
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "dms", dmId, "messages", msgId),
      { text: editingText.trim(), edited: true }
    );
    setEditingMsgId(null);
    setEditingText("");
  };

  const handleDeleteMessage = async (msgId) => {
    if (!dmId) return;
    await deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "dms", dmId, "messages", msgId));
  };

  const handleReactDm = async (msg, emoji) => {
    if (!dmId) return;
    const count = Number(msg.reactions?.[emoji] || 0);
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "dms", dmId, "messages", msg.id),
      { [`reactions.${emoji}`]: count + 1 }
    );
  };

  const filteredDmMessages = dmMessages.filter((m) =>
    !dmSearch.trim() ? true : (m.text || "").toLowerCase().includes(dmSearch.trim().toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-5xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-bold text-base text-white">Amizades & Mensagens Privadas</h3>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "dms", label: "Conversas Privadas" },
            { id: "friends", label: `Amigos (${friendsList.length})` },
            { id: "add", label: "Adicionar Amigos" },
            { id: "requests", label: `Solicitações (${incomingPending.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                tab === t.id ? "bg-[#5865f2] text-white" : "bg-[#1e1f22] text-zinc-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "add" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-[#1e1f22] rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                placeholder="Pesquisar nome de usuário..."
                className="flex-1 bg-transparent text-xs text-white outline-none"
              />
            </div>
            <div className="space-y-2">
              {searchResults.map((u) => {
                const isFriend = friendUids.has(u.uid);
                const isPending = requests.some(
                  (r) =>
                    r.status === "pending" &&
                    ((r.fromUid === currentUser.uid && r.toUid === u.uid) ||
                      (r.fromUid === u.uid && r.toUid === currentUser.uid))
                );
                return (
                  <div
                    key={u.uid}
                    className="p-3 rounded-xl bg-[#1e1f22] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">{u.username || "Usuário"}</p>
                      <p className="text-[11px] text-zinc-400">{u.bio || u.status || "Online"}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isFriend || isPending}
                      onClick={() => handleSendFriendRequest(u)}
                      className="px-3 py-1.5 rounded-lg bg-[#5865f2] disabled:bg-zinc-700 text-white font-bold flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {isFriend ? "Amigo" : isPending ? "Pendente" : "Enviar Solicitação"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "requests" && (
          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2">
              <p className="font-bold text-white">Recebidas ({incomingPending.length})</p>
              {incomingPending.map((r) => (
                <div key={r.id} className="p-2.5 rounded-lg bg-[#2b2d31] flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.fromName}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAcceptRequest(r)}
                      className="px-2.5 py-1 rounded bg-[#23a559] text-white font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Aceitar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineOrCancelRequest(r, "declined")}
                      className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 font-bold flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Recusar
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2">
              <p className="font-bold text-white">Enviadas ({outgoingPending.length})</p>
              {outgoingPending.map((r) => (
                <div key={r.id} className="p-2.5 rounded-lg bg-[#2b2d31] flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.toName}</span>
                  <button
                    type="button"
                    onClick={() => handleDeclineOrCancelRequest(r, "cancelled")}
                    className="px-2.5 py-1 rounded bg-zinc-700 text-zinc-200 font-bold"
                  >
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "friends" && (
          <div className="space-y-2 text-xs">
            {friendsList.length === 0 ? (
              <p className="text-zinc-400">Nenhum amigo adicionado ainda. Vá em "Adicionar Amigos".</p>
            ) : (
              friendsList.map((f) => (
                <div
                  key={f.uid}
                  className="p-3 rounded-xl bg-[#1e1f22] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-white">{f.username}</p>
                    <p className="text-[11px] text-emerald-400">{f.status || "Online"}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePeer(f);
                        setTab("dms");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold"
                    >
                      Conversar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(f.uid)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 font-bold flex items-center gap-1"
                    >
                      <UserMinus className="w-3.5 h-3.5" /> Remover
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "dms" && (
          <div className="grid md:grid-cols-3 gap-3 min-h-[380px]">
            <div className="bg-[#1e1f22] rounded-xl p-2.5 space-y-1.5 overflow-y-auto">
              <p className="text-[11px] font-bold uppercase text-zinc-400 px-1">Contatos</p>
              {allUsers
                .filter((u) => u.uid !== currentUser.uid)
                .map((u) => {
                  const selected = activePeer?.uid === u.uid;
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => setActivePeer(u)}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between ${
                        selected ? "bg-[#5865f2] text-white font-bold" : "hover:bg-[#2b2d31] text-zinc-200"
                      }`}
                    >
                      <span className="truncate">{u.username || "Usuário"}</span>
                      <span className="text-[10px] opacity-80">{u.status || "Online"}</span>
                    </button>
                  );
                })}
            </div>

            <div className="md:col-span-2 bg-[#1e1f22] rounded-xl p-3 flex flex-col justify-between min-h-[360px]">
              {!activePeer ? (
                <p className="text-xs text-zinc-400 m-auto">Selecione um usuário ao lado para abrir a conversa privada.</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <div>
                      <p className="text-sm font-bold text-white">{activePeer.username}</p>
                      <p className="text-[11px] text-zinc-400">
                        {activePeer.pronouns ? `${activePeer.pronouns} • ` : ""}
                        {activePeer.status || "Online"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        value={dmSearch}
                        onChange={(e) => setDmSearch(e.target.value)}
                        placeholder="Buscar na DM..."
                        className="bg-[#2b2d31] rounded px-2 py-1 text-xs text-white outline-none w-28"
                      />
                      <button
                        type="button"
                        onClick={handleMarkDmRead}
                        className="px-2 py-1 rounded bg-[#2b2d31] text-[11px] text-zinc-300"
                      >
                        Marcar lida
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMuteDm(activePeer.uid)}
                        className="p-1.5 rounded bg-[#2b2d31] text-zinc-300"
                        title="Silenciar/ativar conversa"
                      >
                        {mutedUids.has(activePeer.uid) ? (
                          <BellOff className="w-3.5 h-3.5 text-red-400" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto py-3 space-y-2.5 max-h-64">
                    {filteredDmMessages.map((m) => {
                      const isMine = m.senderUid === currentUser.uid;
                      return (
                        <div key={m.id} className="p-2 rounded-lg bg-[#2b2d31] space-y-1 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-300">
                              {m.senderName} {m.edited && <span className="text-[10px] text-zinc-400">(editada)</span>}
                            </span>
                            <div className="flex items-center gap-1">
                              {["👍", "❤️"].map((em) => (
                                <button
                                  key={em}
                                  type="button"
                                  onClick={() => handleReactDm(m, em)}
                                  className="px-1 rounded bg-[#1e1f22]"
                                >
                                  {em} {m.reactions?.[em] || ""}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setReplyTo(m)}
                                className="p-1 text-zinc-400 hover:text-white"
                                title="Responder"
                              >
                                <Reply className="w-3 h-3" />
                              </button>
                              {isMine && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMsgId(m.id);
                                      setEditingText(m.text || "");
                                    }}
                                    className="p-1 text-zinc-400 hover:text-white"
                                    title="Editar"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(m.id)}
                                    className="p-1 text-red-400 hover:text-red-300"
                                    title="Excluir"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {m.replyTo && (
                            <p className="text-[11px] text-zinc-400 pl-2 border-l-2 border-[#5865f2]">
                              Respondendo a {m.replyTo.senderName}: {m.replyTo.text}
                            </p>
                          )}

                          {editingMsgId === m.id ? (
                            <div className="flex gap-1.5">
                              <input
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                className="flex-1 bg-[#1e1f22] rounded px-2 py-1 text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveEditMessage(m.id)}
                                className="px-2 py-1 rounded bg-[#23a559] text-white font-bold"
                              >
                                Salvar
                              </button>
                            </div>
                          ) : (
                            m.text && <p className="text-zinc-100 break-words">{m.text}</p>
                          )}

                          {m.mediaUrl && (
                            <img src={m.mediaUrl} alt="" className="max-h-40 rounded object-cover" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <form onSubmit={handleSendDm} className="pt-2 border-t border-white/10 space-y-1.5">
                    {replyTo && (
                      <div className="flex items-center justify-between text-[11px] bg-[#2b2d31] px-2.5 py-1 rounded">
                        <span className="truncate text-indigo-300">
                          Respondendo a {replyTo.senderName}: {replyTo.text}
                        </span>
                        <button type="button" onClick={() => setReplyTo(null)}>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <label className="p-2 rounded-lg bg-[#2b2d31] cursor-pointer text-zinc-300 hover:text-white">
                        <Upload className="w-4 h-4" />
                        <input
                          type="file"
                          accept="image/*,.pdf,.txt"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) setMediaUrl(await fileToDataUrl(f));
                          }}
                        />
                      </label>
                      <input
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder={`Mensagem para ${activePeer.username}...`}
                        className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-[#5865f2] text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" /> Enviar
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
