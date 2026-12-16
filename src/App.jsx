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
} from "lucide-react";
import {
  auth,
  ADMIN_PASS,
  RTC_CONFIG,
  colServers,
  colMessages,
  colStore,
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
    if (!user || !newServerName.trim()) return;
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

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!user || !activeServerId || (!msgText.trim() && !msgMedia.trim())) return;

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
    <div className="min-h-screen flex flex-col bg-zinc-100 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      <SakuraEffect active={Boolean(profile.sakuraEnabled)} />
      <audio ref={remoteAudioRef} autoPlay playsInline />

      <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 px-4 flex items-center justify-between gap-2 overflow-x-auto bg-white/90 dark:bg-zinc-950/90 backdrop-blur">
        <div className="flex items-center gap-2.5 shrink-0">
          <Sparkles className="w-5 h-5 text-violet-500" />
          <span className="font-black text-lg tracking-tight">Paradox</span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Coins className="w-3.5 h-3.5" /> {profile.stars ?? 100} StarS
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowFriendsDm(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-200 dark:bg-zinc-800 hover:opacity-90 flex items-center gap-1.5"
          >
            <Users className="w-4 h-4 text-violet-400" /> Amigos & DMs
          </button>

          <button
            onClick={() => setShowModModal(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-200 dark:bg-zinc-800 hover:opacity-90 flex items-center gap-1.5"
          >
            <Shield className="w-4 h-4 text-amber-400" /> Moderação
          </button>

          <button
            onClick={() => setShowSettingsModal(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-200 dark:bg-zinc-800 hover:opacity-90 flex items-center gap-1.5"
          >
            <Settings className="w-4 h-4 text-emerald-400" /> Perfil
          </button>

          <button
            onClick={() => setShowStore((v) => !v)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-1.5"
          >
            <Store className="w-4 h-4" /> Loja StarS
          </button>

          <button
            onClick={() => setShowAdminGate(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-200 dark:bg-zinc-800 hover:opacity-90 flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-violet-400" /> Admin
          </button>

          <button
            onClick={() => setDarkMode((d) => !d)}
            className="p-2 rounded-xl bg-zinc-200 dark:bg-zinc-800"
            title="Alternar tema"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <button
              onClick={() => signOut(auth)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          ) : (
            <button
              onClick={() => setShowAuth(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              Entrar
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0">
        <aside className="md:col-span-2 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 p-3 flex md:flex-col gap-2 overflow-x-auto bg-zinc-50 dark:bg-zinc-950">
          {servers.map((srv) => (
            <button
              key={srv.id}
              onClick={() => setActiveServerId(srv.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold text-left truncate shrink-0 transition ${
                srv.id === activeServerId
                  ? "bg-violet-600 text-white"
                  : "bg-zinc-200/70 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300"
              }`}
            >
              {srv.name}
            </button>
          ))}
          <form onSubmit={handleCreateServer} className="flex gap-1.5 mt-auto shrink-0">
            <input
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
              placeholder="Novo servidor..."
              className="w-28 md:w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 py-1.5 text-xs"
            />
            <button className="p-1.5 rounded-lg bg-violet-600 text-white">
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </aside>

        <aside className="md:col-span-3 border-b md:border-b-0 md:border-r border-zinc-200 dark:border-zinc-800 p-3 space-y-2 bg-white/60 dark:bg-zinc-900/40">
          <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 px-2">
            {activeServer ? activeServer.name : "Canais Paradox"}
          </p>
          {channels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => {
                setActiveChannelId(ch.id);
                if (ch.type === "voice" || ch.type === "video") setInCall(true);
              }}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                ch.id === activeChannelId
                  ? "bg-violet-600/20 text-violet-400 border border-violet-500/30"
                  : "hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60"
              }`}
            >
              {ch.type === "voice" ? (
                <Volume2 className="w-4 h-4" />
              ) : ch.type === "video" ? (
                <Video className="w-4 h-4" />
              ) : (
                <Hash className="w-4 h-4" />
              )}
              <span>{ch.name}</span>
            </button>
          ))}

          <div className="pt-3 mt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Chamada: {inCall ? "Conectado" : "Desconectado"}</span>
              <button
                onClick={() => setInCall((c) => !c)}
                className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px]"
              >
                {inCall ? "Sair" : "Entrar"}
              </button>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setMicOn((m) => !m)}
                className="flex-1 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs flex items-center justify-center gap-1"
              >
                {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
                Mic
              </button>
              <button
                onClick={() => setCamOn((c) => !c)}
                className="flex-1 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs flex items-center justify-center gap-1"
              >
                {camOn ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5 text-red-400" />}
                Cam
              </button>
            </div>
            <button
              onClick={handleOpenMobileQr}
              className="w-full py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 border border-violet-500/40 text-violet-300 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <QrCode className="w-4 h-4" /> Microfone / Câmera pelo Celular
            </button>
          </div>
        </aside>

        <section className="md:col-span-7 flex flex-col justify-between p-4 space-y-3">
          {inCall && (
            <div className="p-3 rounded-2xl bg-zinc-900 border border-violet-500/30 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-violet-300">Palco da Chamada</span>
                <span className="text-zinc-400">{bridgeStatus}</span>
              </div>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full max-h-56 rounded-xl bg-black object-cover"
              />
            </div>
          )}

          <div className="space-y-3 overflow-y-auto max-h-[55vh] pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-10">
                Nenhuma mensagem neste canal ainda. Comece a conversa!
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-violet-400">{m.authorName}</span>
                  </div>
                  {m.text && <p className="text-sm">{m.text}</p>}
                  {m.mediaUrl && (
                    <img src={m.mediaUrl} alt="mídia" className="max-h-60 rounded-lg object-cover" />
                  )}
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSendMessage}
            className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2"
          >
            <div className="flex gap-2">
              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={`Conversar em #${activeChannelId}...`}
                className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
              <label
                className="p-2.5 rounded-xl bg-zinc-200 dark:bg-zinc-800 cursor-pointer"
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
              <button className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm flex items-center gap-1">
                <Send className="w-4 h-4" /> Enviar
              </button>
            </div>
            <input
              value={msgMedia}
              onChange={(e) => setMsgMedia(e.target.value)}
              placeholder="Ou cole uma URL de imagem/gif (opcional)"
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs"
            />
          </form>
        </section>
      </div>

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
            <p className="text-xs text-violet-300 font-medium">{bridgeStatus}</p>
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