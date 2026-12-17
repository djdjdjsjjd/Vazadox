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
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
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
  Bell,
  Users,
  Link2,
  Shield,
  MoreVertical,
  X,
  ChevronDown,
  ChevronRight,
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
import { hasServerPermission } from "./utils/permissions";
import SakuraEffect from "./components/SakuraEffect";
import MobileCameraMicBridge from "./components/MobileCameraMicBridge";
import MessagesHubView from "./components/MessagesHubView";
import ChatExtrasBar from "./components/ChatExtrasBar";
import InterfaceCustomizerModal from "./components/InterfaceCustomizerModal";
import ServerFullConfigModal from "./components/ServerFullConfigModal";
import ServerInvitesAndChannelsModal from "./components/ServerInvitesAndChannelsModal";
import ServerRolesManagerModal from "./components/ServerRolesManagerModal";
import ServerMembersModal from "./components/ServerMembersModal";
import ServerOptionsMenuModal from "./components/ServerOptionsMenuModal";
import FriendsDmSystemModal from "./components/FriendsDmSystemModal";
import NotificationsAndAccountModal from "./components/NotificationsAndAccountModal";
import MobileNavigationBar from "./components/MobileNavigationBar";
import DiscordMembersSidebar from "./components/DiscordMembersSidebar";
import StoreModal from "./components/StoreModal";
import { AuthModal, AdminGateModal } from "./components/AuthModals";
import AdminPanelModal from "./components/AdminPanelModal";

const FONT_CLASS_MAP = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
  "black-italic": "font-black italic tracking-wider",
};

