import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  setDoc,
  addDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  increment,
  arrayUnion,
} from "firebase/firestore";
import { QRCodeCanvas } from "qrcode.react";
import {
  Hash,
  Send,
  Upload,
  Search,
  Sun,
  Moon,
  X,
  SmilePlus,
} from "lucide-react";
import {
  db,
  auth,
  APP_ID,
  ADMIN_PASS,
  RTC_CONFIG,
  colServers,
  colMessages,
  colStore,
  colAllUsers,
  docUser,
  docBridge,
} from "./config/firebase";
import { fileToDataUrl } from "./utils/media";
import SakuraEffect from "./components/SakuraEffect";
import MobileCameraMicBridge from "./components/MobileCameraMicBridge";
import DiscordServerRail from "./components/DiscordServerRail";
import DiscordChannelSidebar from "./components/DiscordChannelSidebar";
import DiscordMembersSidebar from "./components/DiscordMembersSidebar";
import StoreModal from "./components/StoreModal";
import { AuthModal, AdminGateModal } from "./components/AuthModals";
import AdminPanelModal from "./components/AdminPanelModal";
import FriendsAndDmModal from "./components/FriendsAndDmModal";
import ServerModerationModal from "./components/ServerModerationModal";
import ProfileSettingsModal from "./components/ProfileSettingsModal";

