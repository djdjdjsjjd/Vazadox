import React, { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { Bell, User, Sliders, CheckCheck, X, Eye, Edit } from "lucide-react";
import { db, APP_ID } from "../config/firebase";
import { fileToDataUrl } from "../utils/media";

const ACCOUNT_SECTIONS = [
  "Minha conta",
  "Perfil",
  "Privacidade",
  "Segurança",
  "Dispositivos",
  "Aplicativos conectados",
  "Aparência",
  "Notificações",
  "Avançadas",
  "Suporte",
  "Informações do aplicativo",
  "Sair da conta",
];

export default function NotificationsAndAccountModal({
  open,
  onClose,
  initialTab = "notifications", // notifications | profile | settings
  user,
  profile,
  servers = [],
  onLogout,
}) {
  const [tab, setTab] = useState(initialTab);
  const [profileMode, setProfileMode] = useState("view"); // view | edit
  const [section, setSection] = useState("Minha conta");
  const [notifications, setNotifications] = useState([]);
  const [notifFilter, setNotifFilter] = useState("all");

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [pronouns, setPronouns] = useState("");
  const [avatar, setAvatar] = useState("");
  const [banner, setBanner] = useState("");
  const [badgesText, setBadgesText] = useState("");
  const [status, setStatus] = useState("Online");

  const [prefs, setPrefs] = useState({
    allowDmsFromNonFriends: true,
    showOnlineStatus: true,
    notifyMentions: true,
    notifyReplies: true,
    notifyInvites: true,
    notifyEvents: true,
    notifyServerChanges: true,
    hardwareAccel: true,
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || profile.username || "");
    setUsername(profile.username || "");
    setBio(profile.bio || "");
    setPronouns(profile.pronouns || "");
    setAvatar(profile.avatar || "");
    setBanner(profile.banner || "");
    setStatus(profile.status || "Online");
    setBadgesText((profile.badges || []).join(", "));
    if (profile.accountPrefs) {
      setPrefs((prev) => ({ ...prev, ...profile.accountPrefs }));
    }
  }, [profile]);

  useEffect(() => {
    if (!open || !user?.uid) return;
    const q = query(
      collection(db, "artifacts", APP_ID, "public", "data", "notifications"),
      where("recipientUid", "==", user.uid)
    );
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setNotifications(list);
    });
  }, [open, user]);

  if (!open) return null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.uid) return alert("Faça login para salvar seu perfil.");
    const cleanUsername = username.trim().replace(/\s+/g, "_");
    if (!cleanUsername) return alert("Nome de usuário inválido.");

    const badges = badgesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    await setDoc(
      doc(db, "artifacts", APP_ID, "public", "data", "users", user.uid),
      {
        displayName: displayName.trim() || cleanUsername,
        username: cleanUsername,
        bio: bio.trim(),
        pronouns: pronouns.trim(),
        avatar,
        banner,
        status,
        badges,
        accountPrefs: prefs,
      },
      { merge: true }
    );
    setProfileMode("view");
    alert("Perfil salvo no banco de dados!");
  };

  const handleSavePrefs = async () => {
    if (!user?.uid) return;
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "users", user.uid), {
      accountPrefs: prefs,
    });
    alert("Preferências salvas!");
  };

  const handleMarkNotifRead = async (id) => {
    await updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "notifications", id), {
      read: true,
    });
  };

  const handleMarkAllRead = async () => {
    await Promise.all(
      notifications
        .filter((n) => !n.read)
        .map((n) =>
          updateDoc(doc(db, "artifacts", APP_ID, "public", "data", "notifications", n.id), {
            read: true,
          })
        )
    );
  };

  const visibleNotifs = notifications.filter((n) =>
    notifFilter === "all" ? true : n.type === notifFilter
  );

  const userServers = servers.filter(
    (s) => s.ownerId === user?.uid || (s.memberUids || []).includes(user?.uid)
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-4xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "notifications", label: "Notificações", icon: Bell },
              { id: "profile", label: "Perfil", icon: User },
              { id: "settings", label: "Configurações da Conta", icon: Sliders },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                  tab === id ? "bg-[#5865f2] text-white" : "bg-[#1e1f22] text-zinc-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === "notifications" && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "Todas" },
                  { id: "dm", label: "Mensagens" },
                  { id: "friend_request", label: "Amizades" },
                  { id: "mention", label: "Menções" },
                  { id: "invite", label: "Convites" },
                  { id: "event", label: "Eventos" },
                  { id: "server", label: "Servidores" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNotifFilter(f.id)}
                    className={`px-2.5 py-1 rounded ${
                      notifFilter === f.id ? "bg-[#5865f2] text-white font-bold" : "bg-[#1e1f22] text-zinc-300"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="px-2.5 py-1 rounded bg-[#23a559] text-white font-bold flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Marcar todas lidas
              </button>
            </div>

            {visibleNotifs.length === 0 ? (
              <p className="text-zinc-400 py-8 text-center">Nenhuma notificação nesta categoria.</p>
            ) : (
              visibleNotifs.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleMarkNotifRead(n.id)}
                  className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 ${
                    n.read ? "bg-[#1e1f22]/70 border-white/5 opacity-75" : "bg-[#1e1f22] border-[#5865f2]/50"
                  }`}
                >
                  <div>
                    <p className="font-bold text-white">{n.title}</p>
                    <p className="text-zinc-400">{n.body}</p>
                  </div>
                  {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-[#5865f2] shrink-0" />}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "profile" && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProfileMode("view")}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 ${
                  profileMode === "view" ? "bg-[#5865f2] text-white" : "bg-[#1e1f22]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Visualizar
              </button>
              <button
                type="button"
                onClick={() => setProfileMode("edit")}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 ${
                  profileMode === "edit" ? "bg-[#5865f2] text-white" : "bg-[#1e1f22]"
                }`}
              >
                <Edit className="w-3.5 h-3.5" /> Editar Perfil
              </button>
            </div>

            {profileMode === "view" ? (
              <div className="rounded-2xl overflow-hidden bg-[#1e1f22] border border-white/10">
                <div
                  style={
                    banner
                      ? { backgroundImage: `url(${banner})`, backgroundSize: "cover", backgroundPosition: "center" }
                      : undefined
                  }
                  className="h-28 bg-gradient-to-r from-[#5865f2] to-purple-700"
                />
                <div className="p-4 space-y-3">
                  <div className="flex items-end gap-3 -mt-12">
                    {avatar ? (
                      <img src={avatar} alt="" className="w-20 h-20 rounded-full object-cover border-4 border-[#1e1f22]" />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-[#5865f2] text-white font-black text-xl flex items-center justify-center border-4 border-[#1e1f22]">
                        {(username || "U")[0].toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="text-base font-extrabold text-white">{displayName || username}</p>
                      <p className="text-zinc-400">
                        @{username} {pronouns ? `• ${pronouns}` : ""}
                      </p>
                    </div>
                  </div>

                  {bio && <p className="text-zinc-200">{bio}</p>}

                  <div className="flex flex-wrap gap-1.5">
                    {(profile?.badges || []).map((b) => (
                      <span key={b} className="px-2 py-0.5 rounded bg-[#5865f2]/25 text-[#c9cdff] font-bold">
                        {b}
                      </span>
                    ))}
                  </div>

                  <div>
                    <p className="font-bold text-zinc-400 mb-1">Servidores ({userServers.length})</p>
                    <div className="flex flex-wrap gap-1.5">
                      {userServers.map((s) => (
                        <span key={s.id} className="px-2.5 py-1 rounded bg-[#2b2d31] text-zinc-200">
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="p-4 rounded-xl bg-[#1e1f22] space-y-3">
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400">Nome de exibição</label>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400">Nome de usuário</label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400">Pronomes</label>
                    <input
                      value={pronouns}
                      onChange={(e) => setPronouns(e.target.value)}
                      placeholder="ele/dele, ela/dela..."
                      className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white"
                    >
                      <option value="Online">Online</option>
                      <option value="Ausente">Ausente</option>
                      <option value="Não perturbe">Não perturbe</option>
                      <option value="Invisível">Invisível</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-zinc-400">Biografia</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                  />
                </div>

                <div>
                  <label className="text-zinc-400">Insígnias (separadas por vírgula)</label>
                  <input
                    value={badgesText}
                    onChange={(e) => setBadgesText(e.target.value)}
                    placeholder="Fundador, VIP, Criador"
                    className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400">Foto de perfil (URL ou arquivo)</label>
                    <div className="flex gap-1.5 mt-1">
                      <input
                        value={avatar}
                        onChange={(e) => setAvatar(e.target.value)}
                        className="flex-1 min-w-0 bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-white"
                      />
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#35373c] cursor-pointer">
                        Foto
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) setAvatar(await fileToDataUrl(f));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="text-zinc-400">Banner (URL ou arquivo)</label>
                    <div className="flex gap-1.5 mt-1">
                      <input
                        value={banner}
                        onChange={(e) => setBanner(e.target.value)}
                        className="flex-1 min-w-0 bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-white"
                      />
                      <label className="px-2.5 py-1.5 rounded-lg bg-[#35373c] cursor-pointer">
                        Banner
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f) setBanner(await fileToDataUrl(f));
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#5865f2] text-white font-bold"
                >
                  Salvar Alterações do Perfil
                </button>
              </form>
            )}
          </div>
        )}

        {tab === "settings" && (
          <div className="grid md:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#1e1f22] rounded-xl p-2 space-y-1">
              {ACCOUNT_SECTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    if (sec === "Sair da conta") {
                      onLogout?.();
                      onClose();
                    } else {
                      setSection(sec);
                    }
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg font-semibold ${
                    sec === "Sair da conta"
                      ? "text-red-400 hover:bg-red-500/10"
                      : section === sec
                      ? "bg-[#5865f2] text-white"
                      : "text-zinc-300 hover:bg-[#2b2d31]"
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <div className="md:col-span-2 bg-[#1e1f22] rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-sm text-white">{section}</h4>

              {section === "Minha conta" && (
                <div className="space-y-1.5 text-zinc-300">
                  <p>E-mail: {user?.email || "Não autenticado"}</p>
                  <p>Usuário: @{profile?.username || "Visitante"}</p>
                  <p>Saldo StarS: {profile?.stars ?? 100}</p>
                </div>
              )}

              {section === "Perfil" && (
                <button
                  type="button"
                  onClick={() => {
                    setTab("profile");
                    setProfileMode("edit");
                  }}
                  className="px-3 py-2 rounded-lg bg-[#5865f2] text-white font-bold"
                >
                  Abrir Editor Completo de Perfil
                </button>
              )}

              {section === "Privacidade" && (
                <div className="space-y-2">
                  <label className="flex items-center justify-between">
                    <span>Permitir mensagens diretas de não-amigos</span>
                    <input
                      type="checkbox"
                      checked={prefs.allowDmsFromNonFriends}
                      onChange={(e) => setPrefs((p) => ({ ...p, allowDmsFromNonFriends: e.target.checked }))}
                    />
                  </label>
                  <label className="flex items-center justify-between">
                    <span>Mostrar estado online</span>
                    <input
                      type="checkbox"
                      checked={prefs.showOnlineStatus}
                      onChange={(e) => setPrefs((p) => ({ ...p, showOnlineStatus: e.target.checked }))}
                    />
                  </label>
                  <button type="button" onClick={handleSavePrefs} className="px-3 py-1.5 rounded bg-[#5865f2] text-white font-bold">
                    Salvar Privacidade
                  </button>
                </div>
              )}

              {section === "Segurança" && (
                <p className="text-zinc-300">
                  Sessão autenticada via Firebase Authentication. Recomendamos usar senha forte e verificar seu e-mail na conta Google/E-mail.
                </p>
              )}

              {section === "Dispositivos" && (
                <p className="text-zinc-300 font-mono break-all">
                  Navegador atual: {navigator.userAgent}
                </p>
              )}

              {section === "Aplicativos conectados" && (
                <p className="text-zinc-300">
                  Integrações ativas: Firebase Auth, Cloud Firestore e Ponte WebRTC (QR Code).
                </p>
              )}

              {section === "Aparência" && (
                <p className="text-zinc-300">
                  Use o botão <strong>Interface</strong> na barra principal para alternar tema, posição da barra e efeito Sakura.
                </p>
              )}

              {section === "Notificações" && (
                <div className="space-y-2">
                  {[
                    ["notifyMentions", "Menções"],
                    ["notifyReplies", "Respostas"],
                    ["notifyInvites", "Convites"],
                    ["notifyEvents", "Eventos"],
                    ["notifyServerChanges", "Alterações relevantes nos servidores"],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between">
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[key])}
                        onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                      />
                    </label>
                  ))}
                  <button type="button" onClick={handleSavePrefs} className="px-3 py-1.5 rounded bg-[#5865f2] text-white font-bold">
                    Salvar Notificações
                  </button>
                </div>
              )}

              {section === "Avançadas" && (
                <label className="flex items-center justify-between">
                  <span>Modo de alta performance de renderização</span>
                  <input
                    type="checkbox"
                    checked={prefs.hardwareAccel}
                    onChange={(e) => setPrefs((p) => ({ ...p, hardwareAccel: e.target.checked }))}
                  />
                </label>
              )}

              {section === "Suporte" && (
                <p className="text-zinc-300">
                  Para suporte técnico, revise as regras do Firestore e os logs do servidor no painel administrativo.
                </p>
              )}

              {section === "Informações do aplicativo" && (
                <p className="text-zinc-300">
                  Paradox Hub • Workspace ID: <span className="font-mono">{APP_ID}</span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
