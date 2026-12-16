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
  Volume2,
  Video,
  Plus,
  Send,
  ShieldCheck,
  Shield,
  Sparkles,
  Store,
  LogOut,
  QrCode,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Sun,
  Moon,
  Upload,
  Coins,
  X,
  Users,
  Settings,
  MessageSquare,
} from "lucide-react";
import {
  auth,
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
    () => channels.find((c) => c.id === activeChannelId) || channels[0] || { id: "geral", name: "geral", type: "text" },
    [channels, activeChannelId]
  );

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
    if (!user || !newServerName.trim()) {
      if (!user) setShowAuth(true);
      return;
    }
    const ref = await addDoc(colServers(), {
      name: newServerName.trim(),
      ownerId: user.uid,
      roles: [{ id: "owner", name: "Dono", color: "#a855f7" }],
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
    const serverRef = doc(db, "artifacts", "paradox_v2", "public", "data", "servers", activeServer.id);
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
      createdAt: serverTimestamp(),
    });
    setMsgText("");
    setMsgMedia("");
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
    <div className="h-screen flex flex-col overflow-hidden bg-zinc-100 dark:bg-[#1e1f22] text-zinc-900 dark:text-zinc-100">
      <SakuraEffect active={Boolean(profile.sakuraEnabled)} />
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {/* TOP BAR COMPACTA ESTILO DISCORD */}
      <header className="h-11 shrink-0 border-b border-zinc-200 dark:border-zinc-900 px-3 flex items-center justify-between bg-white dark:bg-[#1e1f22]">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span className="font-black text-sm tracking-tight">PARADOX</span>
          <span className="text-[11px] text-zinc-400 hidden sm:inline">
            / {activeServer?.name || "Sem servidor"} / #{activeChannel?.name || "geral"}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Coins className="w-3 h-3" /> {profile.stars ?? 100} StarS
          </span>
          <button
            onClick={() => setDarkMode((d) => !d)}
            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800"
            title="Tema escuro/claro"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* LAYOUT DE COLUNAS DISCORD */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* 1. RAIL DE SERVIDORES (ESQUERDA) */}
        <aside className="w-full md:w-[72px] shrink-0 bg-zinc-200/80 dark:bg-[#1e1f22] border-b md:border-b-0 md:border-r border-zinc-300 dark:border-zinc-900 p-2 flex md:flex-col items-center gap-2 overflow-x-auto md:overflow-y-auto">
          <button
            onClick={() => setShowFriendsDm(true)}
            className="w-11 h-11 rounded-2xl hover:rounded-xl transition-all bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shrink-0"
            title="Mensagens Diretas e Amigos"
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          <div className="w-8 h-[2px] bg-zinc-400/30 hidden md:block shrink-0" />

          {servers.map((srv) => {
            const selected = srv.id === activeServerId;
            return (
              <button
                key={srv.id}
                onClick={() => setActiveServerId(srv.id)}
                title={srv.name}
                className={`w-11 h-11 shrink-0 font-black text-xs flex items-center justify-center transition-all ${
                  selected
                    ? "rounded-xl bg-indigo-500 text-white"
                    : "rounded-3xl hover:rounded-xl bg-zinc-300 dark:bg-[#313338] text-zinc-700 dark:text-zinc-200"
                }`}
              >
                {(srv.name || "PX").slice(0, 2).toUpperCase()}
              </button>
            );
          })}

          <form onSubmit={handleCreateServer} className="flex md:flex-col items-center gap-1 shrink-0 mt-auto">
            <input
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
              placeholder="Servidor"
              className="w-20 md:w-14 bg-white dark:bg-[#2b2d31] border border-zinc-400/30 dark:border-zinc-700 rounded-lg px-1.5 py-1 text-[10px] text-center"
            />
            <button
              type="submit"
              title="Criar servidor"
              className="w-9 h-9 rounded-2xl hover:rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </aside>

        {/* 2. COLUNA DE CANAIS + CALL + BARRA DO USUÁRIO */}
        <aside className="w-full md:w-60 shrink-0 bg-zinc-100 dark:bg-[#2b2d31] border-b md:border-b-0 md:border-r border-zinc-300 dark:border-zinc-900 flex flex-col justify-between min-h-0">
          <div className="p-3 space-y-3 overflow-y-auto flex-1">
            <div className="flex items-center justify-between border-b border-zinc-300/60 dark:border-zinc-800 pb-2">
              <h2 className="font-bold text-sm truncate">
                {activeServer ? activeServer.name : "Servidor Paradox"}
              </h2>
              {activeServer && (
                <button
                  onClick={() => setShowModModal(true)}
                  className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-white"
                  title="Moderação e cargos"
                >
                  <Shield className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 px-1">
                Canais
              </p>
              {channels.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    setActiveChannelId(ch.id);
                    if (ch.type === "voice" || ch.type === "video") setInCall(true);
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition ${
                    ch.id === activeChannelId
                      ? "bg-zinc-300/80 dark:bg-[#404249] text-zinc-950 dark:text-white font-semibold"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#35373c]"
                  }`}
                >
                  {ch.type === "voice" ? (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  ) : ch.type === "video" ? (
                    <Video className="w-4 h-4 shrink-0" />
                  ) : (
                    <Hash className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{ch.name}</span>
                </button>
              ))}
            </div>

            {activeServer && (
              <form onSubmit={handleCreateChannel} className="pt-2 border-t border-zinc-300/50 dark:border-zinc-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-zinc-500 px-1">Novo Canal</p>
                <div className="flex gap-1">
                  <input
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="nome-canal"
                    className="flex-1 min-w-0 bg-white dark:bg-[#1e1f22] border border-zinc-300 dark:border-zinc-800 rounded px-2 py-1 text-xs"
                  />
                  <select
                    value={newChannelType}
                    onChange={(e) => setNewChannelType(e.target.value)}
                    className="bg-white dark:bg-[#1e1f22] border border-zinc-300 dark:border-zinc-800 rounded px-1 py-1 text-[11px]"
                  >
                    <option value="text">#</option>
                    <option value="voice">Voz</option>
                    <option value="video">Vídeo</option>
                  </select>
                  <button
                    type="submit"
                    className="px-2 rounded bg-indigo-600 text-white text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* PAINEL DE CHAMADA + QR CODE CELULAR */}
          <div className="p-2.5 bg-zinc-200/70 dark:bg-[#232428] border-t border-zinc-300 dark:border-zinc-900 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-bold ${inCall ? "text-emerald-400" : "text-zinc-400"}`}>
                {inCall ? "● Em chamada" : "○ Fora da call"}
              </span>
              <button
                type="button"
                onClick={() => setInCall((c) => !c)}
                className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold"
              >
                {inCall ? "Sair" : "Entrar"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setMicOn((m) => !m)}
                className="py-1 rounded bg-white dark:bg-[#2b2d31] text-[11px] font-semibold flex items-center justify-center gap-1"
              >
                {micOn ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
                Mic
              </button>
              <button
                type="button"
                onClick={() => setCamOn((c) => !c)}
                className="py-1 rounded bg-white dark:bg-[#2b2d31] text-[11px] font-semibold flex items-center justify-center gap-1"
              >
                {camOn ? <Camera className="w-3.5 h-3.5 text-indigo-400" /> : <CameraOff className="w-3.5 h-3.5 text-red-400" />}
                Cam
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpenMobileQr}
              className="w-full py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-[11px] font-bold flex items-center justify-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" /> Mic / Câmera via QR
            </button>
          </div>

          {/* BARRA INFERIOR DO USUÁRIO ESTILO DISCORD */}
          <div className="p-2 bg-zinc-300/80 dark:bg-[#1e1f22] border-t border-zinc-300 dark:border-zinc-900 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {(profile.username || "V")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{profile.username}</p>
                <p className="text-[10px] text-emerald-400 truncate">{profile.status || "Online"}</p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={() => setShowFriendsDm(true)}
                className="p-1.5 rounded hover:bg-zinc-400/30 dark:hover:bg-zinc-800"
                title="Amigos e DMs"
              >
                <Users className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowStore((s) => !s)}
                className="p-1.5 rounded hover:bg-zinc-400/30 dark:hover:bg-zinc-800"
                title="Loja StarS"
              >
                <Store className="w-3.5 h-3.5 text-amber-400" />
              </button>
              <button
                onClick={() => (user ? setShowSettingsModal(true) : setShowAuth(true))}
                className="p-1.5 rounded hover:bg-zinc-400/30 dark:hover:bg-zinc-800"
                title={user ? "Configurações de Perfil" : "Entrar na conta"}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowAdminGate(true)}
                className="p-1.5 rounded hover:bg-zinc-400/30 dark:hover:bg-zinc-800"
                title="Painel Admin"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              </button>
              {user && (
                <button
                  onClick={() => signOut(auth)}
                  className="p-1.5 rounded hover:bg-red-500/20 text-red-400"
                  title="Sair"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* 3. ÁREA PRINCIPAL DE CONVERSA (CENTRO) */}
        <section className="flex-1 flex flex-col justify-between bg-white dark:bg-[#313338] min-h-0">
          <div className="h-11 shrink-0 px-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Hash className="w-4 h-4 text-zinc-400" />
              <span>{activeChannel?.name || "geral"}</span>
            </div>
            {!user && (
              <button
                onClick={() => setShowAuth(true)}
                className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
              >
                Entrar / Criar Conta
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
            {inCall && (
              <div className="p-3 rounded-xl bg-zinc-900 border border-indigo-500/30 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-indigo-300">Chamada ao Vivo</span>
                  <span className="text-zinc-400">{bridgeStatus}</span>
                </div>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full max-h-56 rounded-lg bg-black object-cover"
                />
              </div>
            )}

            {messages.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-10">
                Nenhuma mensagem neste canal ainda. Escreva a primeira!
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="flex items-start gap-3">
                  {m.authorAvatar ? (
                    <img
                      src={m.authorAvatar}
                      alt=""
                      className="w-9 h-9 rounded-full object-cover shrink-0 mt-0.5"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {(m.authorName || "U")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold text-indigo-400">{m.authorName}</p>
                    {m.text && <p className="text-sm text-zinc-800 dark:text-zinc-100 break-words">{m.text}</p>}
                    {m.mediaUrl && (
                      <img src={m.mediaUrl} alt="" className="max-h-60 rounded-lg object-cover" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5 shrink-0"
          >
            <div className="flex gap-2">
              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={`Conversar em #${activeChannel?.name || "geral"}`}
                className="flex-1 bg-zinc-100 dark:bg-[#383a40] rounded-lg px-3 py-2 text-sm outline-none"
              />
              <label
                className="p-2 rounded-lg bg-zinc-200 dark:bg-[#383a40] hover:opacity-90 cursor-pointer flex items-center"
                title="Enviar foto do aparelho"
              >
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadFile(e, setMsgMedia)}
                />
              </label>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" /> Enviar
              </button>
            </div>
            <input
              value={msgMedia}
              onChange={(e) => setMsgMedia(e.target.value)}
              placeholder="URL de imagem/GIF (opcional)"
              className="w-full bg-zinc-100 dark:bg-[#2b2d31] rounded-lg px-3 py-1 text-xs outline-none"
            />
          </form>
        </section>

        {/* 4. PAINEL DE MEMBROS (DIREITA, DESKTOP) */}
        <aside className="hidden lg:flex w-56 shrink-0 flex-col bg-zinc-100 dark:bg-[#2b2d31] border-l border-zinc-300 dark:border-zinc-900 p-3 space-y-2 overflow-y-auto">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            Membros — {allUsers.length}
          </p>
          {allUsers.map((u) => (
            <div key={u.uid} className="flex items-center gap-2 py-1">
              <div className="w-7 h-7 rounded-full bg-zinc-700 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {(u.username || "M")[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{u.username || "Membro"}</p>
                <p className="text-[10px] text-emerald-400 truncate">{u.status || "Online"}</p>
              </div>
            </div>
          ))}
        </aside>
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
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Conectar Celular na Call</h3>
              <button onClick={() => setShowQrModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Escaneie este QR Code com a câmera do celular para usar o microfone e a câmera dele nesta chamada.
            </p>
            <div className="flex justify-center p-4 bg-white rounded-2xl w-fit mx-auto">
              <QRCodeCanvas value={qrBridgeUrl} size={180} />
            </div>
            <p className="text-xs text-indigo-300 font-medium">{bridgeStatus}</p>
            <p className="text-[11px] font-mono text-zinc-500 break-all">{qrBridgeUrl}</p>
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