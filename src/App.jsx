import React, { useState, useEffect, useMemo } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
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
  Sparkles,
  Store,
  Users,
  Settings,
  LogOut,
  QrCode,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  Sun,
  Moon,
  Upload,
  Flower2,
  Coins,
  Trash2,
  X,
} from "lucide-react";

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
const auth = getAuth(app);
const db = getFirestore(app);

const APP_ID = "paradox_v2";
const ADMIN_PASS = "03D10K20C11L";

const colServers = () => collection(db, "artifacts", APP_ID, "public", "data", "servers");
const colMessages = (serverId, channelId) =>
  collection(db, "artifacts", APP_ID, "public", "data", "servers", serverId, "channels", channelId, "messages");
const colStore = () => collection(db, "artifacts", APP_ID, "public", "data", "store_items");
const docUser = (uid) => doc(db, "artifacts", APP_ID, "public", "data", "users", uid);

// Converte imagem escolhida do aparelho em DataURL leve para preview/avatar/banner sem exigir URL externa
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function SakuraEffect({ active }) {
  if (!active) return null;
  const petals = Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: `${(i * 7.3) % 96}%`,
    delay: `${(i * 0.45) % 4}s`,
    duration: `${4.5 + (i % 4)}s`,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <style>{`
        @keyframes sakuraFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          15% { opacity: 0.9; }
          100% { transform: translateY(105vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
      {petals.map((p) => (
        <div
          key={p.id}
          style={{
            left: p.left,
            animation: `sakuraFall ${p.duration} linear ${p.delay} infinite`,
          }}
          className="absolute -top-6 text-pink-300/80"
        >
          <Flower2 className="w-4 h-4" />
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    username: "Visitante",
    stars: 100,
    avatar: "",
    sakuraEnabled: true,
    isGlobalAdmin: false,
  });

  // Auth modal
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  // Servidores, canais e chat
  const [servers, setServers] = useState([]);
  const [activeServerId, setActiveServerId] = useState("");
  const [activeChannelId, setActiveChannelId] = useState("geral");
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState("");
  const [msgMedia, setMsgMedia] = useState("");
  const [newServerName, setNewServerName] = useState("");

  // Loja StarS & Sakura
  const [storeItems, setStoreItems] = useState([]);
  const [showStore, setShowStore] = useState(false);
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("150");
  const [itemKind, setItemKind] = useState("sakura");

  // Call + QR Code para microfone/câmera do celular
  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [mobileBridgeId, setMobileBridgeId] = useState("");

  // Painel Admin (senha 03D10K20C11L)
  const [showAdminGate, setShowAdminGate] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const ref = docUser(u.uid);
        await setDoc(
          ref,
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
        sakuraEnabled: true,
        isGlobalAdmin: false,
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
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setStoreItems(list);
    });
  }, []);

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
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      await setDoc(
        docUser(cred.user.uid),
        {
          username: cred.user.displayName || cred.user.email?.split("@")[0] || "Membro",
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
    const dataUrl = await fileToDataUrl(file);
    onDone(dataUrl);
  };

  const handleOpenMobileQr = () => {
    const sessionId = `paradox-mic-${Date.now().toString(36)}`;
    setMobileBridgeId(sessionId);
    setShowQrModal(true);
  };

  const handleBuyItem = async (item) => {
    if (!user) {
      setShowAuth(true);
      return;
    }
    const cost = Number(item.price) || 0;
    if ((profile.stars || 0) < cost) {
      alert("StarS insuficientes!");
      return;
    }
    await updateDoc(docUser(user.uid), {
      stars: increment(-cost),
      inventory: arrayUnion(item.id),
      sakuraEnabled: item.kind === "sakura" ? true : profile.sakuraEnabled,
    });
    alert(`Você comprou "${item.name}" por ${cost} StarS!`);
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
    if (adminPassInput.trim() !== ADMIN_PASS) {
      alert("Senha do painel admin incorreta.");
      return;
    }
    if (user) {
      await setDoc(docUser(user.uid), { isGlobalAdmin: true, stars: increment(1000) }, { merge: true });
    }
    setAdminPassInput("");
    setShowAdminGate(false);
    setShowAdminPanel(true);
  };

  const qrBridgeUrl = `${window.location.origin}/?bridge=${mobileBridgeId}`;

  return (
    <div className="min-h-screen flex flex-col bg-zinc-100 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      <SakuraEffect active={Boolean(profile.sakuraEnabled)} />

      {/* TOPO */}
      <header className="h-14 border-b border-zinc-200 dark:border-zinc-800 px-4 flex items-center justify-between bg-white/90 dark:bg-zinc-950/90 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-violet-500" />
          <span className="font-black text-lg tracking-tight">Paradox</span>
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Coins className="w-3.5 h-3.5" /> {profile.stars ?? 100} StarS
          </span>
        </div>

        <div className="flex items-center gap-2">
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

      {/* CORPO PRINCIPAL ESTILO DISCORD */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0">
        {/* SERVIDORES */}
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

        {/* CANAIS */}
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

          {/* BARRA DE CALL + QR CODE CELULAR */}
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

        {/* CHAT PRINCIPAL */}
        <section className="md:col-span-7 flex flex-col justify-between p-4">
          <div className="space-y-3 overflow-y-auto max-h-[65vh] pr-1">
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

          <form onSubmit={handleSendMessage} className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex gap-2">
              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder={`Conversar em #${activeChannelId}...`}
                className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
              <label className="p-2.5 rounded-xl bg-zinc-200 dark:bg-zinc-800 cursor-pointer" title="Enviar foto do aparelho">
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

      {/* LOJA STARS + SAKURA */}
      {showStore && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-400" /> Loja Paradox (Moeda: StarS)
              </h3>
              <button onClick={() => setShowStore(false)}><X className="w-5 h-5" /></button>
            </div>

            <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-pink-200">Animação de Perfil Sakura</p>
                <p className="text-xs text-zinc-400">Chuva animada de pétalas Sakura na tela</p>
              </div>
              <button
                onClick={() => handleBuyItem({ id: "sakura-anim", name: "Animação Sakura", price: 100, kind: "sakura" })}
                className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold"
              >
                100 StarS
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {storeItems.map((it) => (
                <div key={it.id} className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{it.name}</p>
                    <p className="text-xs text-amber-400">{it.price} StarS</p>
                  </div>
                  <button
                    onClick={() => handleBuyItem(it)}
                    className="px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold"
                  >
                    Comprar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* QR CODE PARA USAR MICROFONE / CÂMERA DO CELULAR */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Conectar Celular na Call</h3>
              <button onClick={() => setShowQrModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-zinc-400">
              Escaneie este QR Code com a câmera do celular para usar o microfone e a câmera do smartphone na chamada.
            </p>
            <div className="flex justify-center p-4 bg-white rounded-2xl w-fit mx-auto">
              <QRCodeCanvas value={qrBridgeUrl} size={180} />
            </div>
            <p className="text-[11px] font-mono text-zinc-500 break-all">{qrBridgeUrl}</p>
          </div>
        </div>
      )}

      {/* MODAL LOGIN */}
      {showAuth && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleEmailAuth} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">{isRegister ? "Criar Conta Paradox" : "Entrar no Paradox"}</h3>
              <button type="button" onClick={() => setShowAuth(false)}><X className="w-5 h-5" /></button>
            </div>
            {authMsg && <p className="text-xs text-red-400">{authMsg}</p>}
            {isRegister && (
              <input
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Nome de usuário"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-violet-600 font-bold text-sm">
              {isRegister ? "Cadastrar" : "Entrar com E-mail"}
            </button>
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-sm"
            >
              Continuar com Google
            </button>
            <button
              type="button"
              onClick={() => setIsRegister((r) => !r)}
              className="w-full text-xs text-zinc-400 hover:text-white"
            >
              {isRegister ? "Já tenho conta — Entrar" : "Não tem conta — Criar conta"}
            </button>
          </form>
        </div>
      )}

      {/* SENHA ADMIN: 03D10K20C11L */}
      {showAdminGate && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleUnlockAdmin} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Acesso Admin Paradox</h3>
              <button type="button" onClick={() => setShowAdminGate(false)}><X className="w-5 h-5" /></button>
            </div>
            <input
              type="password"
              required
              value={adminPassInput}
              onChange={(e) => setAdminPassInput(e.target.value)}
              placeholder="Digite a senha do admin"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-violet-600 font-bold text-sm">
              Entrar no Painel Admin
            </button>
          </form>
        </div>
      )}

      {/* PAINEL ADMIN */}
      {showAdminPanel && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-violet-300">Painel Admin Global — Paradox</h3>
              <button onClick={() => setShowAdminPanel(false)}><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateStoreItem} className="space-y-2.5 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
              <p className="text-xs font-bold">Adicionar Item na Loja de StarS</p>
              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Nome do item (ex: Moldura Sakura)"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="Preço em StarS"
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                />
                <select
                  value={itemKind}
                  onChange={(e) => setItemKind(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="sakura">Animação Sakura</option>
                  <option value="badge">Emblema / Tag</option>
                  <option value="effect">Efeito de Perfil</option>
                </select>
              </div>
              <button className="w-full py-2 rounded-xl bg-emerald-600 font-bold text-xs">
                Publicar Item na Loja
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}