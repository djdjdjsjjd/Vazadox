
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
  Volume2,
  Video,
  Plus,
  Send,
  MessageSquare,
  Sliders,
  Settings,
  Store,
  ShieldCheck,
  QrCode,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  LogOut,
  X,
  Coins,
  Users,
  Shield,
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
import MessagesHubView from "./components/MessagesHubView";
import ChatExtrasBar from "./components/ChatExtrasBar";
import InterfaceCustomizerModal from "./components/InterfaceCustomizerModal";
import ServerFullConfigModal from "./components/ServerFullConfigModal";
import DiscordMembersSidebar from "./components/DiscordMembersSidebar";
import StoreModal from "./components/StoreModal";
import { AuthModal, AdminGateModal } from "./components/AuthModals";
import AdminPanelModal from "./components/AdminPanelModal";
import FriendsAndDmModal from "./components/FriendsAndDmModal";
import ProfileSettingsModal from "./components/ProfileSettingsModal";

// NOVOS MODAIS
import ServerRolesManagerModal from "./components/ServerRolesManagerModal";
import ServerMembersModal from "./components/ServerMembersModal";

const FONT_CLASS_MAP = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
  "black-italic": "font-black italic tracking-wider",
};

export default function App() {
  const bridgeParam = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("bridge") || "";
  }, []);

  if (bridgeParam) {
    return <MobileCameraMicBridge bridgeId={bridgeParam} />;
  }

  const [darkMode, setDarkMode] = useState(true);

  const [uiConfig, setUiConfig] = useState({
    navPosition: "bottom",
    sideBySidePanels: true,
    accentColor: "#5865f2",
    sakuraEnabled: true,
  });

  const [viewTab, setViewTab] = useState("messages");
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
  const [bridgeStatus, setBridgeStatus] = useState(
    "Aguardando leitura do QR Code..."
  );

  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [showAdminGate, setShowAdminGate] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [showFriendsDm, setShowFriendsDm] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showUiModal, setShowUiModal] = useState(false);

  // NOVOS ESTADOS DOS MODAIS
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);

  // LINK DO QR CODE
  const qrBridgeUrl = mobileBridgeId
    ? `${window.location.origin}/?bridge=${mobileBridgeId}`
    : "";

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
            username:
              u.displayName || u.email?.split("@")[0] || "Membro",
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
      setAllUsers(
        snap.docs.map((d) => ({ uid: d.id, ...d.data() }))
      );
    });
  }, []);

  useEffect(() => {
    return onSnapshot(colServers(), (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));

      setServers(list);
    });
  }, []);

  useEffect(() => {
    if (!activeServerId || !activeChannelId) return;

    return onSnapshot(
      colMessages(activeServerId, activeChannelId),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        list.sort(
          (a, b) =>
            (a.createdAt?.seconds || 0) -
            (b.createdAt?.seconds || 0)
        );

        setMessages(list);
      }
    );
  }, [activeServerId, activeChannelId]);

  useEffect(() => {
    return onSnapshot(colStore(), (snap) => {
      setStoreItems(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
    });
  }, []);

  useEffect(() => {
    if (!mobileBridgeId) return;

    const pc = new RTCPeerConnection(RTC_CONFIG);

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;

      if (remoteStream) {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }

        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
        }

        setBridgeStatus(
          "Áudio/vídeo do celular recebido na chamada!"
        );
      }
    };

    const bridgeRef = docBridge(mobileBridgeId);

    pc.onicecandidate = async (event) => {
      if (event.candidate) {
        await updateDoc(bridgeRef, {
          iceCandidatesFromPc: arrayUnion(
            event.candidate.toJSON()
          ),
        });
      }
    };

    const unsub = onSnapshot(bridgeRef, async (snap) => {
      const data = snap.data();

      if (!data) return;

      if (data.mobileConnected) {
        setBridgeStatus(
          "Celular conectado! Negociando mídia..."
        );
      }

      if (data.offer && !pc.currentRemoteDescription) {
        await pc.setRemoteDescription(
          new RTCSessionDescription(data.offer)
        );

        const answer = await pc.createAnswer();

        await pc.setLocalDescription(answer);

        await updateDoc(bridgeRef, {
          answer: {
            type: answer.type,
            sdp: answer.sdp,
          },
        });
      }

      if (Array.isArray(data.iceCandidatesFromMobile)) {
        for (const cand of data.iceCandidatesFromMobile) {
          try {
            await pc.addIceCandidate(
              new RTCIceCandidate(cand)
            );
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
    () =>
      servers.find((s) => s.id === activeServerId) || null,
    [servers, activeServerId]
  );

  const channels = useMemo(
    () =>
      activeServer?.channels || [
        { id: "geral", name: "geral", type: "text" },
        { id: "voz", name: "Voz", type: "voice" },
        { id: "video", name: "Vídeo", type: "video" },
      ],
    [activeServer]
  );

  const activeChannel = useMemo(
    () =>
      channels.find((c) => c.id === activeChannelId) ||
      channels[0],
    [channels, activeChannelId]
  );

  const isMutedInServer = useMemo(() => {
    if (!activeServer || !user) return false;

    const muted = activeServer.mutedUsers || [];

    return (
      muted.includes(user.uid) ||
      muted.includes(profile.username)
    );
  }, [activeServer, user, profile.username]);

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthMsg("");

    try {
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        if (usernameInput.trim()) {
          await updateProfile(cred.user, {
            displayName: usernameInput.trim(),
          });
        }

        await setDoc(
          docUser(cred.user.uid),
          {
            username:
              usernameInput.trim() || email.split("@")[0],
            stars: 250,
            status: "Online",
            sakuraEnabled: true,
            isGlobalAdmin: false,
            createdAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
      }

      setShowAuth(false);
    } catch (err) {
      setAuthMsg(err.message || "Erro na autenticação.");
    }
  };

  const handleGoogleLogin = async () => {
    setAuthMsg("");

    try {
      const cred = await signInWithPopup(
        auth,
        new GoogleAuthProvider()
      );

      await setDoc(
        docUser(cred.user.uid),
        {
          username:
            cred.user.displayName ||
            cred.user.email?.split("@")[0] ||
            "Membro",
          status: "Online",
          stars: 250,
          sakuraEnabled: true,
        },
        { merge: true }
      );

      setShowAuth(false);
    } catch (err) {
      setAuthMsg(
        err.message || "Erro ao entrar com Google."
      );
    }
  };

  const handleCreateServer = async (e) => {
    e.preventDefault();

    if (!newServerName.trim()) return;
    if (!user) return setShowAuth(true);

    const ref = await addDoc(colServers(), {
      name: newServerName.trim(),
      fontStyle: "sans",
      bio: "",
      bannerUrl: "",
      bgUrl: "",
      inviteCode: Math.random()
        .toString(36)
        .slice(2, 10),
      ownerId: user.uid,
      roles: [
        {
          id: "owner",
          name: "Dono",
          color: uiConfig.accentColor,
        },
      ],
      blockedWords: [],
      bannedUsers: [],
      mutedUsers: [],
      channels: [
        { id: "geral", name: "geral", type: "text" },
        { id: "voz", name: "Voz", type: "voice" },
        { id: "video", name: "Vídeo", type: "video" },
      ],
      createdAt: serverTimestamp(),
    });

    setNewServerName("");
    setActiveServerId(ref.id);
    setActiveChannelId("geral");
    setViewTab("server");
  };

  const handleCreateChannel = async (e) => {
    e.preventDefault();

    if (!activeServer || !newChannelName.trim()) return;

    const clean = newChannelName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");

    const newCh = {
      id: `${clean}-${Date.now().toString(36).slice(-3)}`,
      name: clean,
      type: newChannelType,
    };

    const serverRef = doc(
      db,
      "artifacts",
      APP_ID,
      "public",
      "data",
      "servers",
      activeServer.id
    );

    await updateDoc(serverRef, {
      channels: [...channels, newCh],
    });

    setNewChannelName("");
    setActiveChannelId(newCh.id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!user) return setShowAuth(true);
    if (isMutedInServer) {
      return alert("Você está mutado neste servidor.");
    }

    if (
      !activeServerId ||
      (!msgText.trim() && !msgMedia.trim())
    ) {
      return;
    }

    const blocked = activeServer?.blockedWords || [];

    if (
      blocked.some(
        (w) =>
          w &&
          msgText.trim().toLowerCase().includes(w)
      )
    ) {
      return alert(
        "Mensagem bloqueada pela automoderação do servidor."
      );
    }

    await addDoc(
      colMessages(activeServerId, activeChannelId),
      {
        text: msgText.trim(),
        mediaUrl: msgMedia.trim(),
        authorId: user.uid,
        authorName: profile.username || user.email,
        authorAvatar: profile.avatar || "",
        createdAt: serverTimestamp(),
      }
    );

    setMsgText("");
    setMsgMedia("");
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

    if ((profile.stars || 0) < cost) {
      return alert("StarS insuficientes!");
    }

    await updateDoc(docUser(user.uid), {
      stars: increment(-cost),
      inventory: arrayUnion(item.id),
      sakuraEnabled:
        item.kind === "sakura"
          ? true
          : profile.sakuraEnabled,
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

    if (adminPassInput.trim() !== ADMIN_PASS) {
      return alert("Senha do painel admin incorreta.");
    }

    if (user) {
      await setDoc(
        docUser(user.uid),
        {
          isGlobalAdmin: true,
          stars: increment(1000),
        },
        { merge: true }
      );
    }

    setAdminPassInput("");
    setShowAdminGate(false);
    setShowAdminPanel(true);
  };

  const navBarContent = (
    <div className="flex items-center justify-around gap-1 px-2 py-1.5 bg-[#191a1f] border-white/10 text-xs">
      <button
        type="button"
        onClick={() => setViewTab("messages")}
        className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 ${
          viewTab === "messages"
            ? "text-white bg-white/10"
            : "text-zinc-400 hover:text-white"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        Mensagens
      </button>

      <button
        type="button"
        onClick={() => setShowUiModal(true)}
        className="px-3 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Sliders className="w-4 h-4" />
        Interface
      </button>

      <button
        type="button"
        onClick={() => setShowStore(true)}
        className="px-3 py-1.5 rounded-lg font-bold text-amber-300 flex items-center gap-1.5"
      >
        <Store className="w-4 h-4" />
        {profile.stars ?? 100} StarS
      </button>

      <button
        type="button"
        onClick={() =>
          user
            ? setShowSettingsModal(true)
            : setShowAuth(true)
        }
        className="px-3 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Settings className="w-4 h-4" />
        {user ? profile.username : "Entrar"}
      </button>

      <button
        type="button"
        onClick={() => setShowAdminGate(true)}
        className="px-3 py-1.5 rounded-lg font-bold text-indigo-300 flex items-center gap-1.5"
      >
        <ShieldCheck className="w-4 h-4" />
        Admin
      </button>
    </div>
  );

  const serverTitleFont =
    FONT_CLASS_MAP[activeServer?.fontStyle || "sans"] ||
    "font-sans";

  return (
    <div
      className={`h-screen flex overflow-hidden ${
        uiConfig.navPosition === "top"
          ? "flex-col"
          : uiConfig.navPosition === "left"
          ? "flex-row"
          : "flex-col"
      } ${
        darkMode
          ? "bg-[#121216] text-zinc-100"
          : "bg-zinc-100 text-zinc-900"
      }`}
    >
      <SakuraEffect
        active={Boolean(
          uiConfig.sakuraEnabled && profile.sakuraEnabled
        )}
      />

      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
      />

      {uiConfig.navPosition === "top" && (
        <div className="border-b border-white/10 shrink-0">
          {navBarContent}
        </div>
      )}

      {uiConfig.navPosition === "left" && (
        <div className="border-r border-white/10 shrink-0 flex flex-col justify-between py-2">
          {navBarContent}
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* RAIL DE SERVIDORES */}
        <aside className="w-full md:w-[74px] shrink-0 bg-[#191a1f] border-b md:border-b-0 md:border-r border-white/5 p-2 flex md:flex-col items-center gap-2 overflow-x-auto md:overflow-y-auto">
          <button
            type="button"
            onClick={() => setViewTab("messages")}
            title="Mensagens"
            style={{
              backgroundColor:
                viewTab === "messages"
                  ? uiConfig.accentColor
                  : undefined,
            }}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
              viewTab === "messages"
                ? "text-white"
                : "bg-[#26272d] text-zinc-300"
            }`}
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {servers.map((srv) => {
            const active =
              viewTab === "server" &&
              srv.id === activeServerId;

            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => {
                  setActiveServerId(srv.id);
                  setViewTab("server");
                }}
                title={srv.name}
                style={{
                  backgroundColor: active
                    ? uiConfig.accentColor
                    : undefined,
                }}
                className={`w-12 h-12 rounded-2xl font-extrabold text-xs flex items-center justify-center shrink-0 transition ${
                  active
                    ? "text-white"
                    : "bg-[#26272d] text-zinc-200 hover:bg-[#32343c]"
                }`}
              >
                {(srv.name || "SV")
                  .slice(0, 2)
                  .toUpperCase()}
              </button>
            );
          })}

          <form
            onSubmit={handleCreateServer}
            className="flex md:flex-col items-center gap-1 shrink-0 md:mt-auto"
          >
            <input
              value={newServerName}
              onChange={(e) =>
                setNewServerName(e.target.value)
              }
              placeholder="Criar SV"
              className="w-20 md:w-14 bg-[#26272d] text-white placeholder:text-zinc-500 rounded-lg px-1.5 py-1 text-[10px] text-center outline-none"
            />

            <button
              type="submit"
              title="Criar novo servidor"
              className="w-10 h-10 rounded-2xl bg-[#23a559] hover:bg-[#1e8e4d] text-white flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </aside>

        {viewTab === "messages" ? (
          <MessagesHubView
            users={allUsers}
            currentUser={user}
            onOpenFriendsDm={() =>
              setShowFriendsDm(true)
            }
            onOpenQuickAdd={() =>
              setShowFriendsDm(true)
            }
            onSelectUserDm={() =>
              setShowFriendsDm(true)
            }
          />
        ) : !activeServer ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#1e1f22]">
            <p className="text-base font-bold text-white">
              Nenhum servidor selecionado
            </p>

            <p className="text-xs text-zinc-400 max-w-sm">
              Digite o nome de um servidor na barra lateral e
              clique no botão + para criar o seu servidor do zero.
            </p>
          </div>
        ) : (
          <>
            {/* CANAIS + CALL */}
            <aside className="w-full md:w-60 shrink-0 bg-[#232428] border-b md:border-b-0 md:border-r border-black/30 flex flex-col justify-between min-h-0">
              {activeServer.bannerUrl && (
                <img
                  src={activeServer.bannerUrl}
                  alt=""
                  className="h-20 w-full object-cover shrink-0 border-b border-black/30"
                />
              )}

              <div className="p-3 space-y-3 overflow-y-auto flex-1">
                {/* CABEÇALHO DO SERVIDOR + BOTÕES */}
                <div className="flex items-center justify-between border-b border-white/10 pb-2 gap-2">
                  <div className="min-w-0 flex-1">
                    <h2
                      className={`text-sm text-white truncate ${serverTitleFont}`}
                    >
                      {activeServer.name}
                    </h2>

                    {activeServer.bio && (
                      <p className="text-[11px] text-zinc-400 truncate">
                        {activeServer.bio}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* BOTÃO MEMBROS */}
                    <button
                      type="button"
                      onClick={() =>
                        setShowMembersModal(true)
                      }
                      title="Membros do servidor"
                      className="p-1.5 rounded bg-[#2b2d31] hover:bg-[#35373c] text-zinc-200"
                    >
                      <Users className="w-4 h-4" />
                    </button>

                    {/* BOTÃO CARGOS */}
                    <button
                      type="button"
                      onClick={() =>
                        setShowRolesModal(true)
                      }
                      title="Cargos e permissões"
                      className="p-1.5 rounded bg-[#2b2d31] hover:bg-[#35373c] text-zinc-200"
                    >
                      <Shield className="w-4 h-4" />
                    </button>

                    {/* BOTÃO CONFIGURAÇÕES */}
                    <button
                      type="button"
                      onClick={() =>
                        setShowServerConfig(true)
                      }
                      title="Configurar servidor"
                      className="p-1.5 rounded bg-[#2b2d31] hover:bg-[#35373c] text-zinc-200"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* LISTA DE CANAIS */}
                <div className="space-y-1">
                  {channels.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveChannelId(ch.id);

                        if (
                          ch.type === "voice" ||
                          ch.type === "video"
                        ) {
                          setInCall(true);
                        }
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-md text-xs flex items-center gap-2 ${
                        ch.id === activeChannelId
                          ? "bg-[#35373c] text-white font-bold"
                          : "text-zinc-400 hover:bg-[#2b2d31]"
                      }`}
                    >
                      {ch.type === "voice" ? (
                        <Volume2 className="w-4 h-4" />
                      ) : ch.type === "video" ? (
                        <Video className="w-4 h-4" />
                      ) : (
                        <Hash className="w-4 h-4" />
                      )}

                      <span className="truncate">
                        {ch.name}
                      </span>
                    </button>
                  ))}
                </div>

                {/* CRIAR CANAL */}
                <form
                  onSubmit={handleCreateChannel}
                  className="pt-2 border-t border-white/10 flex gap-1"
                >
                  <input
                    value={newChannelName}
                    onChange={(e) =>
                      setNewChannelName(e.target.value)
                    }
                    placeholder="novo-canal"
                    className="flex-1 min-w-0 bg-[#191a1f] rounded px-2 py-1 text-xs text-white outline-none"
                  />

                  <select
                    value={newChannelType}
                    onChange={(e) =>
                      setNewChannelType(e.target.value)
                    }
                    className="bg-[#191a1f] rounded px-1 py-1 text-[11px] text-zinc-200"
                  >
                    <option value="text">#</option>
                    <option value="voice">Voz</option>
                    <option value="video">Vídeo</option>
                  </select>

                  <button
                    type="submit"
                    style={{
                      backgroundColor: uiConfig.accentColor,
                    }}
                    className="px-2 rounded text-white text-xs font-bold"
                  >
                    +
                  </button>
                </form>
              </div>

              {/* CONTROLES DA CALL */}
              <div className="p-2.5 bg-[#191a1f] border-t border-black/30 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      inCall
                        ? "text-emerald-400 font-bold"
                        : "text-zinc-400"
                    }
                  >
                    {inCall ? "Em call" : "Call offline"}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setInCall((c) => !c)
                    }
                    className="px-2 py-0.5 rounded bg-[#2b2d31] text-white text-[11px] font-bold"
                  >
                    {inCall ? "Sair" : "Entrar"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setMicOn((m) => !m)
                    }
                    className="py-1 rounded bg-[#2b2d31] text-xs flex items-center justify-center gap-1"
                  >
                    {micOn ? (
                      <Mic className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5 text-red-400" />
                    )}
                    Mic
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCamOn((c) => !c)
                    }
                    className="py-1 rounded bg-[#2b2d31] text-xs flex items-center justify-center gap-1"
                  >
                    {camOn ? (
                      <Camera className="w-3.5 h-3.5 text-indigo-400" />
                    ) : (
                      <CameraOff className="w-3.5 h-3.5 text-red-400" />
                    )}
                    Câmera
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenMobileQr}
                  className="w-full py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Mic / Câmera via QR
                </button>
              </div>
            </aside>

            {/* CHAT PRINCIPAL */}
            <section
              style={
                activeServer.bgUrl
                  ? {
                      backgroundImage: `linear-gradient(rgba(18,18,22,0.82), rgba(18,18,22,0.9)), url(${activeServer.bgUrl})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : undefined
              }
              className="flex-1 flex flex-col justify-between bg-[#2b2d31] min-h-0"
            >
              <div className="h-12 px-4 border-b border-black/25 flex items-center justify-between shrink-0">
                <span className="font-bold text-sm text-white">
                  # {activeChannel?.name || "geral"}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setShowServerConfig(true)
                  }
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                >
                  Configurar Servidor
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                {inCall && (
                  <div className="p-3 rounded-xl bg-black/70 border border-white/10 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-white">
                        Palco da Chamada
                      </span>

                      <span className="text-zinc-400">
                        {bridgeStatus}
                      </span>
                    </div>

                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      playsInline
                      className="w-full max-h-52 rounded bg-black object-cover"
                    />
                  </div>
                )}

                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start gap-3"
                  >
                    <div
                      style={{
                        backgroundColor: uiConfig.accentColor,
                      }}
                      className="w-9 h-9 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0"
                    >
                      {(m.authorName || "U")[0].toUpperCase()}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-white">
                        {m.authorName}
                      </p>

                      {m.text && (
                        <p className="text-sm text-zinc-100 break-words">
                          {m.text}
                        </p>
                      )}

                      {m.mediaUrl && (
                        <img
                          src={m.mediaUrl}
                          alt=""
                          className="max-h-60 rounded-lg object-cover"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* ENVIAR MENSAGEM */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-black/25 bg-[#1e1f22]/90 space-y-2 shrink-0"
              >
                <ChatExtrasBar
                  onPickEmoji={(em) =>
                    setMsgText((t) => `${t}${em}`)
                  }
                  onPickMediaUrl={(url) =>
                    setMsgMedia(url)
                  }
                  onUploadFile={async (e) => {
                    const f = e.target.files?.[0];

                    if (f) {
                      setMsgMedia(await fileToDataUrl(f));
                    }
                  }}
                />

                <div className="flex gap-2">
                  <input
                    value={msgText}
                    onChange={(e) =>
                      setMsgText(e.target.value)
                    }
                    placeholder={
                      isMutedInServer
                        ? "Você está mutado neste servidor..."
                        : `Conversar em #${activeChannel?.name || "geral"}`
                    }
                    disabled={isMutedInServer}
                    className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />

                  <button
                    type="submit"
                    style={{
                      backgroundColor: uiConfig.accentColor,
                    }}
                    className="px-4 py-2 rounded-lg text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Enviar
                  </button>
                </div>
              </form>
            </section>

            {uiConfig.sideBySidePanels && (
              <DiscordMembersSidebar members={allUsers} />
            )}
          </>
        )}
      </div>

      {uiConfig.navPosition === "bottom" && (
        <div className="border-t border-white/10 shrink-0">
          {navBarContent}
        </div>
      )}

      {/* MODAIS */}

      <InterfaceCustomizerModal
        open={showUiModal}
        onClose={() => setShowUiModal(false)}
        uiConfig={uiConfig}
        setUiConfig={setUiConfig}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      <ServerFullConfigModal
        open={showServerConfig}
        onClose={() => setShowServerConfig(false)}
        server={activeServer}
        currentUser={user}
      />

      {/* MODAL DE CARGOS E PERMISSÕES */}
      <ServerRolesManagerModal
        open={showRolesModal}
        onClose={() => setShowRolesModal(false)}
        server={activeServer}
        currentUser={user}
      />

      {/* MODAL DE MEMBROS */}
      <ServerMembersModal
        open={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        server={activeServer}
        allUsers={allUsers}
        currentUser={user}
        currentProfile={profile}
      />

      <StoreModal
        open={showStore}
        onClose={() => setShowStore(false)}
        storeItems={storeItems}
        onBuyItem={handleBuyItem}
      />

      {/* MODAL DO QR CODE */}
      {showQrModal && mobileBridgeId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">
                Conectar Celular na Call
              </h3>

              <button
                type="button"
                onClick={() => setShowQrModal(false)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Escaneie este QR Code no celular para usar o
              microfone e a câmera dele na chamada.
            </p>

            <div className="flex justify-center p-4 bg-white rounded-xl w-fit mx-auto">
              <QRCodeCanvas
                value={qrBridgeUrl}
                size={180}
              />
            </div>

            <p className="text-xs text-indigo-300">
              {bridgeStatus}
            </p>

            <p className="text-[11px] font-mono text-zinc-400 break-all">
              {qrBridgeUrl}
            </p>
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

      <ProfileSettingsModal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        user={user}
        profile={profile}
      />
    </div>
  );
}
