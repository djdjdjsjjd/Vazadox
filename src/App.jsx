import React, { useState, useEffect, useMemo } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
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
} from "firebase/firestore";
import {
  Film,
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  Plus,
  Trash2,
  Eye,
  Play,
  X,
  LogOut,
  Search,
  Copy,
  Check,
  FolderLock,
  Sparkles,
  Users,
  BarChart3,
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

const APP_ID = "vazadox";
const MASTER_ADMIN_CODE = "VAZADOX-ADMIN";

const colVideos = () => collection(db, "artifacts", APP_ID, "public", "data", "videos");
const colCategories = () => collection(db, "artifacts", APP_ID, "public", "data", "categories");
const colCodes = () => collection(db, "artifacts", APP_ID, "public", "data", "access_codes");
const docUserSession = (uid) => doc(db, "artifacts", APP_ID, "users", uid, "session", "profile");

function extractEmbedUrl(rawUrl = "") {
  const url = rawUrl.trim();
  if (!url) return "";

  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,})/);
  if (ytWatch?.[1]) {
    return `https://www.youtube.com/embed/${ytWatch[1]}`;
  }

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo?.[1]) {
    return `https://player.vimeo.com/video/${vimeo[1]}`;
  }

  if (url.includes("/embed/") || url.includes("player.vimeo.com")) {
    return url;
  }

  return url;
}

