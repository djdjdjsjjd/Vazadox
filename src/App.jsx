import React, { useState, useEffect, useMemo } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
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
import {
  Sparkles,
  ShieldCheck,
  Play,
  Film,
  BookOpen,
  ShoppingBag,
  MessageSquare,
  LifeBuoy,
  ScrollText,
  Plus,
  Trash2,
  X,
  LogOut,
  Search,
  Send,
  Tag,
  Heart,
  Eye,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Settings,
  Image as ImageIcon,
  UserCheck,
  ExternalLink,
  Crown,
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

const APP_ID = "paradox";
const MASTER_ADMIN_KEY = "PARADOX-ADMIN";

const colPosts = () => collection(db, "artifacts", APP_ID, "public", "data", "posts");
const colWiki = () => collection(db, "artifacts", APP_ID, "public", "data", "wiki");
const colShop = () => collection(db, "artifacts", APP_ID, "public", "data", "shop");
const colForum = () => collection(db, "artifacts", APP_ID, "public", "data", "forum");
const colTickets = () => collection(db, "artifacts", APP_ID, "public", "data", "tickets");
const colRules = () => collection(db, "artifacts", APP_ID, "public", "data", "rules");
const docSiteSettings = () => doc(db, "artifacts", APP_ID, "public", "data", "config", "site");
const docUserProfile = (uid) => doc(db, "artifacts", APP_ID, "users", uid, "profile", "info");

const FORUM_TAGS = [
  { id: "Bug", label: "Bug", color: "bg-red-500/15 text-red-300 border-red-500/30" },
  { id: "Postagem", label: "Postagem", color: "bg-violet-500/15 text-violet-300 border-violet-500/30" },
  { id: "Sugestão", label: "Sugestão", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  { id: "Dúvida", label: "Dúvida", color: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  { id: "Denúncia", label: "Denúncia", color: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
];

const TICKET_STATUS = {
  aberto: { label: "Aberto", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  pagamento: { label: "Aguardando Pagamento", color: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  atendimento: { label: "Em Atendimento", color: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  concluido: { label: "Concluído", color: "bg-violet-500/15 text-violet-300 border-violet-500/30" },
  fechado: { label: "Fechado", color: "bg-zinc-800 text-zinc-400 border-zinc-700" },
};

function extractEmbedUrl(rawUrl = "") {
  const url = rawUrl.trim();
  if (!url) return "";
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,})/);
  if (yt?.[1]) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo?.[1]) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return url;
}

function isDirectVideoFile(url = "") {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url.trim());
}

function MediaPlayer({ url, title }) {
  if (!url) return null;
  if (isDirectVideoFile(url)) {
    return <video src={url} controls className="w-full rounded-xl bg-black max-h-[420px]" />;
  }
  return (
    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-zinc-800">
      <iframe
        src={extractEmbedUrl(url)}
        title={title || "Vídeo"}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [siteConfig, setSiteConfig] = useState({
    siteName: "Paradox",
    tagline: "Comunidade Oficial, Wiki, Loja & Suporte",
    bannerUrl:
      "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1600&q=80",
    announcement: "Bem-vindo ao Paradox! Faça login com Gmail ou iCloud para participar.",
  });

  const [activeNav, setActiveNav] = useState("feed");
  const [searchQuery, setSearchQuery] = useState("");

  const [posts, setPosts] = useState([]);
  const [wikiList, setWikiList] = useState([]);
  const [shopItems, setShopItems] = useState([]);
  const [forumTopics, setForumTopics] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [rules, setRules] = useState([]);

  // Modais e seleções
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [adminKeyInput, setAdminKeyInput] = useState("");
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminSection, setAdminSection] = useState("posts");

  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedWiki, setSelectedWiki] = useState(null);
  const [wikiCategoryFilter, setWikiCategoryFilter] = useState("TODAS");

  const [forumTagFilter, setForumTagFilter] = useState("TODAS");
  const [showNewTopicModal, setShowNewTopicModal] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [topicTitle, setTopicTitle] = useState("");
  const [topicTag, setTopicTag] = useState("Postagem");
  const [topicBody, setTopicBody] = useState("");
  const [topicMediaUrl, setTopicMediaUrl] = useState("");
  const [topicCoverUrl, setTopicCoverUrl] = useState("");
  const [topicReply, setTopicReply] = useState("");

  // Compra / Ticket
  const [buyModalItem, setBuyModalItem] = useState(null);
  const [buyerNick, setBuyerNick] = useState("");
  const [buyerDiscord, setBuyerDiscord] = useState("");
  const [buyerPayment, setBuyerPayment] = useState("PIX");
  const [buyerNotes, setBuyerNotes] = useState("");

  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Suporte Geral");
  const [ticketPriority, setTicketPriority] = useState("Normal");
  const [ticketDescription, setTicketDescription] = useState("");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessageInput, setTicketMessageInput] = useState("");

  // Formulários Admin
  const [cfgName, setCfgName] = useState("");
  const [cfgTagline, setCfgTagline] = useState("");
  const [cfgBanner, setCfgBanner] = useState("");
  const [cfgAnnouncement, setCfgAnnouncement] = useState("");

  const [postTitle, setPostTitle] = useState("");
  const [postType, setPostType] = useState("Novidade");
  const [postCover, setPostCover] = useState("");
  const [postVideo, setPostVideo] = useState("");
  const [postContent, setPostContent] = useState("");

  const [wikiTitle, setWikiTitle] = useState("");
  const [wikiCat, setWikiCat] = useState("Guias");
  const [wikiCover, setWikiCover] = useState("");
  const [wikiBody, setWikiBody] = useState("");

  const [shopName, setShopName] = useState("");
  const [shopPrice, setShopPrice] = useState("");
  const [shopCategory, setShopCategory] = useState("VIP");
  const [shopCover, setShopCover] = useState("");
  const [shopBenefits, setShopBenefits] = useState("");

  const [ruleTitle, setRuleTitle] = useState("");
  const [ruleSeverity, setRuleSeverity] = useState("Aviso / Mute");
  const [ruleDesc, setRuleDesc] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser && !currentUser.isAnonymous) {
        setUser(currentUser);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(docUserProfile(user.uid), (snap) => {
      if (snap.exists()) {
        setIsAdmin(Boolean(snap.data().isAdmin));
      }
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    const unsubSite = onSnapshot(docSiteSettings(), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setSiteConfig((prev) => ({ ...prev, ...data }));
        setCfgName(data.siteName || "Paradox");
        setCfgTagline(data.tagline || "");
        setCfgBanner(data.bannerUrl || "");
        setCfgAnnouncement(data.announcement || "");
      }
    });

    const unsubPosts = onSnapshot(colPosts(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPosts(list);
    });

    const unsubWiki = onSnapshot(colWiki(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setWikiList(list);
    });

    const unsubShop = onSnapshot(colShop(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setShopItems(list);
    });

    const unsubForum = onSnapshot(colForum(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setForumTopics(list);
    });

    const unsubTickets = onSnapshot(colTickets(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setTickets(list);
    });

    const unsubRules = onSnapshot(colRules(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setRules(list);
    });

    return () => {
      unsubSite();
      unsubPosts();
      unsubWiki();
      unsubShop();
      unsubForum();
      unsubTickets();
      unsubRules();
    };
  }, []);

  // Sincronizar modais abertos em tempo real
  useEffect(() => {
    if (selectedTopic) {
      const updated = forumTopics.find((t) => t.id === selectedTopic.id);
      if (updated) setSelectedTopic(updated);
    }
  }, [forumTopics, selectedTopic]);

  useEffect(() => {
    if (selectedTicket) {
      const updated = tickets.find((t) => t.id === selectedTicket.id);
      if (updated) setSelectedTicket(updated);
    }
  }, [tickets, selectedTicket]);

  // Login Gmail (Google) ou iCloud (Apple)
  const handleProviderLogin = async (providerType) => {
    setAuthLoading(true);
    setAuthError("");
    try {
      const provider =
        providerType === "google"
          ? new GoogleAuthProvider()
          : new OAuthProvider("apple.com");

      if (providerType === "google") {
        provider.setCustomParameters({ prompt: "select_account" });
      } else {
        provider.addScope("email");
        provider.addScope("name");
      }

      const result = await signInWithPopup(auth, provider);
      const loggedUser = result.user;

      await setDoc(
        docUserProfile(loggedUser.uid),
        {
          displayName: loggedUser.displayName || loggedUser.email?.split("@")[0] || "Jogador",
          email: loggedUser.email || "",
          photoURL: loggedUser.photoURL || "",
          provider: providerType,
          lastLogin: serverTimestamp(),
        },
        { merge: true }
      );

      setShowAuthModal(false);
    } catch (err) {
      console.error("Erro no login:", err);
      if (err.code === "auth/unauthorized-domain") {
        setAuthError(
          "Domínio não autorizado no Firebase. Adicione este link em Authentication > Settings > Authorized domains."
        );
      } else if (err.code === "auth/operation-not-allowed") {
        setAuthError(
          `Ative o provedor ${providerType === "google" ? "Google" : "Apple"} no painel Authentication do Firebase.`
        );
      } else {
        setAuthError("Não foi possível concluir o login. Verifique o pop-up e tente novamente.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setShowAdminModal(false);
  };

  const handleActivateAdmin = async (e) => {
    e.preventDefault();
    if (!user) {
      setAuthError("Faça login com Gmail ou iCloud antes de ativar o painel Admin.");
      return;
    }
    if (adminKeyInput.trim() !== MASTER_ADMIN_KEY) {
      setAuthError("Chave administrativa incorreta.");
      return;
    }
    await setDoc(docUserProfile(user.uid), { isAdmin: true }, { merge: true });
    setAdminKeyInput("");
    setShowAdminModal(false);
    setActiveNav("admin");
  };

  const requireLogin = () => {
    if (!user) {
      setAuthError("Entre com sua conta Gmail ou iCloud para continuar.");
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  // Salvar configurações do site
  const handleSaveSiteConfig = async (e) => {
    e.preventDefault();
    await setDoc(
      docSiteSettings(),
      {
        siteName: cfgName.trim() || "Paradox",
        tagline: cfgTagline.trim(),
        bannerUrl: cfgBanner.trim(),
        announcement: cfgAnnouncement.trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    alert("Configurações do Paradox atualizadas!");
  };

  // Postagens Oficiais
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postTitle.trim()) return;
    await addDoc(colPosts(), {
      title: postTitle.trim(),
      type: postType,
      coverUrl: postCover.trim(),
      videoUrl: postVideo.trim(),
      content: postContent.trim(),
      authorName: user?.displayName || "Equipe Paradox",
      likes: 0,
      views: 0,
      createdAt: serverTimestamp(),
    });
    setPostTitle("");
    setPostCover("");
    setPostVideo("");
    setPostContent("");
  };

  const handleOpenPost = async (post) => {
    setSelectedPost(post);
    try {
      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "posts", post.id), {
        views: increment(1),
      });
    } catch (_) {}
  };

  const handleLikePost = async (e, postId) => {
    e.stopPropagation();
    if (!requireLogin()) return;
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "posts", postId), {
      likes: increment(1),
    });
  };

  // Wiki
  const handleCreateWiki = async (e) => {
    e.preventDefault();
    if (!wikiTitle.trim() || !wikiBody.trim()) return;
    await addDoc(colWiki(), {
      title: wikiTitle.trim(),
      category: wikiCat.trim() || "Geral",
      coverUrl: wikiCover.trim(),
      body: wikiBody.trim(),
      createdAt: serverTimestamp(),
    });
    setWikiTitle("");
    setWikiCover("");
    setWikiBody("");
  };

  // Loja & Ticket de Compra
  const handleCreateShopItem = async (e) => {
    e.preventDefault();
    if (!shopName.trim() || !shopPrice.trim()) return;
    await addDoc(colShop(), {
      name: shopName.trim(),
      price: shopPrice.trim(),
      category: shopCategory.trim() || "VIP",
      coverUrl: shopCover.trim(),
      benefits: shopBenefits
        .split("\n")
        .map((b) => b.trim())
        .filter(Boolean),
      createdAt: serverTimestamp(),
    });
    setShopName("");
    setShopPrice("");
    setShopCover("");
    setShopBenefits("");
  };

  const handleStartPurchase = (item) => {
    if (!requireLogin()) return;
    setBuyModalItem(item);
    setBuyerNick(user?.displayName || "");
    setBuyerDiscord("");
    setBuyerPayment("PIX");
    setBuyerNotes("");
  };

  const handleConfirmPurchaseTicket = async (e) => {
    e.preventDefault();
    if (!user || !buyModalItem) return;

    const orderCode = `PDX-${Math.floor(100000 + Math.random() * 900000)}`;
    const ticketRef = await addDoc(colTickets(), {
      code: orderCode,
      type: "compra",
      subject: `Compra: ${buyModalItem.name} (${buyModalItem.price})`,
      category: "Loja / Pagamento",
      priority: "Alta",
      status: "pagamento",
      userId: user.uid,
      userName: user.displayName || user.email,
      userEmail: user.email || "",
      orderDetails: {
        itemId: buyModalItem.id,
        itemName: buyModalItem.name,
        itemPrice: buyModalItem.price,
        itemCategory: buyModalItem.category,
        playerNick: buyerNick.trim(),
        discord: buyerDiscord.trim(),
        paymentMethod: buyerPayment,
        notes: buyerNotes.trim(),
      },
      messages: [
        {
          senderName: "Sistema Paradox",
          isAdmin: true,
          text: `Pedido #${orderCode} registrado! Item: ${buyModalItem.name} | Valor: ${buyModalItem.price} | Nick: ${buyerNick.trim()} | Pagamento: ${buyerPayment}. Um administrador enviará os dados de pagamento aqui em breve.`,
          sentAt: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
    });

    setBuyModalItem(null);
    setActiveNav("tickets");
    setSelectedTicket({
      id: ticketRef.id,
      code: orderCode,
      type: "compra",
      subject: `Compra: ${buyModalItem.name} (${buyModalItem.price})`,
      status: "pagamento",
      orderDetails: {
        itemName: buyModalItem.name,
        itemPrice: buyModalItem.price,
        playerNick: buyerNick.trim(),
        discord: buyerDiscord.trim(),
        paymentMethod: buyerPayment,
        notes: buyerNotes.trim(),
      },
      messages: [
        {
          senderName: "Sistema Paradox",
          isAdmin: true,
          text: `Pedido #${orderCode} registrado!`,
          sentAt: new Date().toISOString(),
        },
      ],
    });
  };

  // Fórum
  const handleCreateTopic = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !topicTitle.trim() || !topicBody.trim()) return;

    await addDoc(colForum(), {
      title: topicTitle.trim(),
      tag: topicTag,
      body: topicBody.trim(),
      mediaUrl: topicMediaUrl.trim(),
      coverUrl: topicCoverUrl.trim(),
      authorId: user.uid,
      authorName: user.displayName || user.email?.split("@")[0] || "Jogador",
      authorPhoto: user.photoURL || "",
      replies: [],
      createdAt: serverTimestamp(),
    });

    setTopicTitle("");
    setTopicBody("");
    setTopicMediaUrl("");
    setTopicCoverUrl("");
    setShowNewTopicModal(false);
  };

  const handleSendTopicReply = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !selectedTopic || !topicReply.trim()) return;

    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "forum", selectedTopic.id), {
      replies: arrayUnion({
        authorName: user.displayName || user.email?.split("@")[0] || "Jogador",
        isAdmin,
        text: topicReply.trim(),
        sentAt: new Date().toISOString(),
      }),
    });
    setTopicReply("");
  };

  // Tickets de Suporte
  const handleCreateSupportTicket = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !ticketSubject.trim() || !ticketDescription.trim()) return;

    const code = `SUP-${Math.floor(100000 + Math.random() * 900000)}`;
    await addDoc(colTickets(), {
      code,
      type: "suporte",
      subject: ticketSubject.trim(),
      category: ticketCategory,
      priority: ticketPriority,
      status: "aberto",
      userId: user.uid,
      userName: user.displayName || user.email,
      userEmail: user.email || "",
      messages: [
        {
          senderName: user.displayName || "Jogador",
          isAdmin: false,
          text: ticketDescription.trim(),
          sentAt: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
    });

    setTicketSubject("");
    setTicketDescription("");
    setShowNewTicketModal(false);
  };

  const handleSendTicketMessage = async (e) => {
    e.preventDefault();
    if (!user || !selectedTicket || !ticketMessageInput.trim()) return;

    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "tickets", selectedTicket.id), {
      messages: arrayUnion({
        senderName: isAdmin ? `${user.displayName || "Admin"} (Staff)` : user.displayName || "Jogador",
        isAdmin,
        text: ticketMessageInput.trim(),
        sentAt: new Date().toISOString(),
      }),
    });
    setTicketMessageInput("");
  };

  const handleUpdateTicketStatus = async (ticketId, newStatus) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "tickets", ticketId), {
      status: newStatus,
    });
  };

  // Regras
  const handleCreateRule = async (e) => {
    e.preventDefault();
    if (!ruleTitle.trim() || !ruleDesc.trim()) return;
    await addDoc(colRules(), {
      title: ruleTitle.trim(),
      severity: ruleSeverity.trim(),
      description: ruleDesc.trim(),
      createdAt: serverTimestamp(),
    });
    setRuleTitle("");
    setRuleDesc("");
  };

  // Filtros
  const visibleTickets = useMemo(() => {
    if (!user) return [];
    if (isAdmin) return tickets;
    return tickets.filter((t) => t.userId === user.uid);
  }, [tickets, user, isAdmin]);

  const wikiCategories = useMemo(() => {
    const set = new Set(wikiList.map((w) => w.category || "Geral"));
    return ["TODAS", ...Array.from(set)];
  }, [wikiList]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return posts.filter(
      (p) =>
        !q ||
        (p.title || "").toLowerCase().includes(q) ||
        (p.content || "").toLowerCase().includes(q)
    );
  }, [posts, searchQuery]);

  const filteredWiki = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return wikiList.filter((w) => {
      const catOk = wikiCategoryFilter === "TODAS" || w.category === wikiCategoryFilter;
      const searchOk =
        !q ||
        (w.title || "").toLowerCase().includes(q) ||
        (w.body || "").toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [wikiList, wikiCategoryFilter, searchQuery]);

  const filteredForum = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return forumTopics.filter((t) => {
      const tagOk = forumTagFilter === "TODAS" || t.tag === forumTagFilter;
      const searchOk =
        !q ||
        (t.title || "").toLowerCase().includes(q) ||
        (t.body || "").toLowerCase().includes(q);
      return tagOk && searchOk;
    });
  }, [forumTopics, forumTagFilter, searchQuery]);

  const navItems = [
    { id: "feed", label: "Novidades & Vídeos", icon: Film },
    { id: "wiki", label: "Wiki", icon: BookOpen },
    { id: "loja", label: "Loja", icon: ShoppingBag },
    { id: "forum", label: "Fórum", icon: MessageSquare },
    { id: "tickets", label: `Tickets (${visibleTickets.length})`, icon: LifeBuoy },
    { id: "regras", label: "Regras", icon: ScrollText },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      {/* Barra de aviso */}
      {siteConfig.announcement && (
        <div className="bg-gradient-to-r from-violet-900/60 via-indigo-900/60 to-violet-900/60 border-b border-violet-500/20 px-4 py-1.5 text-center text-xs text-violet-200">
          {siteConfig.announcement}
        </div>
      )}

      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 bg-[#09090b]/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setActiveNav("feed")}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold tracking-tight text-lg text-white block leading-none">
                {siteConfig.siteName}
              </span>
              <span className="text-[11px] text-zinc-400">{siteConfig.tagline}</span>
            </div>
          </button>

          <div className="flex-1 max-w-sm min-w-[170px]">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar no Paradox..."
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-violet-500 rounded-xl pl-9 pr-3 py-1.5 text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                {isAdmin ? (
                  <button
                    onClick={() => setActiveNav("admin")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      activeNav === "admin"
                        ? "bg-violet-600 border-violet-500 text-white"
                        : "bg-zinc-900 border-violet-500/40 text-violet-300"
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Painel Admin</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setAuthError("");
                      setShowAdminModal(true);
                    }}
                    className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-violet-300"
                    title="Acesso Administrativo"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                )}

                <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-5 h-5 rounded-full" />
                  ) : (
                    <UserCheck className="w-4 h-4 text-emerald-400" />
                  )}
                  <span className="text-xs font-medium text-zinc-200 max-w-[110px] truncate">
                    {user.displayName || user.email}
                  </span>
                  <button
                    onClick={handleLogout}
                    title="Sair"
                    className="text-zinc-400 hover:text-red-400 ml-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthError("");
                  setShowAuthModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white transition"
              >
                <span>Entrar (Gmail / iCloud)</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Banner de Capa */}
      <div className="relative h-44 sm:h-56 w-full overflow-hidden border-b border-zinc-800/80">
        {siteConfig.bannerUrl ? (
          <img
            src={siteConfig.bannerUrl}
            alt="Capa Paradox"
            className="w-full h-full object-cover opacity-45"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-violet-950 to-zinc-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/40 to-transparent" />
        <div className="absolute bottom-4 left-0 right-0 max-w-7xl mx-auto px-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              {siteConfig.siteName}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 mt-1">{siteConfig.tagline}</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => {
                setActiveNav("admin");
                setAdminSection("aparencia");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200"
            >
              <ImageIcon className="w-3.5 h-3.5 text-violet-400" />
              Alterar Capa
            </button>
          )}
        </div>
      </div>

      {/* Menu de Navegação */}
      <nav className="border-b border-zinc-800/80 bg-zinc-950/60">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? "bg-violet-600 text-white"
                    : "bg-zinc-900/70 text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* ABA 1: NOVIDADES & VÍDEOS */}
        {activeNav === "feed" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Postagens Oficiais & Vídeos</h2>
              {isAdmin && (
                <button
                  onClick={() => {
                    setActiveNav("admin");
                    setAdminSection("posts");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" /> Nova Postagem
                </button>
              )}
            </div>

            {filteredPosts.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Nenhuma postagem publicada ainda.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredPosts.map((post) => (
                  <article
                    key={post.id}
                    onClick={() => handleOpenPost(post)}
                    className="cursor-pointer group bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 rounded-2xl overflow-hidden flex flex-col transition"
                  >
                    <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                      {post.coverUrl ? (
                        <img
                          src={post.coverUrl}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-950/40 to-zinc-950">
                          <Film className="w-10 h-10 text-zinc-700" />
                        </div>
                      )}
                      {post.videoUrl && (
                        <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                          <div className="w-11 h-11 rounded-full bg-violet-600 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-zinc-950/85 border border-zinc-800 text-[11px] font-semibold text-violet-300">
                        {post.type || "Novidade"}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-white text-base line-clamp-1 group-hover:text-violet-300">
                          {post.title}
                        </h3>
                        <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{post.content}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs text-zinc-400">
                        <span>Por {post.authorName || "Staff"}</span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={(e) => handleLikePost(e, post.id)}
                            className="inline-flex items-center gap-1 hover:text-rose-400"
                          >
                            <Heart className="w-3.5 h-3.5" /> {post.likes || 0}
                          </button>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> {post.views || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 2: WIKI */}
        {activeNav === "wiki" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Wiki Oficial do Paradox</h2>
                <p className="text-xs text-zinc-400">Guias, mecânicas, tutoriais e documentação</p>
              </div>
              <div className="flex gap-2 overflow-x-auto">
                {wikiCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setWikiCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      wikiCategoryFilter === cat
                        ? "bg-violet-600 border-violet-500 text-white"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredWiki.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Nenhum artigo na Wiki ainda.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredWiki.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedWiki(item)}
                    className="cursor-pointer bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 rounded-2xl overflow-hidden transition"
                  >
                    {item.coverUrl && (
                      <img src={item.coverUrl} alt="" className="w-full h-36 object-cover" />
                    )}
                    <div className="p-4 space-y-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-violet-500/15 text-violet-300">
                        {item.category}
                      </span>
                      <h3 className="font-bold text-white text-base">{item.title}</h3>
                      <p className="text-xs text-zinc-400 line-clamp-3">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 3: LOJA */}
        {activeNav === "loja" && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Loja Paradox</h2>
                <p className="text-xs text-zinc-400">
                  Escolha um pacote e clique em Comprar para abrir seu ticket de atendimento imediato
                </p>
              </div>
            </div>

            {shopItems.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Nenhum produto cadastrado na loja ainda.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {shopItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-44 bg-zinc-950">
                        {item.coverUrl ? (
                          <img src={item.coverUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Crown className="w-10 h-10 text-amber-400/50" />
                          </div>
                        )}
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-zinc-800 text-xs font-semibold text-amber-300">
                          {item.category}
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-bold text-white text-lg">{item.name}</h3>
                          <span className="text-lg font-extrabold text-emerald-400">{item.price}</span>
                        </div>

                        {item.benefits?.length > 0 && (
                          <ul className="space-y-1.5 text-xs text-zinc-300">
                            {item.benefits.map((b, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="p-4 pt-0">
                      <button
                        onClick={() => handleStartPurchase(item)}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition flex items-center justify-center gap-2"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        Comprar via Ticket
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 4: FÓRUM */}
        {activeNav === "forum" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Fórum da Comunidade</h2>
                <p className="text-xs text-zinc-400">
                  Reporte bugs, compartilhe vídeos, ideias e interaja com outros jogadores
                </p>
              </div>
              <button
                onClick={() => {
                  if (requireLogin()) setShowNewTopicModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white"
              >
                <Plus className="w-4 h-4" /> Novo Tópico
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setForumTagFilter("TODAS")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                  forumTagFilter === "TODAS"
                    ? "bg-white text-zinc-950 border-white"
                    : "bg-zinc-900 text-zinc-400 border-zinc-800"
                }`}
              >
                Todas as Tags
              </button>
              {FORUM_TAGS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setForumTagFilter(t.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    forumTagFilter === t.id ? t.color : "bg-zinc-900 text-zinc-400 border-zinc-800"
                  }`}
                >
                  #{t.label}
                </button>
              ))}
            </div>

            {filteredForum.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Nenhum tópico encontrado neste filtro. Seja o primeiro a postar!
              </div>
            ) : (
              <div className="space-y-3">
                {filteredForum.map((topic) => {
                  const tagMeta = FORUM_TAGS.find((t) => t.id === topic.tag) || FORUM_TAGS[1];
                  return (
                    <div
                      key={topic.id}
                      onClick={() => setSelectedTopic(topic)}
                      className="cursor-pointer bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-violet-500/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${tagMeta.color}`}>
                            {topic.tag}
                          </span>
                          {topic.mediaUrl && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                              Vídeo Anexo
                            </span>
                          )}
                          <span className="text-xs text-zinc-500">por {topic.authorName}</span>
                        </div>
                        <h3 className="font-bold text-white text-base">{topic.title}</h3>
                        <p className="text-xs text-zinc-400 line-clamp-2">{topic.body}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs text-zinc-400 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800">
                          {topic.replies?.length || 0} respostas
                        </span>
                        {isAdmin && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "forum", topic.id));
                            }}
                            className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ABA 5: TICKETS */}
        {activeNav === "tickets" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {isAdmin ? "Central de Tickets (Todos os Jogadores)" : "Meus Tickets & Compras"}
                </h2>
                <p className="text-xs text-zinc-400">
                  Acompanhe pedidos da loja e suporte direto com a administração
                </p>
              </div>
              <button
                onClick={() => {
                  if (requireLogin()) setShowNewTicketModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white"
              >
                <Plus className="w-4 h-4" /> Abrir Ticket de Suporte
              </button>
            </div>

            {!user ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm text-zinc-300">Faça login com Gmail ou iCloud para ver ou abrir tickets.</p>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-bold"
                >
                  Fazer Login
                </button>
              </div>
            ) : visibleTickets.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Você ainda não possui tickets abertos.
              </div>
            ) : (
              <div className="grid lg:grid-cols-3 gap-5">
                <div className="space-y-2.5">
                  {visibleTickets.map((tk) => {
                    const st = TICKET_STATUS[tk.status] || TICKET_STATUS.aberto;
                    return (
                      <div
                        key={tk.id}
                        onClick={() => setSelectedTicket(tk)}
                        className={`cursor-pointer p-4 rounded-2xl border transition ${
                          selectedTicket?.id === tk.id
                            ? "bg-zinc-900 border-violet-500"
                            : "bg-zinc-900/60 border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-xs text-violet-400 font-bold">#{tk.code}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${st.color}`}>
                            {st.label}
                          </span>
                        </div>
                        <p className="font-semibold text-sm text-white line-clamp-1">{tk.subject}</p>
                        <p className="text-xs text-zinc-500 mt-1">
                          {tk.userName} · {tk.category}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="lg:col-span-2 bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col min-h-[420px]">
                  {!selectedTicket ? (
                    <div className="flex-1 flex items-center justify-center text-sm text-zinc-500">
                      Selecione um ticket ao lado para visualizar os detalhes e conversar.
                    </div>
                  ) : (
                    <>
                      <div className="border-b border-zinc-800 pb-3 mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-violet-400 font-bold">
                              #{selectedTicket.code}
                            </span>
                            <h3 className="font-bold text-white text-base">{selectedTicket.subject}</h3>
                          </div>
                          <p className="text-xs text-zinc-400">
                            Cliente: {selectedTicket.userName} ({selectedTicket.userEmail})
                          </p>
                        </div>

                        {isAdmin && (
                          <select
                            value={selectedTicket.status}
                            onChange={(e) => handleUpdateTicketStatus(selectedTicket.id, e.target.value)}
                            className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs font-semibold"
                          >
                            <option value="aberto">Aberto</option>
                            <option value="pagamento">Aguardando Pagamento</option>
                            <option value="atendimento">Em Atendimento</option>
                            <option value="concluido">Concluído</option>
                            <option value="fechado">Fechado</option>
                          </select>
                        )}
                      </div>

                      {/* Ficha detalhada quando for Ticket de Compra */}
                      {selectedTicket.orderDetails && (
                        <div className="mb-4 bg-emerald-950/25 border border-emerald-500/30 rounded-xl p-3.5 grid sm:grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-zinc-400">Produto:</span>{" "}
                            <strong className="text-white">{selectedTicket.orderDetails.itemName}</strong>
                          </div>
                          <div>
                            <span className="text-zinc-400">Valor:</span>{" "}
                            <strong className="text-emerald-400">{selectedTicket.orderDetails.itemPrice}</strong>
                          </div>
                          <div>
                            <span className="text-zinc-400">Nick no Jogo:</span>{" "}
                            <strong className="text-white">{selectedTicket.orderDetails.playerNick}</strong>
                          </div>
                          <div>
                            <span className="text-zinc-400">Pagamento:</span>{" "}
                            <strong className="text-white">{selectedTicket.orderDetails.paymentMethod}</strong>
                          </div>
                          {selectedTicket.orderDetails.discord && (
                            <div>
                              <span className="text-zinc-400">Discord:</span>{" "}
                              <strong className="text-white">{selectedTicket.orderDetails.discord}</strong>
                            </div>
                          )}
                          {selectedTicket.orderDetails.notes && (
                            <div className="sm:col-span-2">
                              <span className="text-zinc-400">Observação:</span>{" "}
                              <span className="text-zinc-200">{selectedTicket.orderDetails.notes}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[280px] pr-1 mb-3">
                        {(selectedTicket.messages || []).map((msg, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl text-xs ${
                              msg.isAdmin
                                ? "bg-violet-600/15 border border-violet-500/30 text-zinc-100"
                                : "bg-zinc-950 border border-zinc-800 text-zinc-200"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-violet-300">{msg.senderName}</span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          </div>
                        ))}
                      </div>

                      <form onSubmit={handleSendTicketMessage} className="flex gap-2">
                        <input
                          type="text"
                          value={ticketMessageInput}
                          onChange={(e) => setTicketMessageInput(e.target.value)}
                          placeholder="Escreva uma mensagem no ticket..."
                          className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-violet-500 rounded-xl px-3.5 py-2 text-sm outline-none"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm flex items-center gap-1.5"
                        >
                          <Send className="w-4 h-4" /> Enviar
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ABA 6: REGRAS */}
        {activeNav === "regras" && (
          <div className="space-y-4 max-w-4xl">
            <div>
              <h2 className="text-lg font-bold text-white">Regras Oficiais — Paradox</h2>
              <p className="text-xs text-zinc-400">
                O desconhecimento das regras não isenta de punição
              </p>
            </div>

            {rules.length === 0 ? (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-400">
                Nenhuma regra cadastrada ainda.
              </div>
            ) : (
              <div className="space-y-3">
                {rules.map((r, index) => (
                  <div
                    key={r.id}
                    className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black px-2 py-0.5 rounded bg-violet-600/20 text-violet-300">
                          Regra #{index + 1}
                        </span>
                        <h3 className="font-bold text-white text-base">{r.title}</h3>
                        {r.severity && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                            {r.severity}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{r.description}</p>
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "rules", r.id))}
                        className="p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 7: PAINEL ADMIN COMPLETO */}
        {activeNav === "admin" && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-violet-400" />
                <h2 className="text-xl font-bold text-white">Painel de Controle Paradox</h2>
              </div>
              <div className="flex flex-wrap gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                {[
                  { id: "posts", label: "Postagens & Vídeos" },
                  { id: "loja", label: "Loja" },
                  { id: "wiki", label: "Wiki" },
                  { id: "regras", label: "Regras" },
                  { id: "aparencia", label: "Capa & Identidade" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setAdminSection(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      adminSection === tab.id ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {adminSection === "posts" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreatePost} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-white text-sm">Criar Postagem Oficial / Vídeo</h3>
                  <input
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Título da postagem"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Novidade">Novidade</option>
                    <option value="Vídeo">Vídeo</option>
                    <option value="Atualização">Atualização</option>
                    <option value="Evento">Evento</option>
                  </select>
                  <input
                    value={postCover}
                    onChange={(e) => setPostCover(e.target.value)}
                    placeholder="URL da foto de capa (opcional)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    value={postVideo}
                    onChange={(e) => setPostVideo(e.target.value)}
                    placeholder="URL do vídeo YouTube / Vimeo / .mp4 (opcional)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={4}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Texto completo da postagem..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
                    Publicar no Paradox
                  </button>
                </form>

                <div className="space-y-2.5">
                  <h3 className="font-bold text-white text-sm">Postagens Ativas ({posts.length})</h3>
                  {posts.map((p) => (
                    <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-white">{p.title}</p>
                        <p className="text-xs text-zinc-400">{p.type} · {p.views || 0} views</p>
                      </div>
                      <button
                        onClick={() => deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "posts", p.id))}
                        className="p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminSection === "loja" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateShopItem} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-white text-sm">Adicionar Produto na Loja</h3>
                  <input
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Nome do item/VIP (ex: VIP Paradox Supremo)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={shopPrice}
                      onChange={(e) => setShopPrice(e.target.value)}
                      placeholder="Preço (ex: R$ 29,90)"
                      className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                    />
                    <input
                      value={shopCategory}
                      onChange={(e) => setShopCategory(e.target.value)}
                      placeholder="Categoria (ex: VIP, Coins)"
                      className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    value={shopCover}
                    onChange={(e) => setShopCover(e.target.value)}
                    placeholder="URL da imagem de capa do produto"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={4}
                    value={shopBenefits}
                    onChange={(e) => setShopBenefits(e.target.value)}
                    placeholder={"Benefícios (um por linha):\nTag exclusiva no chat\nAcesso a áreas VIP\nKit semanal"}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <button className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm">
                    Cadastrar Produto
                  </button>
                </form>

                <div className="space-y-2.5">
                  <h3 className="font-bold text-white text-sm">Produtos na Loja ({shopItems.length})</h3>
                  {shopItems.map((it) => (
                    <div key={it.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-white">{it.name}</p>
                        <p className="text-xs text-emerald-400 font-bold">{it.price}</p>
                      </div>
                      <button
                        onClick={() => deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "shop", it.id))}
                        className="p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminSection === "wiki" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateWiki} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-white text-sm">Criar Página na Wiki</h3>
                  <input
                    required
                    value={wikiTitle}
                    onChange={(e) => setWikiTitle(e.target.value)}
                    placeholder="Título do artigo"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    value={wikiCat}
                    onChange={(e) => setWikiCat(e.target.value)}
                    placeholder="Categoria (ex: Guias, Sistemas, Comandos)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    value={wikiCover}
                    onChange={(e) => setWikiCover(e.target.value)}
                    placeholder="URL da foto de capa (opcional)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={5}
                    value={wikiBody}
                    onChange={(e) => setWikiBody(e.target.value)}
                    placeholder="Conteúdo explicativo da Wiki..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
                    Salvar na Wiki
                  </button>
                </form>

                <div className="space-y-2.5">
                  <h3 className="font-bold text-white text-sm">Artigos da Wiki ({wikiList.length})</h3>
                  {wikiList.map((w) => (
                    <div key={w.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-white">{w.title}</p>
                        <p className="text-xs text-zinc-400">{w.category}</p>
                      </div>
                      <button
                        onClick={() => deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "wiki", w.id))}
                        className="p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminSection === "regras" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateRule} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-white text-sm">Adicionar Regra</h3>
                  <input
                    required
                    value={ruleTitle}
                    onChange={(e) => setRuleTitle(e.target.value)}
                    placeholder="Título da regra (ex: Respeito no Chat e Fórum)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <input
                    value={ruleSeverity}
                    onChange={(e) => setRuleSeverity(e.target.value)}
                    placeholder="Punição (ex: Mute 24h / Banimento)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={ruleDesc}
                    onChange={(e) => setRuleDesc(e.target.value)}
                    placeholder="Descrição detalhada da regra..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                  <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
                    Publicar Regra
                  </button>
                </form>

                <div className="space-y-2.5">
                  <h3 className="font-bold text-white text-sm">Regras Cadastradas ({rules.length})</h3>
                  {rules.map((r) => (
                    <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-white">{r.title}</p>
                        <p className="text-xs text-amber-300">{r.severity}</p>
                      </div>
                      <button
                        onClick={() => deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "rules", r.id))}
                        className="p-2 text-zinc-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminSection === "aparencia" && (
              <form onSubmit={handleSaveSiteConfig} className="max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-white text-sm">Personalizar Capa e Identidade do Paradox</h3>
                <div>
                  <label className="text-xs text-zinc-400">Nome do Site</label>
                  <input
                    value={cfgName}
                    onChange={(e) => setCfgName(e.target.value)}
                    className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Subtítulo</label>
                  <input
                    value={cfgTagline}
                    onChange={(e) => setCfgTagline(e.target.value)}
                    className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">URL da Foto de Capa (Banner principal)</label>
                  <input
                    value={cfgBanner}
                    onChange={(e) => setCfgBanner(e.target.value)}
                    placeholder="https://..."
                    className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400">Aviso no Topo do Site</label>
                  <input
                    value={cfgAnnouncement}
                    onChange={(e) => setCfgAnnouncement(e.target.value)}
                    className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
                  Salvar Alterações
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* MODAL LOGIN EXCLUSIVO GMAIL & ICLOUD */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-lg">Entrar no {siteConfig.siteName}</h3>
              <button onClick={() => setShowAuthModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-zinc-400">
              Para segurança da comunidade, o acesso é permitido exclusivamente via conta <strong>Gmail (Google)</strong> ou <strong>iCloud (Apple)</strong>.
            </p>

            {authError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {authError}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                disabled={authLoading}
                onClick={() => handleProviderLogin("google")}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2.5 transition"
              >
                <span>Continuar com Gmail (Google)</span>
              </button>

              <button
                disabled={authLoading}
                onClick={() => handleProviderLogin("apple")}
                className="w-full py-3 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-sm flex items-center justify-center gap-2.5 transition"
              >
                <span>Continuar com iCloud (Apple)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ATIVAR ADMIN */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handleActivateAdmin} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Ativar Painel Admin</h3>
              <button type="button" onClick={() => setShowAdminModal(false)} className="text-zinc-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <input
              type="password"
              required
              value={adminKeyInput}
              onChange={(e) => setAdminKeyInput(e.target.value)}
              placeholder="Chave mestra do administrador"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-violet-600 font-bold text-sm">
              Desbloquear Admin
            </button>
          </form>
        </div>
      )}

      {/* MODAL VISUALIZAR POST / VÍDEO */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-1 rounded bg-violet-600/20 text-violet-300">
                {selectedPost.type}
              </span>
              <button onClick={() => setSelectedPost(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <h2 className="text-xl font-bold text-white">{selectedPost.title}</h2>
            {selectedPost.videoUrl && <MediaPlayer url={selectedPost.videoUrl} title={selectedPost.title} />}
            {!selectedPost.videoUrl && selectedPost.coverUrl && (
              <img src={selectedPost.coverUrl} alt="" className="w-full max-h-80 object-cover rounded-xl" />
            )}
            <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">{selectedPost.content}</p>
          </div>
        </div>
      )}

      {/* MODAL ARTIGO WIKI */}
      {selectedWiki && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-1 rounded bg-violet-600/20 text-violet-300">
                Wiki · {selectedWiki.category}
              </span>
              <button onClick={() => setSelectedWiki(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {selectedWiki.coverUrl && (
              <img src={selectedWiki.coverUrl} alt="" className="w-full h-48 object-cover rounded-xl" />
            )}
            <h2 className="text-xl font-bold text-white">{selectedWiki.title}</h2>
            <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">{selectedWiki.body}</p>
          </div>
        </div>
      )}

      {/* MODAL CHECKOUT DA LOJA -> ABRE TICKET DETALHADO */}
      {buyModalItem && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <form onSubmit={handleConfirmPurchaseTicket} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Finalizar Pedido via Ticket</h3>
              <button type="button" onClick={() => setBuyModalItem(null)} className="text-zinc-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">Item selecionado</p>
                <p className="font-bold text-white text-sm">{buyModalItem.name}</p>
              </div>
              <span className="font-extrabold text-emerald-400">{buyModalItem.price}</span>
            </div>

            <div>
              <label className="text-xs text-zinc-400">Seu Nick / ID no Jogo *</label>
              <input
                required
                value={buyerNick}
                onChange={(e) => setBuyerNick(e.target.value)}
                placeholder="Ex: PlayerParadox"
                className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-zinc-400">Forma de Pagamento</label>
                <select
                  value={buyerPayment}
                  onChange={(e) => setBuyerPayment(e.target.value)}
                  className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                >
                  <option value="PIX">PIX</option>
                  <option value="Cartão">Cartão</option>
                  <option value="PayPal">PayPal</option>
                  <option value="Apple Pay">Apple Pay</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400">Discord (opcional)</label>
                <input
                  value={buyerDiscord}
                  onChange={(e) => setBuyerDiscord(e.target.value)}
                  placeholder="usuario#0000"
                  className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-zinc-400">Observações adicionais</label>
              <textarea
                rows={2}
                value={buyerNotes}
                onChange={(e) => setBuyerNotes(e.target.value)}
                placeholder="Algum detalhe sobre sua compra?"
                className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <button className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm">
              Abrir Ticket de Compra
            </button>
          </form>
        </div>
      )}

      {/* MODAL NOVO TÓPICO NO FÓRUM */}
      {showNewTopicModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <form onSubmit={handleCreateTopic} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Criar Tópico no Fórum</h3>
              <button type="button" onClick={() => setShowNewTopicModal(false)} className="text-zinc-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Escolha uma Tag obrigatória *</label>
              <div className="flex flex-wrap gap-1.5">
                {FORUM_TAGS.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => setTopicTag(t.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      topicTag === t.id ? t.color : "bg-zinc-950 border-zinc-800 text-zinc-400"
                    }`}
                  >
                    #{t.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              required
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Título do tópico"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={4}
              value={topicBody}
              onChange={(e) => setTopicBody(e.target.value)}
              placeholder="Descreva o bug, sua postagem ou ideia..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <input
              value={topicMediaUrl}
              onChange={(e) => setTopicMediaUrl(e.target.value)}
              placeholder="Link de vídeo (YouTube, Vimeo ou .mp4) — opcional"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <input
              value={topicCoverUrl}
              onChange={(e) => setTopicCoverUrl(e.target.value)}
              placeholder="Link de imagem / print — opcional"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />

            <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
              Publicar no Fórum
            </button>
          </form>
        </div>
      )}

      {/* MODAL VER TÓPICO DO FÓRUM E RESPONDER */}
      {selectedTopic && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-violet-600/20 text-violet-300">
                #{selectedTopic.tag}
              </span>
              <button onClick={() => setSelectedTopic(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{selectedTopic.title}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">Postado por {selectedTopic.authorName}</p>
            </div>
            <p className="text-sm text-zinc-200 whitespace-pre-wrap">{selectedTopic.body}</p>
            {selectedTopic.mediaUrl && <MediaPlayer url={selectedTopic.mediaUrl} title={selectedTopic.title} />}
            {selectedTopic.coverUrl && (
              <img src={selectedTopic.coverUrl} alt="" className="w-full max-h-72 object-cover rounded-xl" />
            )}

            <div className="border-t border-zinc-800 pt-4 space-y-3">
              <h4 className="text-xs font-bold uppercase text-zinc-400">
                Respostas ({selectedTopic.replies?.length || 0})
              </h4>
              {(selectedTopic.replies || []).map((rep, idx) => (
                <div key={idx} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{rep.authorName}</span>
                    {rep.isAdmin && (
                      <span className="px-1.5 py-0.5 rounded bg-violet-600/30 text-violet-300 text-[10px] font-bold">
                        STAFF
                      </span>
                    )}
                  </div>
                  <p className="text-zinc-300">{rep.text}</p>
                </div>
              ))}

              <form onSubmit={handleSendTopicReply} className="flex gap-2">
                <input
                  value={topicReply}
                  onChange={(e) => setTopicReply(e.target.value)}
                  placeholder="Responder tópico..."
                  className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
                />
                <button className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-bold">Responder</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ABRIR TICKET DE SUPORTE */}
      {showNewTicketModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <form onSubmit={handleCreateSupportTicket} className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">Abrir Ticket de Suporte</h3>
              <button type="button" onClick={() => setShowNewTicketModal(false)} className="text-zinc-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Assunto do atendimento"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              >
                <option value="Suporte Geral">Suporte Geral</option>
                <option value="Reportar Bug">Reportar Bug</option>
                <option value="Denúncia">Denúncia</option>
                <option value="Financeiro">Financeiro</option>
              </select>
              <select
                value={ticketPriority}
                onChange={(e) => setTicketPriority(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
              >
                <option value="Baixa">Prioridade Baixa</option>
                <option value="Normal">Prioridade Normal</option>
                <option value="Alta">Prioridade Alta</option>
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={ticketDescription}
              onChange={(e) => setTicketDescription(e.target.value)}
              placeholder="Explique detalhadamente como podemos ajudar..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
              Criar Ticket
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