export default function App() {
  const bridgeParam = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("bridge") || "";
  }, []);

  if (bridgeParam) {
    return <MobileCameraMicBridge bridgeId={bridgeParam} />;
  }

  const [darkMode, setDarkMode] = useState(true);
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [profile, setProfile] = useState({
    username: "Visitante",
    stars: 100,
    avatar: "",
    banner: "",
    bio: "",
    status: "Online",
    sakuraEnabled: true,
    isGlobalAdmin: false,
    friends: [],
    blockedUsers: [],
  });

  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  const [servers, setServers] = useState([]);
  const [activeServerId, setActiveServerId] = useState("");
  const [activeChannelId, setActiveChannelId] = useState("geral");
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [msgText, setMsgText] = useState("");
  const [msgMedia, setMsgMedia] = useState("");
  const [newServerName, setNewServerName] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState("text");

  const [storeItems, setStoreItems] = useState([]);
  const [showStore, setShowStore] = useState(false);
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("150");
  const [itemKind, setItemKind] = useState("sakura");

  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [mobileBridgeId, setMobileBridgeId] = useState("");
  const [bridgeStatus, setBridgeStatus] = useState("Aguardando leitura do QR Code...");
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [showAdminGate, setShowAdminGate] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [showFriendsDm, setShowFriendsDm] = useState(false);
  const [showModModal, setShowModModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await setDoc(
          docUser(u.uid),
          {
            username: u.displayName || u.email?.split("@")[0] || "Membro",
            email: u.email || "",
            avatar: u.photoURL || "",
          },
          { merge: true }
        );
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile({
        username: "Visitante",
        stars: 100,
        avatar: "",
        banner: "",
        bio: "",
        status: "Online",
        sakuraEnabled: true,
        isGlobalAdmin: false,
        friends: [],
        blockedUsers: [],
      });
      return;
    }
    return onSnapshot(docUser(user.uid), (snap) => {
      if (snap.exists()) {
        setProfile((prev) => ({ ...prev, ...snap.data() }));
      }
    });
  }, [user]);

  useEffect(() => {
    return onSnapshot(colAllUsers(), (snap) => {
      setAllUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    return onSnapshot(colServers(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setServers(list);
      if (list.length > 0 && !activeServerId) {
        setActiveServerId(list[0].id);
      }
    });
  }, [activeServerId]);

  useEffect(() => {
    if (!activeServerId || !activeChannelId) return;
    return onSnapshot(colMessages(activeServerId, activeChannelId), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setMessages(list);
    });
  }, [activeServerId, activeChannelId]);

  useEffect(() => {
    return onSnapshot(colStore(), (snap) => {
      setStoreItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, []);

  useEffect(() => {
    if (!mobileBridgeId) return;
    const pc = new RTCPeerConnection(RTC_CONFIG);

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
        if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStream;
        setBridgeStatus("Áudio/vídeo do celular recebido na chamada!");
      }
    };

    const bridgeRef = docBridge(mobileBridgeId);

    pc.onicecandidate = async (event) => {
      if (event.candidate) {
        await updateDoc(bridgeRef, {
          iceCandidatesFromPc: arrayUnion(event.candidate.toJSON()),
        });
      }
    };

    const unsub = onSnapshot(bridgeRef, async (snap) => {
      const data = snap.data();
      if (!data) return;
      if (data.mobileConnected) setBridgeStatus("Celular conectado! Negociando mídia...");
      if (data.offer && !pc.currentRemoteDescription) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await updateDoc(bridgeRef, {
          answer: { type: answer.type, sdp: answer.sdp },
        });
      }
      if (Array.isArray(data.iceCandidatesFromMobile)) {
        for (const cand of data.iceCandidatesFromMobile) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          } catch (_) {}
        }
      }
    });

    return () => {
      unsub();
      pc.close();
    };
  }, [mobileBridgeId]);

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) || null,
    [servers, activeServerId]
  );

  const channels = useMemo(
    () =>
      activeServer?.channels || [
        { id: "geral", name: "geral", type: "text" },
        { id: "voz-principal", name: "Voz Principal", type: "voice" },
        { id: "video-sala", name: "Reunião & Tela", type: "video" },
      ],
    [activeServer]
  );

  const activeChannel = useMemo(
    () =>
      channels.find((c) => c.id === activeChannelId) ||
      channels[0] || { id: "geral", name: "geral", type: "text" },
    [channels, activeChannelId]
  );

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        (m.text || "").toLowerCase().includes(q) ||
        (m.authorName || "").toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthMsg("");
    try {
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (usernameInput.trim()) {
          await updateProfile(cred.user, { displayName: usernameInput.trim() });
        }
        await setDoc(
          docUser(cred.user.uid),
          {
            username: usernameInput.trim() || email.split("@")[0],
            stars: 250,
            status: "Online",
            sakuraEnabled: true,
            isGlobalAdmin: false,
            createdAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      setShowAuth(false);
    } catch (err) {
      setAuthMsg(err.message || "Erro na autenticação.");
    }
  };

  const handleGoogleLogin = async () => {
    setAuthMsg("");
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider());
      await setDoc(
        docUser(cred.user.uid),
        {
          username: cred.user.displayName || cred.user.email?.split("@")[0] || "Membro",
          status: "Online",
          stars: 250,
          sakuraEnabled: true,
        },
        { merge: true }
      );
      setShowAuth(false);
    } catch (err) {
      setAuthMsg(err.message || "Erro ao entrar com Google.");
    }
  };

  const handleCreateServer = async (e) => {
    e.preventDefault();
    if (!newServerName.trim()) return;
    if (!user) {
      setShowAuth(true);
      return;
    }
    const ref = await addDoc(colServers(), {
      name: newServerName.trim(),
      ownerId: user.uid,
      roles: [{ id: "owner", name: "Dono", color: "#5865f2" }],
      blockedWords: [],
      bannedUsers: [],
      channels: [
        { id: "geral", name: "geral", type: "text" },
        { id: "voz-principal", name: "Voz Principal", type: "voice" },
        { id: "video-sala", name: "Reunião & Tela", type: "video" },
      ],
      createdAt: serverTimestamp(),
    });
    setNewServerName("");
    setActiveServerId(ref.id);
    setActiveChannelId("geral");
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();
    if (!activeServer || !newChannelName.trim()) return;
    const cleanName = newChannelName.trim().toLowerCase().replace(/\s+/g, "-");
    const newCh = {
      id: `${cleanName}-${Date.now().toString(36).slice(-3)}`,
      name: cleanName,
      type: newChannelType,
    };
    const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id);
    await updateDoc(serverRef, {
      channels: [...channels, newCh],
    });
    setNewChannelName("");
    setActiveChannelId(newCh.id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowAuth(true);
      return;
    }
    if (!activeServerId || (!msgText.trim() && !msgMedia.trim())) return;

    const blocked = activeServer?.blockedWords || [];
    const lowerText = msgText.trim().toLowerCase();
    if (blocked.some((word) => word && lowerText.includes(word))) {
      alert("Mensagem bloqueada pelo filtro de automoderação do servidor.");
      return;
    }

    await addDoc(colMessages(activeServerId, activeChannelId), {
      text: msgText.trim(),
      mediaUrl: msgMedia.trim(),
      authorId: user.uid,
      authorName: profile.username || user.email,
      authorAvatar: profile.avatar || "",
      reactions: {},
      createdAt: serverTimestamp(),
    });
    setMsgText("");
    setMsgMedia("");
  };

  const handleReactMessage = async (message, emoji) => {
    if (!user || !activeServerId || !activeChannelId) return;
    const msgRef = doc(
      db,
      "artifacts",
      APP_ID,
      "public",
      "data",
      "servers",
      activeServerId,
      "channels",
      activeChannelId,
      "messages",
      message.id
    );
    const currentCount = Number(message.reactions?.[emoji] || 0);
    await updateDoc(msgRef, {
      [`reactions.${emoji}`]: currentCount + 1,
    });
  };

  const handleUploadFile = async (e, onDone) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onDone(await fileToDataUrl(file));
  };

  const handleOpenMobileQr = async () => {
    const sessionId = `pdx-${Date.now().toString(36)}`;
    setMobileBridgeId(sessionId);
    setBridgeStatus("Aguardando leitura do QR Code...");
    setInCall(true);
    setShowQrModal(true);
    await setDoc(docBridge(sessionId), {
      createdAt: serverTimestamp(),
      active: true,
    });
  };

  const handleBuyItem = async (item) => {
    if (!user) return setShowAuth(true);
    const cost = Number(item.price) || 0;
    if ((profile.stars || 0) < cost) return alert("StarS insuficientes!");
    await updateDoc(docUser(user.uid), {
      stars: increment(-cost),
      inventory: arrayUnion(item.id),
      sakuraEnabled: item.kind === "sakura" ? true : profile.sakuraEnabled,
    });
    alert(`Comprou "${item.name}" por ${cost} StarS!`);
  };

  const handleCreateStoreItem = async (e) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    await addDoc(colStore(), {
      name: itemName.trim(),
      price: Number(itemPrice) || 100,
      kind: itemKind,
      createdAt: serverTimestamp(),
    });
    setItemName("");
  };

  const handleUnlockAdmin = async (e) => {
    e.preventDefault();
    if (adminPassInput.trim() !== ADMIN_PASS) return alert("Senha do painel admin incorreta.");
    if (user) {
      await setDoc(
        docUser(user.uid),
        { isGlobalAdmin: true, stars: increment(1000) },
        { merge: true }
      );
    }
    setAdminPassInput("");
    setShowAdminGate(false);
    setShowAdminPanel(true);
  };

  const qrBridgeUrl = `${window.location.origin}/?bridge=${mobileBridgeId}`;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#313338] text-[#dbdee1]">
      <SakuraEffect active={Boolean(profile.sakuraEnabled)} />
      <audio ref={remoteAudioRef} autoPlay playsInline />

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        <DiscordServerRail
          servers={servers}
          activeServerId={activeServerId}
          onSelectServer={setActiveServerId}
          onOpenFriendsDm={() => setShowFriendsDm(true)}
          onOpenExplore={() => setShowStore(true)}
          newServerName={newServerName}
          setNewServerName={setNewServerName}
          onCreateServer={handleCreateServer}
        />

        <DiscordChannelSidebar
          activeServer={activeServer}
          channels={channels}
          activeChannelId={activeChannelId}
          onSelectChannel={(ch) => {
            setActiveChannelId(ch.id);
            if (ch.type === "voice" || ch.type === "video") setInCall(true);
          }}
          newChannelName={newChannelName}
          setNewChannelName={setNewChannelName}
          newChannelType={newChannelType}
          setNewChannelType={setNewChannelType}
          onCreateChannel={handleCreateChannel}
          onOpenModeration={() => setShowModModal(true)}
          inCall={inCall}
          onToggleCall={() => setInCall((c) => !c)}
          micOn={micOn}
          onToggleMic={() => setMicOn((m) => !m)}
          camOn={camOn}
          onToggleCam={() => setCamOn((c) => !c)}
          onOpenMobileQr={handleOpenMobileQr}
          user={user}
          profile={profile}
          onOpenFriendsDm={() => setShowFriendsDm(true)}
          onOpenStore={() => setShowStore(true)}
          onOpenSettingsOrAuth={() => (user ? setShowSettingsModal(true) : setShowAuth(true))}
          onOpenAdminGate={() => setShowAdminGate(true)}
          onLogout={() => signOut(auth)}
        />

        {/* ÁREA CENTRAL DE CHAT ESTILO DISCORD */}
        <section className="flex-1 flex flex-col justify-between bg-white dark:bg-[#313338] text-zinc-900 dark:text-[#dbdee1] min-h-0">
          {/* HEADER DO CANAL + BUSCA */}
          <div className="h-12 shrink-0 px-4 border-b border-black/25 flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <Hash className="w-5 h-5 text-[#949ba4] shrink-0" />
              <span className="font-bold text-sm text-white truncate">
                {activeChannel?.name || "geral"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5 bg-[#1e1f22] px-2.5 py-1 rounded text-xs text-zinc-300">
                <Search className="w-3.5 h-3.5 text-[#949ba4]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar"
                  className="bg-transparent outline-none w-28 focus:w-36 transition-all text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-1.5 rounded hover:bg-[#35373c] text-zinc-300 hover:text-white"
                title="Alternar tema"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={() => setShowAuth(true)}
                  className="px-3 py-1 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-bold"
                >
                  Entrar
                </button>
              )}
            </div>
          </div>

          {/* MENSAGENS */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
            {inCall && (
              <div className="p-3 rounded-lg bg-[#1e1f22] border border-[#5865f2]/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">Chamada Ativa</span>
                  <span className="text-[#949ba4]">{bridgeStatus}</span>
                </div>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full max-h-56 rounded bg-black object-cover"
                />
              </div>
            )}

            {visibleMessages.length === 0 ? (
              <div className="py-12 text-center space-y-1">
                <p className="text-base font-bold text-white">
                  Bem-vindo ao #{activeChannel?.name || "geral"}!
                </p>
                <p className="text-xs text-[#949ba4]">
                  Este é o começo da conversa neste canal.
                </p>
              </div>
            ) : (
              visibleMessages.map((m) => (
                <div
                  key={m.id}
                  className="group flex items-start gap-3.5 px-2 py-1 -mx-2 rounded hover:bg-[#2e3035] transition"
                >
                  {m.authorAvatar ? (
                    <img
                      src={m.authorAvatar}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover shrink-0 mt-0.5"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#5865f2] text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {(m.authorName || "U")[0].toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white hover:underline cursor-pointer">
                        {m.authorName}
                      </span>
                      <div className="opacity-70 group-hover:opacity-100 flex items-center gap-1">
                        {["🔥", "💜", "😂"].map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleReactMessage(m, emoji)}
                            className="text-xs px-1.5 py-0.5 rounded bg-[#2b2d31] hover:bg-[#404249]"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>

                    {m.text && (
                      <p className="text-[14px] leading-snug text-[#dbdee1] break-words">
                        {m.text}
                      </p>
                    )}

                    {m.mediaUrl && (
                      <img
                        src={m.mediaUrl}
                        alt=""
                        className="max-h-64 rounded-lg object-cover border border-black/20"
                      />
                    )}

                    {m.reactions && Object.keys(m.reactions).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Object.entries(m.reactions).map(([em, count]) =>
                          count > 0 ? (
                            <button
                              key={em}
                              type="button"
                              onClick={() => handleReactMessage(m, em)}
                              className="px-2 py-0.5 rounded bg-[#2b2d31] border border-[#5865f2]/50 text-xs flex items-center gap-1 text-zinc-200"
                            >
                              <span>{em}</span>
                              <span className="font-bold">{count}</span>
                            </button>
                          ) : null
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* CAIXA DE MENSAGEM ESTILO DISCORD */}
          <form onSubmit={handleSendMessage} className="px-4 pb-4 pt-1 shrink-0 space-y-1.5">
            <div className="flex items-center gap-2 bg-[#383a40] rounded-lg px-3 py-2">
              <label
                className="p-1 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                title="Enviar imagem do aparelho"
              >
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadFile(e, setMsgMedia)}
                />
              </label>

              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={`Conversar em #${activeChannel?.name || "geral"}`}
                className="flex-1 bg-transparent text-sm text-[#dbdee1] placeholder:text-[#87898c] outline-none"
              />

              <button
                type="button"
                onClick={() => setMsgText((t) => `${t} ✨`)}
                className="p-1 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white"
                title="Adicionar emoji"
              >
                <SmilePlus className="w-4 h-4" />
              </button>

              <button
                type="submit"
                className="px-3 py-1 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white font-bold text-xs flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Enviar
              </button>
            </div>

            {msgMedia && (
              <div className="flex items-center justify-between bg-[#2b2d31] px-3 py-1.5 rounded text-xs">
                <span className="truncate text-indigo-300">Mídia anexada pronta para envio</span>
                <button
                  type="button"
                  onClick={() => setMsgMedia("")}
                  className="text-zinc-400 hover:text-white"
                >
                  Remover
                </button>
              </div>
            )}

            <input
              value={msgMedia}
              onChange={(e) => setMsgMedia(e.target.value)}
              placeholder="Ou cole uma URL de imagem/GIF (opcional)"
              className="w-full bg-[#2b2d31] text-xs text-zinc-200 placeholder:text-[#87898c] rounded px-3 py-1.5 outline-none"
            />
          </form>
        </section>

        <DiscordMembersSidebar members={allUsers} />
      </div>

      {/* MODAIS */}
      <StoreModal
        open={showStore}
        onClose={() => setShowStore(false)}
        storeItems={storeItems}
        onBuyItem={handleBuyItem}
      />

      {showQrModal && mobileBridgeId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#2b2d31] border border-white/10 rounded-xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Conectar Celular na Call</h3>
              <button type="button" onClick={() => setShowQrModal(false)}>
                <X className="w-5 h-5 text-zinc-400 hover:text-white" />
              </button>
            </div>
            <p className="text-xs text-[#949ba4]">
              Escaneie este QR Code com a câmera do celular para usar o microfone e a câmera dele nesta chamada.
            </p>
            <div className="flex justify-center p-4 bg-white rounded-xl w-fit mx-auto">
              <QRCodeCanvas value={qrBridgeUrl} size={180} />
            </div>
            <p className="text-xs text-indigo-300 font-medium">{bridgeStatus}</p>
            <p className="text-[11px] font-mono text-zinc-400 break-all">{qrBridgeUrl}</p>
          </div>
        </div>
      )}

      <AuthModal
        open={showAuth}
        onClose={() => setShowAuth(false)}
        isRegister={isRegister}
        setIsRegister={setIsRegister}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        usernameInput={usernameInput}
        setUsernameInput={setUsernameInput}
        authMsg={authMsg}
        onEmailSubmit={handleEmailAuth}
        onGoogleLogin={handleGoogleLogin}
      />

      <AdminGateModal
        open={showAdminGate}
        onClose={() => setShowAdminGate(false)}
        adminPassInput={adminPassInput}
        setAdminPassInput={setAdminPassInput}
        onSubmit={handleUnlockAdmin}
      />

      <AdminPanelModal
        open={showAdminPanel}
        onClose={() => setShowAdminPanel(false)}
        itemName={itemName}
        setItemName={setItemName}
        itemPrice={itemPrice}
        setItemPrice={setItemPrice}
        itemKind={itemKind}
        setItemKind={setItemKind}
        onCreateItem={handleCreateStoreItem}
      />

      <FriendsAndDmModal
        open={showFriendsDm}
        onClose={() => setShowFriendsDm(false)}
        currentUser={user}
        currentProfile={profile}
      />

      <ServerModerationModal
        open={showModModal}
        onClose={() => setShowModModal(false)}
        server={activeServer}
        currentUser={user}
      />

      <ProfileSettingsModal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        user={user}
        profile={profile}
      />
    </div>
  );
}