function isDirectVideoFile(url = "") {
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url.trim());
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [codes, setCodes] = useState([]);

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [unlockedCategories, setUnlockedCategories] = useState([]);
  const [activeCodeLabel, setActiveCodeLabel] = useState("");

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("code");
  const [codeInput, setCodeInput] = useState("");
  const [adminPassInput, setAdminPassInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminTab, setAdminTab] = useState("videos");

  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoThumb, setVideoThumb] = useState("");
  const [videoCategory, setVideoCategory] = useState("");
  const [videoDescription, setVideoDescription] = useState("");

  const [newCatName, setNewCatName] = useState("");
  const [newCatLocked, setNewCatLocked] = useState(false);

  const [newCodeValue, setNewCodeValue] = useState("");
  const [newCodeRole, setNewCodeRole] = useState("viewer");
  const [newCodeCategories, setNewCodeCategories] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setAuthReady(true);
      } else {
        try {
          const cred = await signInAnonymously(auth);
          setUser(cred.user);
        } catch (err) {
          console.error("Erro no login anônimo:", err);
        } finally {
          setAuthReady(true);
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return;
    const unsubSession = onSnapshot(docUserSession(user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setIsAdmin(Boolean(data.isAdmin));
        setUnlockedCategories(Array.isArray(data.unlockedCategories) ? data.unlockedCategories : []);
        setActiveCodeLabel(data.codeLabel || "");
      }
    });
    return () => unsubSession();
  }, [user]);

  useEffect(() => {
    if (!authReady || !user) return;

    const unsubVideos = onSnapshot(colVideos(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setVideos(list);
    });

    const unsubCats = onSnapshot(colCategories(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      setCategories(list);
    });

    const unsubCodes = onSnapshot(colCodes(), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setCodes(list);
    });

    return () => {
      unsubVideos();
      unsubCats();
      unsubCodes();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (categories.length > 0 && !videoCategory) {
      setVideoCategory(categories[0].id);
    }
  }, [categories, videoCategory]);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categories]);

  const isCategoryUnlocked = (catId) => {
    if (isAdmin) return true;
    const cat = categoryMap[catId];
    if (!cat || !cat.locked) return true;
    return unlockedCategories.includes(catId);
  };

  const filteredVideos = useMemo(() => {
    return videos.filter((v) => {
      const matchesCat = activeCategory === "ALL" || v.categoryId === activeCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (v.title || "").toLowerCase().includes(q) ||
        (v.description || "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [videos, activeCategory, searchQuery]);

  const totalViews = useMemo(() => {
    return videos.reduce((acc, v) => acc + (Number(v.views) || 0), 0);
  }, [videos]);

  const handleOpenVideo = async (video) => {
    if (!isCategoryUnlocked(video.categoryId)) {
      setAuthMode("code");
      setAuthError("Esta categoria é protegida. Insira um código de acesso válido.");
      setShowAuthModal(true);
      return;
    }

    setSelectedVideo(video);

    try {
      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "videos", video.id), {
        views: increment(1),
      });
    } catch (err) {
      console.error("Erro ao contar visualização:", err);
    }
  };

  const handleCodeLogin = async (e) => {
    e.preventDefault();
    if (!user) return;
    setAuthLoading(true);
    setAuthError("");

    const cleanCode = codeInput.trim().toUpperCase();
    if (!cleanCode) {
      setAuthError("Digite um código de acesso.");
      setAuthLoading(false);
      return;
    }

    try {
      if (cleanCode === MASTER_ADMIN_CODE) {
        await setDoc(
          docUserSession(user.uid),
          {
            isAdmin: true,
            codeLabel: "ADMIN MESTRE",
            unlockedCategories: categories.map((c) => c.id),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        setCodeInput("");
        setShowAuthModal(false);
        setShowAdminPanel(true);
        setAuthLoading(false);
        return;
      }

      const matched = codes.find(
        (c) => (c.code || "").trim().toUpperCase() === cleanCode && c.active !== false
      );

      if (!matched) {
        setAuthError("Código inválido ou inativo.");
        setAuthLoading(false);
        return;
      }

      const grantsAdmin = matched.role === "admin";
      const grantedCats = Array.isArray(matched.allowedCategories) ? matched.allowedCategories : [];
      const mergedCats = Array.from(new Set([...unlockedCategories, ...grantedCats]));

      await setDoc(
        docUserSession(user.uid),
        {
          isAdmin: isAdmin || grantsAdmin,
          codeLabel: matched.code,
          unlockedCategories: mergedCats,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "access_codes", matched.id), {
        uses: increment(1),
      });

      setCodeInput("");
      setShowAuthModal(false);
      if (grantsAdmin) {
        setShowAdminPanel(true);
      }
    } catch (err) {
      console.error("Erro ao validar código:", err);
      setAuthError("Falha ao validar código. Tente novamente.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminKeyLogin = async (e) => {
    e.preventDefault();
    if (!user) return;
    setAuthLoading(true);
    setAuthError("");

    if (adminPassInput.trim() !== MASTER_ADMIN_CODE) {
      setAuthError("Chave administrativa incorreta.");
      setAuthLoading(false);
      return;
    }

    try {
      await setDoc(
        docUserSession(user.uid),
        {
          isAdmin: true,
          codeLabel: "ADMIN",
          unlockedCategories: categories.map((c) => c.id),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setAdminPassInput("");
      setShowAuthModal(false);
      setShowAdminPanel(true);
    } catch (err) {
      console.error("Erro ao entrar como admin:", err);
      setAuthError("Erro ao ativar sessão administrativa.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetSession = async () => {
    if (!user) return;
    try {
      await setDoc(docUserSession(user.uid), {
        isAdmin: false,
        unlockedCategories: [],
        codeLabel: "",
        updatedAt: serverTimestamp(),
      });
      setShowAdminPanel(false);
      if (activeCategory !== "ALL" && !isCategoryUnlocked(activeCategory)) {
        setActiveCategory("ALL");
      }
    } catch (err) {
      console.error("Erro ao sair da sessão:", err);
    }
  };

  const handleCreateVideo = async (e) => {
    e.preventDefault();
    if (!videoTitle.trim() || !videoUrl.trim()) return;

    try {
      await addDoc(colVideos(), {
        title: videoTitle.trim(),
        url: videoUrl.trim(),
        thumbnail: videoThumb.trim(),
        categoryId: videoCategory || "",
        description: videoDescription.trim(),
        views: 0,
        createdAt: serverTimestamp(),
      });
      setVideoTitle("");
      setVideoUrl("");
      setVideoThumb("");
      setVideoDescription("");
    } catch (err) {
      console.error("Erro ao adicionar vídeo:", err);
    }
  };

  const handleDeleteVideo = async (id) => {
    try {
      await deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "videos", id));
      if (selectedVideo?.id === id) setSelectedVideo(null);
    } catch (err) {
      console.error("Erro ao excluir vídeo:", err);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      const ref = await addDoc(colCategories(), {
        name: newCatName.trim(),
        locked: newCatLocked,
        createdAt: serverTimestamp(),
      });
      setNewCatName("");
      setNewCatLocked(false);
      if (!videoCategory) setVideoCategory(ref.id);
    } catch (err) {
      console.error("Erro ao criar categoria:", err);
    }
  };

  const handleToggleCategoryLock = async (cat) => {
    try {
      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "categories", cat.id), {
        locked: !cat.locked,
      });
    } catch (err) {
      console.error("Erro ao alterar bloqueio:", err);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "categories", id));
      if (activeCategory === id) setActiveCategory("ALL");
    } catch (err) {
      console.error("Erro ao excluir categoria:", err);
    }
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let part = "";
    for (let i = 0; i < 6; i++) {
      part += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewCodeValue(`VZX-${part}`);
  };

  const toggleCodeCategory = (catId) => {
    setNewCodeCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleCreateCode = async (e) => {
    e.preventDefault();
    const formatted = newCodeValue.trim().toUpperCase();
    if (!formatted) return;

    try {
      await addDoc(colCodes(), {
        code: formatted,
        role: newCodeRole,
        allowedCategories: newCodeCategories,
        active: true,
        uses: 0,
        createdAt: serverTimestamp(),
      });
      setNewCodeValue("");
      setNewCodeCategories([]);
      setNewCodeRole("viewer");
    } catch (err) {
      console.error("Erro ao criar código:", err);
    }
  };

  const handleToggleCodeActive = async (item) => {
    try {
      await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "access_codes", item.id), {
        active: item.active === false ? true : false,
      });
    } catch (err) {
      console.error("Erro ao alternar código:", err);
    }
  };

  const handleDeleteCode = async (id) => {
    try {
      await deleteDoc(doc(db, "artifacts", APP_ID, "public", "data", "access_codes", id));
    } catch (err) {
      console.error("Erro ao excluir código:", err);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              setActiveCategory("ALL");
              setShowAdminPanel(false);
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400 group-hover:bg-violet-600/30 transition">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-lg text-white block leading-none">
                Vazadox
              </span>
              <span className="text-[11px] text-zinc-400">Distribuição Privada</span>
            </div>
          </button>

          <div className="flex-1 max-w-md min-w-[180px]">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar vídeos..."
                className="w-full bg-zinc-900/90 border border-zinc-800 focus:border-violet-500/70 rounded-xl pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeCodeLabel && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                {activeCodeLabel}
              </span>
            )}

            {isAdmin && (
              <button
                onClick={() => setShowAdminPanel((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  showAdminPanel
                    ? "bg-violet-600 border-violet-500 text-white"
                    : "bg-zinc-900 border-zinc-800 text-violet-300 hover:border-violet-500/50"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}

            <button
              onClick={() => {
                setAuthError("");
                setShowAuthModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 transition"
            >
              <KeyRound className="w-4 h-4 text-violet-400" />
              <span>{isAdmin || unlockedCategories.length > 0 ? "Códigos" : "Entrar"}</span>
            </button>

            {(isAdmin || unlockedCategories.length > 0) && (
              <button
                onClick={handleResetSession}
                title="Sair / bloquear categorias"
                className="p-2 rounded-xl bg-zinc-900 hover:bg-red-500/15 border border-zinc-800 hover:border-red-500/40 text-zinc-400 hover:text-red-300 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
              <span>Vídeos</span>
              <Film className="w-4 h-4 text-violet-400" />
            </div>
            <p className="text-2xl font-bold text-white">{videos.length}</p>
          </div>
          <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
              <span>Categorias</span>
              <FolderLock className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-white">{categories.length}</p>
          </div>
          <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
              <span>Visualizações</span>
              <BarChart3 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white">{totalViews}</p>
          </div>
          <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-zinc-400 text-xs mb-1">
              <span>Códigos Ativos</span>
              <Users className="w-4 h-4 text-sky-400" />
            </div>
            <p className="text-2xl font-bold text-white">
              {codes.filter((c) => c.active !== false).length}
            </p>
          </div>
        </div>

        {isAdmin && showAdminPanel && (
          <section className="bg-zinc-900/90 border border-violet-500/30 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-violet-400" />
                <h2 className="text-base font-bold text-white">Painel Administrativo</h2>
              </div>

              <div className="flex gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                {[
                  { id: "videos", label: "Vídeos" },
                  { id: "categories", label: "Categorias" },
                  { id: "codes", label: "Códigos" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setAdminTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      adminTab === tab.id
                        ? "bg-violet-600 text-white"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {adminTab === "videos" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateVideo} className="space-y-3 bg-zinc-950/70 p-4 rounded-xl border border-zinc-800/80">
                  <h3 className="text-sm font-semibold text-white">Publicar Novo Vídeo</h3>
                  <input
                    type="text"
                    required
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="Título do vídeo"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <input
                    type="url"
                    required
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="URL do vídeo (YouTube, Vimeo ou .mp4)"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <input
                    type="url"
                    value={videoThumb}
                    onChange={(e) => setVideoThumb(e.target.value)}
                    placeholder="URL da capa / thumbnail (opcional)"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <select
                    value={videoCategory}
                    onChange={(e) => setVideoCategory(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  >
                    <option value="">Sem categoria</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.locked ? "(Protegida)" : "(Pública)"}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={videoDescription}
                    onChange={(e) => setVideoDescription(e.target.value)}
                    placeholder="Descrição curta..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar Vídeo
                  </button>
                </form>

                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  <h3 className="text-sm font-semibold text-white">Vídeos Cadastrados ({videos.length})</h3>
                  {videos.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-6 text-center">Nenhum vídeo cadastrado ainda.</p>
                  ) : (
                    videos.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between gap-3 bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{v.title}</p>
                          <p className="text-xs text-zinc-400">
                            {categoryMap[v.categoryId]?.name || "Geral"} · {v.views || 0} views
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteVideo(v.id)}
                          className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {adminTab === "categories" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateCategory} className="space-y-3 bg-zinc-950/70 p-4 rounded-xl border border-zinc-800/80">
                  <h3 className="text-sm font-semibold text-white">Nova Categoria</h3>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Ex: VIP, Bastidores, Exclusivos"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <label className="flex items-center gap-2.5 text-sm text-zinc-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newCatLocked}
                      onChange={(e) => setNewCatLocked(e.target.checked)}
                      className="rounded border-zinc-700 bg-zinc-900 text-violet-600"
                    />
                    <span>Proteger categoria por código de acesso</span>
                  </label>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    Criar Categoria
                  </button>
                </form>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-white">Categorias ({categories.length})</h3>
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        {cat.locked ? (
                          <Lock className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Unlock className="w-4 h-4 text-emerald-400" />
                        )}
                        <span className="text-sm font-medium text-white">{cat.name}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleCategoryLock(cat)}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition"
                        >
                          {cat.locked ? "Desbloquear" : "Proteger"}
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminTab === "codes" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <form onSubmit={handleCreateCode} className="space-y-3 bg-zinc-950/70 p-4 rounded-xl border border-zinc-800/80">
                  <h3 className="text-sm font-semibold text-white">Gerar Código de Acesso</h3>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newCodeValue}
                      onChange={(e) => setNewCodeValue(e.target.value.toUpperCase())}
                      placeholder="Ex: VZX-VIP99"
                      className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm uppercase outline-none focus:border-violet-500"
                    />
                    <button
                      type="button"
                      onClick={generateRandomCode}
                      className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition"
                    >
                      Sortear
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Nível de permissão</label>
                    <select
                      value={newCodeRole}
                      onChange={(e) => setNewCodeRole(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none focus:border-violet-500"
                    >
                      <option value="viewer">Espectador (desbloqueia categorias)</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>

                  {categories.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-xs text-zinc-400">Categorias liberadas por este código:</span>
                      <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => {
                          const checked = newCodeCategories.includes(cat.id);
                          return (
                            <button
                              type="button"
                              key={cat.id}
                              onClick={() => toggleCodeCategory(cat.id)}
                              className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                                checked
                                  ? "bg-violet-600/30 border-violet-500 text-violet-200"
                                  : "bg-zinc-900 border-zinc-800 text-zinc-400"
                              }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 rounded-xl text-sm transition"
                  >
                    <KeyRound className="w-4 h-4" />
                    Criar Código
                  </button>
                </form>

                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  <h3 className="text-sm font-semibold text-white">Códigos Criados ({codes.length})</h3>
                  {codes.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-white">{item.code}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              item.active !== false
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-zinc-800 text-zinc-400"
                            }`}
                          >
                            {item.active !== false ? "Ativo" : "Inativo"}
                          </span>
                          {item.role === "admin" && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-semibold">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Usos: {item.uses || 0} · Categorias: {item.allowedCategories?.length || 0}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => copyToClipboard(item.code, item.id)}
                          className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
                          title="Copiar código"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleToggleCodeActive(item)}
                          className="px-2 py-1 rounded-lg text-xs bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition"
                        >
                          {item.active !== false ? "Desativar" : "Ativar"}
                        </button>
                        <button
                          onClick={() => handleDeleteCode(item.id)}
                          className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveCategory("ALL")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
              activeCategory === "ALL"
                ? "bg-white text-zinc-950 border-white"
                : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700"
            }`}
          >
            Todos
          </button>

          {categories.map((cat) => {
            const unlocked = isCategoryUnlocked(cat.id);
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  if (cat.locked && !unlocked) {
                    setAuthMode("code");
                    setAuthError(`Digite um código para acessar "${cat.name}".`);
                    setShowAuthModal(true);
                    return;
                  }
                  setActiveCategory(cat.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                  active
                    ? "bg-violet-600 text-white border-violet-500"
                    : "bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                {cat.locked &&
                  (unlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ))}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {filteredVideos.length === 0 ? (
          <div className="bg-zinc-900/50 border border-zinc-800/80 rounded-2xl p-12 text-center space-y-2">
            <Film className="w-10 h-10 text-zinc-600 mx-auto" />
            <p className="text-sm font-medium text-zinc-300">Nenhum vídeo encontrado</p>
            <p className="text-xs text-zinc-500">
              {isAdmin
                ? "Use o painel Admin acima para publicar o primeiro vídeo."
                : "Entre com um código de acesso ou aguarde novos lançamentos."}
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredVideos.map((video) => {
              const unlocked = isCategoryUnlocked(video.categoryId);
              const catName = categoryMap[video.categoryId]?.name || "Geral";

              return (
                <article
                  key={video.id}
                  onClick={() => handleOpenVideo(video)}
                  className="group cursor-pointer bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800/90 hover:border-violet-500/40 rounded-2xl overflow-hidden transition flex flex-col"
                >
                  <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                    {video.thumbnail ? (
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className={`w-full h-full object-cover transition duration-300 group-hover:scale-105 ${
                          !unlocked ? "blur-md scale-105 opacity-50" : ""
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950">
                        <Film className="w-10 h-10 text-zinc-700" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      {unlocked ? (
                        <div className="w-12 h-12 rounded-full bg-violet-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 bg-zinc-950/85 border border-amber-500/40 px-4 py-2.5 rounded-xl">
                          <Lock className="w-5 h-5 text-amber-400" />
                          <span className="text-xs font-semibold text-amber-200">Código necessário</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-zinc-800/90 text-zinc-300 font-medium">
                          {catName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {video.views || 0}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white text-base line-clamp-1 group-hover:text-violet-300 transition">
                        {video.title}
                      </h3>
                      {video.description && (
                        <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{video.description}</p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <h3 className="font-bold text-white text-sm sm:text-base truncate pr-4">
                {selectedVideo.title}
              </h3>
              <button
                onClick={() => setSelectedVideo(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video bg-black">
              {isDirectVideoFile(selectedVideo.url) ? (
                <video
                  src={selectedVideo.url}
                  controls
                  autoPlay
                  className="w-full h-full"
                />
              ) : (
                <iframe
                  src={extractEmbedUrl(selectedVideo.url)}
                  title={selectedVideo.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>

            {selectedVideo.description && (
              <div className="p-4 text-xs sm:text-sm text-zinc-300 border-t border-zinc-800/80">
                {selectedVideo.description}
              </div>
            )}
          </div>
        </div>
      )}

      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-violet-400" />
                <h3 className="font-bold text-white text-base">Acesso Vazadox</h3>
              </div>
              <button
                onClick={() => setShowAuthModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("code");
                  setAuthError("");
                }}
                className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                  authMode === "code" ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                Código de Acesso
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("admin");
                  setAuthError("");
                }}
                className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                  authMode === "admin" ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                Painel Admin
              </button>
            </div>

            {authError && (
              <div className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                {authError}
              </div>
            )}

            {authMode === "code" ? (
              <form onSubmit={handleCodeLogin} className="space-y-3">
                <input
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Digite seu código (ex: VZX-ABC123)"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-violet-500 rounded-xl px-3.5 py-2.5 text-sm uppercase outline-none"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition"
                >
                  {authLoading ? "Validando..." : "Validar Código"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminKeyLogin} className="space-y-3">
                <input
                  type="password"
                  required
                  value={adminPassInput}
                  onChange={(e) => setAdminPassInput(e.target.value)}
                  placeholder="Chave administrativa"
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-violet-500 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition"
                >
                  {authLoading ? "Entrando..." : "Entrar como Admin"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