export default function App() {
  const queryParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const bridgeParam = queryParams.get("bridge") || "";
  const inviteParam = queryParams.get("invite") || "";

  if (bridgeParam) {
    return <MobileCameraMicBridge bridgeId={bridgeParam} />;
  }

  const [darkMode, setDarkMode] = useState(true);
  const [uiConfig, setUiConfig] = useState({
    navPosition: "bottom", // bottom | top | left
    sideBySidePanels: true,
    accentColor: "#5865f2",
    sakuraEnabled: true,
  });

  const [viewTab, setViewTab] = useState("messages"); // messages | server
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [profile, setProfile] = useState({
    username: "Visitante",
    stars: 100,
    avatar: "",
    banner: "",
    bio: "",
    pronouns: "",
    badges: [],
    status: "Online",
    sakuraEnabled: true,
    isGlobalAdmin: false,
    friends: [],
    blockedUsers: [],
    mutedDms: [],
  });

  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usernameInput, setUsernameInput] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  // Sem servidores pré-criados automaticamente
  const [servers, setServers] = useState([]);
  const [activeServerId, setActiveServerId] = useState("");
  const [activeChannelId, setActiveChannelId] = useState("geral");
  const [categories, setCategories] = useState([]);
  const [collapsedCategories, setCollapsedCategories] = useState({});
  const [invites, setInvites] = useState([]);

  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState("");
  const [msgMedia, setMsgMedia] = useState("");
  const [lastSentAt, setLastSentAt] = useState(0);
  const [newServerName, setNewServerName] = useState("");
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState("text");

  const [notifications, setNotifications] = useState([]);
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
  const [dmTargetUser, setDmTargetUser] = useState(null);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState("notifications");
  const [showUiModal, setShowUiModal] = useState(false);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [showInvitesChannelsModal, setShowInvitesChannelsModal] = useState(false);
  const [showRolesModal, setShowRolesModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showServerOptionsMenu, setShowServerOptionsMenu] = useState(false);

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
        pronouns: "",
        badges: [],
        status: "Online",
        sakuraEnabled: true,
        isGlobalAdmin: false,
        friends: [],
        blockedUsers: [],
        mutedDms: [],
      });
      setNotifications([]);
      return;
    }

    const uProf = onSnapshot(docUser(user.uid), (snap) => {
      if (snap.exists()) {
        setProfile((prev) => ({ ...prev, ...snap.data() }));
      }
    });

    const qNotifs = query(
      collection(db, "artifacts", APP_ID, "public", "data", "notifications"),
      where("recipientUid", "==", user.uid)
    );
    const uNotifs = onSnapshot(qNotifs, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setNotifications(list);
    });

    return () => {
      uProf();
      uNotifs();
    };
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
    });
  }, []);

  // Entrar automaticamente por convite válido (?invite=codigo) se autenticado
  useEffect(() => {
    if (!inviteParam || !user?.uid || !servers.length) return;
    const invCol = collection(db, "artifacts", APP_ID, "public", "data", "invites");
    const qInv = query(invCol, where("code", "==", inviteParam));
    const unsub = onSnapshot(qInv, async (snap) => {
      const docSnap = snap.docs[0];
      if (!docSnap) return;
      const inv = { id: docSnap.id, ...docSnap.data() };
      const expired = inv.expiresAt && Date.now() > inv.expiresAt;
      const maxed = inv.maxUses > 0 && (inv.uses || 0) >= inv.maxUses;
      if (inv.revoked || expired || maxed) return;

      const targetSrv = servers.find((s) => s.id === inv.serverId);
      if (!targetSrv) return;
      const alreadyMember =
        targetSrv.ownerId === user.uid || (targetSrv.memberUids || []).includes(user.uid);
      if (alreadyMember) {
        setActiveServerId(targetSrv.id);
        setViewTab("server");
        return;
      }

      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "servers", targetSrv.id), {
        memberUids: arrayUnion(user.uid),
      });
      await updateDoc(docSnap.ref, {
        uses: increment(1),
      });
      setActiveServerId(targetSrv.id);
      setViewTab("server");
    });
    return () => unsub();
  }, [inviteParam, user, servers]);

  useEffect(() => {
    if (!activeServerId) {
      setCategories([]);
      setInvites([]);
      return;
    }
    const uCats = onSnapshot(
      collection(db, "artifacts", APP_ID, "public", "data", "servers", activeServerId, "categories"),
      (snap) => {
        setCategories(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );
    const qInv = query(
      collection(db, "artifacts", APP_ID, "public", "data", "invites"),
      where("serverId", "==", activeServerId)
    );
    const uInv = onSnapshot(qInv, (snap) => {
      setInvites(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => {
      uCats();
      uInv();
    };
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
      Array.isArray(activeServer?.channels)
        ? activeServer.channels
        : [
            { id: "geral", name: "geral", type: "text" },
            { id: "voz", name: "Voz", type: "voice" },
            { id: "video", name: "Vídeo", type: "video" },
          ],
    [activeServer]
  );

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || channels[0],
    [channels, activeChannelId]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const isBannedInServer = useMemo(() => {
    if (!activeServer || !user?.uid) return false;
    const banned = activeServer.bannedUsers || [];
    return banned.includes(user.uid) || banned.includes(profile.username);
  }, [activeServer, user, profile.username]);

  const isMutedInServer = useMemo(() => {
    if (!activeServer || !user?.uid) return false;
    const muted = activeServer.mutedUsers || [];
    return muted.includes(user.uid) || muted.includes(profile.username);
  }, [activeServer, user, profile.username]);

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
            displayName: usernameInput.trim() || email.split("@")[0],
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
          displayName: cred.user.displayName || cred.user.email?.split("@")[0] || "Membro",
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
    if (!user) return setShowAuth(true);
    const ref = await addDoc(colServers(), {
      name: newServerName.trim(),
      fontStyle: "sans",
      bio: "",
      bannerUrl: "",
      bgUrl: "",
      ownerId: user.uid,
      memberUids: [user.uid],
      roles: [
        {
          id: "admin",
          name: "Administrador",
          color: uiConfig.accentColor,
          position: 10,
          hoist: true,
          mentionable: true,
          permissions: ["ADMINISTRAR_SERVIDOR"],
        },
        {
          id: "member",
          name: "Membro",
          color: "#949ba4",
          position: 1,
          hoist: false,
          mentionable: false,
          permissions: ["VER_CANAIS", "ENVIAR_MENSAGENS", "CONECTAR_VOZ", "FALAR_VOZ"],
        },
      ],
      blockedWords: [],
      bannedUsers: [],
      mutedUsers: [],
      channels: [
        { id: "geral", name: "geral", type: "text", slowModeSec: 0 },
        { id: "voz", name: "Voz", type: "voice", userLimit: 0 },
        { id: "forum", name: "Fórum", type: "forum", slowModeSec: 0 },
      ],
      createdAt: serverTimestamp(),
    });
    setNewServerName("");
    setActiveServerId(ref.id);
    setActiveChannelId("geral");
    setViewTab("server");
  };

  const handleCreateChannelFromBar = async (e) => {
    e.preventDefault();
    if (!activeServer || !newChannelName.trim()) return;
    const actorData = { roleIds: activeServer.memberRoles?.[user?.uid] || [] };
    if (!hasServerPermission(activeServer, user?.uid, actorData, "CRIAR_CANAIS")) {
      return alert("Você não tem permissão para criar canais neste servidor.");
    }
    const clean = newChannelName.trim().toLowerCase().replace(/\s+/g, "-");
    const newCh = {
      id: `${clean}-${Date.now().toString(36).slice(-3)}`,
      name: clean,
      type: newChannelType,
      slowModeSec: 0,
    };
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id),
      { channels: [...channels, newCh] }
    );
    setNewChannelName("");
    setActiveChannelId(newCh.id);
  };

  const handleCreateInvite = async ({ maxUses, expiresHours }) => {
    if (!activeServer || !user?.uid) return;
    const code = Math.random().toString(36).slice(2, 10);
    await addDoc(collection(db, "artifacts", APP_ID, "public", "data", "invites"), {
      code,
      serverId: activeServer.id,
      createdBy: user.uid,
      maxUses: Number(maxUses) || 0,
      uses: 0,
      revoked: false,
      expiresAt: expiresHours > 0 ? Date.now() + expiresHours * 3600 * 1000 : null,
      createdAt: serverTimestamp(),
    });
  };

  const handleRevokeInvite = async (inviteId) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "invites", inviteId), {
      revoked: true,
    });
  };

  const handleCreateCategory = async (catName) => {
    if (!activeServer?.id) return;
    await addDoc(
      collection(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id, "categories"),
      { name: catName, createdAt: serverTimestamp() }
    );
  };

  const handleDeleteCategory = async (categoryId, strategy) => {
    if (!activeServer?.id) return;
    await deleteDoc(
      doc(
        db,
        "artifacts",
        APP_ID,
        "public",
        "data",
        "servers",
        activeServer.id,
        "categories",
        categoryId
      )
    );
    const updatedChannels =
      strategy === "delete_channels"
        ? channels.filter((c) => c.categoryId !== categoryId)
        : channels.map((c) => (c.categoryId === categoryId ? { ...c, categoryId: null } : c));
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id),
      { channels: updatedChannels }
    );
  };

  const handleCreateChannelFromModal = async (chData) => {
    if (!activeServer?.id) return;
    const created = {
      ...chData,
      id: `${chData.name}-${Date.now().toString(36).slice(-3)}`,
    };
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id),
      { channels: [...channels, created] }
    );
    setActiveChannelId(created.id);
  };

  const handleUpdateChannel = async (channelId, patch) => {
    if (!activeServer?.id) return;
    const next = channels.map((c) => (c.id === channelId ? { ...c, ...patch } : c));
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id),
      { channels: next }
    );
  };

  const handleDeleteChannel = async (channelId) => {
    if (!activeServer?.id) return;
    const next = channels.filter((c) => c.id !== channelId);
    await updateDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "servers", activeServer.id),
      { channels: next }
    );
    if (activeChannelId === channelId && next[0]) setActiveChannelId(next[0].id);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!user) return setShowAuth(true);
    if (isBannedInServer) return alert("Você está banido deste servidor.");
    if (isMutedInServer) return alert("Você está silenciado neste servidor.");
    if (!activeServerId || (!msgText.trim() && !msgMedia.trim())) return;

    const slowSec = Number(activeChannel?.slowModeSec || 0);
    if (slowSec > 0 && Date.now() - lastSentAt < slowSec * 1000) {
      return alert(`Modo lento ativo: aguarde ${slowSec}s entre mensagens.`);
    }

    const blocked = activeServer?.blockedWords || [];
    if (blocked.some((w) => w && msgText.trim().toLowerCase().includes(w))) {
      return alert("Mensagem bloqueada pela automoderação do servidor.");
    }

    await addDoc(colMessages(activeServerId, activeChannelId), {
      text: msgText.trim(),
      mediaUrl: msgMedia.trim(),
      authorId: user.uid,
      authorName: activeServer?.nicknames?.[user.uid] || profile.username || user.email,
      authorAvatar: profile.avatar || "",
      createdAt: serverTimestamp(),
    });
    setLastSentAt(Date.now());
    setMsgText("");
    setMsgMedia("");
  };

  const handleOpenMobileQr = async () => {
    const sessionId = `pdx-${Date.now().toString(36)}`;
    setMobileBridgeId(sessionId);
    setBridgeStatus("Aguardando leitura do QR Code...");
    setInCall(true);
    setShowQrModal(true);
    await setDoc(docBridge(sessionId), { createdAt: serverTimestamp(), active: true });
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

  const openAccountWithTab = (tabName) => {
    if (!user) return setShowAuth(true);
    setAccountModalTab(tabName);
    setShowAccountModal(true);
  };

  const navBarContent = (
    <div className="flex items-center justify-around gap-1 px-2 py-1.5 bg-[#191a1f] border-white/10 text-xs">
      <button
        type="button"
        onClick={() => setViewTab("messages")}
        className={`px-2.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 ${
          viewTab === "messages" ? "text-white bg-white/10" : "text-zinc-400 hover:text-white"
        }`}
      >
        <MessageSquare className="w-4 h-4" /> Mensagens
      </button>

      <button
        type="button"
        onClick={() => setShowFriendsDm(true)}
        className="px-2.5 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Users className="w-4 h-4" /> Amigos
      </button>

      <button
        type="button"
        onClick={() => openAccountWithTab("notifications")}
        className="relative px-2.5 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Bell className="w-4 h-4" /> Avisos
        {unreadNotifCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-[#f23f43] text-white text-[10px] font-black">
            {unreadNotifCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setShowUiModal(true)}
        className="px-2.5 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Sliders className="w-4 h-4" /> Interface
      </button>

      <button
        type="button"
        onClick={() => setShowStore(true)}
        className="px-2.5 py-1.5 rounded-lg font-bold text-amber-300 flex items-center gap-1.5"
      >
        <Store className="w-4 h-4" /> {profile.stars ?? 100} StarS
      </button>

      <button
        type="button"
        onClick={() => openAccountWithTab("settings")}
        className="px-2.5 py-1.5 rounded-lg font-bold text-zinc-300 hover:text-white flex items-center gap-1.5"
      >
        <Settings className="w-4 h-4" /> {user ? profile.username : "Entrar"}
      </button>

      <button
        type="button"
        onClick={() => setShowAdminGate(true)}
        className="px-2.5 py-1.5 rounded-lg font-bold text-indigo-300 flex items-center gap-1.5"
      >
        <ShieldCheck className="w-4 h-4" /> Admin
      </button>
    </div>
  );

  const serverTitleFont = FONT_CLASS_MAP[activeServer?.fontStyle || "sans"] || "font-sans";

  return (
    <div
      className={`h-screen flex overflow-hidden ${
        uiConfig.navPosition === "left" ? "flex-row" : "flex-col"
      } ${darkMode ? "bg-[#121216] text-zinc-100" : "bg-zinc-100 text-zinc-900"}`}
    >
      <SakuraEffect active={Boolean(uiConfig.sakuraEnabled && profile.sakuraEnabled)} />
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {uiConfig.navPosition === "top" && (
        <div className="hidden md:block border-b border-white/10 shrink-0">{navBarContent}</div>
      )}

      {uiConfig.navPosition === "left" && (
        <div className="hidden md:flex border-r border-white/10 shrink-0 flex-col justify-between py-2">
          {navBarContent}
        </div>
      )}

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* RAIL DE SERVIDORES (SEM SERVIDORES PRÉ-CRIADOS) */}
        <aside className="w-full md:w-[74px] shrink-0 bg-[#191a1f] border-b md:border-b-0 md:border-r border-white/5 p-2 flex md:flex-col items-center gap-2 overflow-x-auto md:overflow-y-auto">
          <button
            type="button"
            onClick={() => setViewTab("messages")}
            title="Mensagens"
            style={{ backgroundColor: viewTab === "messages" ? uiConfig.accentColor : undefined }}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
              viewTab === "messages" ? "text-white" : "bg-[#26272d] text-zinc-300"
            }`}
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          {servers.map((srv) => {
            const active = viewTab === "server" && srv.id === activeServerId;
            return (
              <button
                key={srv.id}
                type="button"
                onClick={() => {
                  setActiveServerId(srv.id);
                  setViewTab("server");
                }}
                title={srv.name}
                style={{ backgroundColor: active ? uiConfig.accentColor : undefined }}
                className={`w-12 h-12 rounded-2xl font-extrabold text-xs flex items-center justify-center shrink-0 transition ${
                  active ? "text-white" : "bg-[#26272d] text-zinc-200 hover:bg-[#32343c]"
                }`}
              >
                {(srv.name || "SV").slice(0, 2).toUpperCase()}
              </button>
            );
          })}

          <form
            onSubmit={handleCreateServer}
            className="flex md:flex-col items-center gap-1 shrink-0 md:mt-auto"
          >
            <input
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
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
            onOpenFriendsDm={() => setShowFriendsDm(true)}
            onOpenQuickAdd={() => setShowFriendsDm(true)}
            onSelectUserDm={(peer) => {
              setDmTargetUser(peer);
              setShowFriendsDm(true);
            }}
          />
        ) : !activeServer ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#1e1f22]">
            <p className="text-base font-bold text-white">Nenhum servidor selecionado</p>
            <p className="text-xs text-zinc-400 max-w-sm">
              Escreva o nome do seu servidor na barra lateral e clique em + para criar do zero, ou entre por um link de convite.
            </p>
          </div>
        ) : isBannedInServer ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2 bg-[#1e1f22]">
            <p className="text-base font-bold text-red-400">Acesso bloqueado neste servidor</p>
            <p className="text-xs text-zinc-400">A tua conta foi banida deste servidor.</p>
          </div>
        ) : (
          <>
            {/* CANAIS, CATEGORIAS E CALL */}
            <aside className="w-full md:w-64 shrink-0 bg-[#232428] border-b md:border-b-0 md:border-r border-black/30 flex flex-col justify-between min-h-0">
              {activeServer.bannerUrl && (
                <img
                  src={activeServer.bannerUrl}
                  alt=""
                  className="h-20 w-full object-cover shrink-0 border-b border-black/30"
                />
              )}

              <div className="p-3 space-y-3 overflow-y-auto flex-1">
                <div className="flex items-center justify-between gap-1 border-b border-white/10 pb-2">
                  <div className="min-w-0">
                    <h2 className={`text-sm text-white truncate ${serverTitleFont}`}>
                      {activeServer.name}
                    </h2>
                    {activeServer.bio && (
                      <p className="text-[11px] text-zinc-400 truncate">{activeServer.bio}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowInvitesChannelsModal(true)}
                      className="p-1.5 rounded hover:bg-[#35373c] text-zinc-300"
                      title="Convites, Categorias e Canais"
                    >
                      <Link2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRolesModal(true)}
                      className="p-1.5 rounded hover:bg-[#35373c] text-zinc-300"
                      title="Cargos e Permissões"
                    >
                      <Shield className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowServerOptionsMenu(true)}
                      className="p-1.5 rounded hover:bg-[#35373c] text-zinc-300"
                      title="Opções do servidor"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* CANAIS SEM CATEGORIA */}
                <div className="space-y-1">
                  {channels
                    .filter((c) => !c.categoryId)
                    .map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setActiveChannelId(ch.id);
                          if (ch.type === "voice") setInCall(true);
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
                        <span className="truncate">{ch.name}</span>
                      </button>
                    ))}
                </div>

                {/* CATEGORIAS */}
                {categories.map((cat) => {
                  const isCollapsed = Boolean(collapsedCategories[cat.id]);
                  const catChannels = channels.filter((c) => c.categoryId === cat.id);
                  return (
                    <div key={cat.id} className="space-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedCategories((prev) => ({
                            ...prev,
                            [cat.id]: !prev[cat.id],
                          }))
                        }
                        className="w-full flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white px-1"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                        <span className="truncate">{cat.name}</span>
                      </button>
                      {!isCollapsed &&
                        catChannels.map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              setActiveChannelId(ch.id);
                              if (ch.type === "voice") setInCall(true);
                            }}
                            className={`w-full pl-5 pr-2.5 py-1.5 rounded-md text-xs flex items-center gap-2 ${
                              ch.id === activeChannelId
                                ? "bg-[#35373c] text-white font-bold"
                                : "text-zinc-400 hover:bg-[#2b2d31]"
                            }`}
                          >
                            {ch.type === "voice" ? (
                              <Volume2 className="w-4 h-4" />
                            ) : (
                              <Hash className="w-4 h-4" />
                            )}
                            <span className="truncate">{ch.name}</span>
                          </button>
                        ))}
                    </div>
                  );
                })}

                <form
                  onSubmit={handleCreateChannelFromBar}
                  className="pt-2 border-t border-white/10 flex gap-1"
                >
                  <input
                    value={newChannelName}
                    onChange={(e) => setNewChannelName(e.target.value)}
                    placeholder="novo-canal"
                    className="flex-1 min-w-0 bg-[#191a1f] rounded px-2 py-1 text-xs text-white outline-none"
                  />
                  <select
                    value={newChannelType}
                    onChange={(e) => setNewChannelType(e.target.value)}
                    className="bg-[#191a1f] rounded px-1 py-1 text-[11px] text-zinc-200"
                  >
                    <option value="text">#</option>
                    <option value="voice">Voz</option>
                    <option value="forum">Fórum</option>
                  </select>
                  <button
                    type="submit"
                    style={{ backgroundColor: uiConfig.accentColor }}
                    className="px-2 rounded text-white text-xs font-bold"
                  >
                    +
                  </button>
                </form>
              </div>

              {/* CALL + QR CODE */}
              <div className="p-2.5 bg-[#191a1f] border-t border-black/30 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-xs">
                  <span className={inCall ? "text-emerald-400 font-bold" : "text-zinc-400"}>
                    {inCall ? "Em call" : "Call offline"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInCall((c) => !c)}
                    className="px-2 py-0.5 rounded bg-[#2b2d31] text-white text-[11px] font-bold"
                  >
                    {inCall ? "Sair" : "Entrar"}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMicOn((m) => !m)}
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
                    onClick={() => setCamOn((c) => !c)}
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
                  <QrCode className="w-3.5 h-3.5" /> Mic / Câmera via QR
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
              <div className="h-12 px-4 border-b border-black/25 flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <span className="font-bold text-sm text-white">
                    # {activeChannel?.name || "geral"}
                  </span>
                  {activeChannel?.topic && (
                    <p className="text-[11px] text-zinc-400 truncate">{activeChannel.topic}</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowMembersModal(true)}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                  >
                    Membros
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowServerConfig(true)}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                  >
                    Configurar
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                {inCall && (
                  <div className="p-3 rounded-xl bg-black/70 border border-white/10 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-white">Palco da Chamada</span>
                      <span className="text-zinc-400">{bridgeStatus}</span>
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
                  <div key={m.id} className="flex items-start gap-3">
                    <div
                      style={{ backgroundColor: uiConfig.accentColor }}
                      className="w-9 h-9 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0"
                    >
                      {(m.authorName || "U")[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-white">{m.authorName}</p>
                      {m.text && <p className="text-sm text-zinc-100 break-words">{m.text}</p>}
                      {m.mediaUrl && (
                        <img src={m.mediaUrl} alt="" className="max-h-60 rounded-lg object-cover" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3 border-t border-black/25 bg-[#1e1f22]/90 space-y-2 shrink-0"
              >
                <ChatExtrasBar
                  onPickEmoji={(em) => setMsgText((t) => `${t}${em}`)}
                  onPickMediaUrl={(url) => setMsgMedia(url)}
                  onUploadFile={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setMsgMedia(await fileToDataUrl(f));
                  }}
                />
                <div className="flex gap-2">
                  <input
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={
                      isMutedInServer
                        ? "Você está silenciado neste servidor..."
                        : `Conversar em #${activeChannel?.name || "geral"}`
                    }
                    disabled={isMutedInServer}
                    className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-2 text-sm text-white outline-none"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: uiConfig.accentColor }}
                    className="px-4 py-2 rounded-lg text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> Enviar
                  </button>
                </div>
              </form>
            </section>

            {uiConfig.sideBySidePanels && <DiscordMembersSidebar members={allUsers} />}
          </>
        )}
      </div>

      {/* BARRA DESKTOP EMBAIXO */}
      {uiConfig.navPosition === "bottom" && (
        <div className="hidden md:block border-t border-white/10 shrink-0">{navBarContent}</div>
      )}

      {/* NAVEGAÇÃO MOBILE */}
      <MobileNavigationBar
        activeTab={viewTab}
        onSelectTab={setViewTab}
        unreadCount={unreadNotifCount}
        onOpenNotifications={() => openAccountWithTab("notifications")}
        onOpenAccount={() => openAccountWithTab("profile")}
        onOpenInterfaceCustomizer={() => setShowUiModal(true)}
      />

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

      <ServerInvitesAndChannelsModal
        open={showInvitesChannelsModal}
        onClose={() => setShowInvitesChannelsModal(false)}
        server={activeServer}
        invites={invites}
        categories={categories}
        channels={channels}
        onCreateInvite={handleCreateInvite}
        onRevokeInvite={handleRevokeInvite}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
        onCreateChannel={handleCreateChannelFromModal}
        onUpdateChannel={handleUpdateChannel}
        onDeleteChannel={handleDeleteChannel}
      />

      <ServerRolesManagerModal
        open={showRolesModal}
        onClose={() => setShowRolesModal(false)}
        server={activeServer}
        currentUser={user}
      />

      <ServerMembersModal
        open={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        server={activeServer}
        allUsers={allUsers}
        currentUser={user}
        currentProfile={profile}
        onOpenDmWithUser={(peer) => {
          setShowMembersModal(false);
          setDmTargetUser(peer);
          setShowFriendsDm(true);
        }}
      />

      <ServerOptionsMenuModal
        open={showServerOptionsMenu}
        onClose={() => setShowServerOptionsMenu(false)}
        server={activeServer}
        currentUser={user}
        currentProfile={profile}
        onOpenInvitesTab={() => setShowInvitesChannelsModal(true)}
        onOpenServerConfig={() => setShowServerConfig(true)}
        onOpenRolesManager={() => setShowRolesModal(true)}
        onOpenMembersManager={() => setShowMembersModal(true)}
        onLeftServer={() => {
          setActiveServerId("");
          setViewTab("messages");
        }}
      />

      <FriendsDmSystemModal
        open={showFriendsDm}
        onClose={() => {
          setShowFriendsDm(false);
          setDmTargetUser(null);
        }}
        currentUser={user}
        currentProfile={profile}
        allUsers={allUsers}
        initialTargetUser={dmTargetUser}
      />

      <NotificationsAndAccountModal
        open={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        initialTab={accountModalTab}
        user={user}
        profile={profile}
        servers={servers}
        onLogout={() => signOut(auth)}
      />

      <StoreModal
        open={showStore}
        onClose={() => setShowStore(false)}
        storeItems={storeItems}
        onBuyItem={handleBuyItem}
      />

      {showQrModal && mobileBridgeId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-sm w-full p-6 text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-white">Conectar Celular na Call</h3>
              <button type="button" onClick={() => setShowQrModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Escaneie este QR Code no celular para usar o microfone e a câmera dele na chamada.
            </p>
            <div className="flex justify-center p-4 bg-white rounded-xl w-fit mx-auto">
              <QRCodeCanvas value={`${window.location.origin}/?bridge=${mobileBridgeId}`} size={180} />
            </div>
            <p className="text-xs text-indigo-300">{bridgeStatus}</p>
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
    </div>
  );
}
