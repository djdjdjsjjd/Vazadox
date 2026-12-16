import React, { useState, useEffect } from "react";
import {
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from "firebase/firestore";
import {
  Shield,
  Link2,
  Copy,
  Check,
  Ban,
  VolumeX,
  UserMinus,
  ScrollText,
  X,
  Upload,
} from "lucide-react";
import { db, APP_ID, colModLogs } from "../config/firebase";
import { fileToDataUrl } from "../utils/media";

const FONT_STYLES = [
  { id: "sans", label: "Padrão Moderno", cls: "font-sans" },
  { id: "serif", label: "Clássico Serif", cls: "font-serif" },
  { id: "mono", label: "Tech Mono", cls: "font-mono" },
  { id: "black-italic", label: "Impacto Itálico", cls: "font-black italic tracking-wider" },
];

export default function ServerFullConfigModal({ open, onClose, server, currentUser }) {
  const [name, setName] = useState("");
  const [fontStyle, setFontStyle] = useState("sans");
  const [bio, setBio] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bgUrl, setBgUrl] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [roleName, setRoleName] = useState("");
  const [roleColor, setRoleColor] = useState("#5865f2");

  const [targetUser, setTargetUser] = useState("");
  const [reason, setReason] = useState("");
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    if (!server) return;
    setName(server.name || "");
    setFontStyle(server.fontStyle || "sans");
    setBio(server.bio || "");
    setBannerUrl(server.bannerUrl || "");
    setBgUrl(server.bgUrl || "");
  }, [server]);

  useEffect(() => {
    if (!open || !server?.id) return;
    return onSnapshot(colModLogs(server.id), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setLogs(list);
    });
  }, [open, server]);

  if (!open || !server?.id) return null;

  const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", server.id);
  const inviteCode = server.inviteCode || server.id.slice(0, 8);
  const inviteLink = `${window.location.origin}/?invite=${inviteCode}`;

  const handleSaveServerInfo = async (e) => {
    e.preventDefault();
    await updateDoc(serverRef, {
      name: name.trim() || server.name,
      fontStyle,
      bio: bio.trim(),
      bannerUrl: bannerUrl.trim(),
      bgUrl: bgUrl.trim(),
      inviteCode,
    });
    alert("Configurações do servidor salvas!");
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch (_) {
      alert(`Link de convite: ${inviteLink}`);
    }
  };

  const handleAddRole = async (e) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    await updateDoc(serverRef, {
      roles: arrayUnion({
        id: `role-${Date.now()}`,
        name: roleName.trim(),
        color: roleColor,
      }),
    });
    setRoleName("");
  };

  const handleModAction = async (actionLabel) => {
    if (!targetUser.trim()) return;
    if (actionLabel === "BANIR") {
      await updateDoc(serverRef, { bannedUsers: arrayUnion(targetUser.trim()) });
    }
    if (actionLabel === "MUTAR") {
      await updateDoc(serverRef, { mutedUsers: arrayUnion(targetUser.trim()) });
    }
    await addDoc(colModLogs(server.id), {
      action: actionLabel,
      target: targetUser.trim(),
      reason: reason.trim() || "Sem motivo informado",
      moderator: currentUser?.email || "Staff",
      createdAt: serverTimestamp(),
    });
    setTargetUser("");
    setReason("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-3xl w-full p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#5865f2]" /> Configurações do Servidor — {server.name}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-zinc-400 hover:text-white" />
          </button>
        </div>

        {/* CONVITE POR LINK */}
        <div className="p-3.5 rounded-xl bg-[#1e1f22] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#5865f2]" /> Convidar para o Servidor por Link
            </p>
            <p className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">{inviteLink}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="px-3 py-1.5 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedInvite ? "Copiado" : "Copiar Link"}
          </button>
        </div>

        {/* APARÊNCIA DO SERVIDOR: NOME, ESTILO DE LETRA, BIO, CAPA, FUNDO */}
        <form onSubmit={handleSaveServerInfo} className="p-3.5 rounded-xl bg-[#1e1f22] border border-white/10 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Identidade, Capa, Fundo & Estilo de Letra
          </p>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-zinc-400">Nome do servidor</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] text-zinc-400">Estilo de letra do nome</label>
              <select
                value={fontStyle}
                onChange={(e) => setFontStyle(e.target.value)}
                className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
              >
                {FONT_STYLES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-zinc-400">Bio / Descrição do servidor</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Sobre o que é este servidor..."
              className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Capa / Banner (URL ou Upload)</label>
              <div className="flex gap-1.5">
                <input
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="URL da capa..."
                  className="flex-1 min-w-0 bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                />
                <label className="px-2.5 py-1.5 rounded-lg bg-[#35373c] cursor-pointer text-xs flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setBannerUrl(await fileToDataUrl(f));
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Fundo do Servidor (URL ou Upload)</label>
              <div className="flex gap-1.5">
                <input
                  value={bgUrl}
                  onChange={(e) => setBgUrl(e.target.value)}
                  placeholder="URL do fundo..."
                  className="flex-1 min-w-0 bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                />
                <label className="px-2.5 py-1.5 rounded-lg bg-[#35373c] cursor-pointer text-xs flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setBgUrl(await fileToDataUrl(f));
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <button className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-bold">
            Salvar Configurações do Servidor
          </button>
        </form>

        {/* CARGOS */}
        <form onSubmit={handleAddRole} className="p-3.5 rounded-xl bg-[#1e1f22] border border-white/10 space-y-2">
          <p className="text-xs font-bold">Sistema de Cargos</p>
          <div className="flex gap-2">
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Nome do cargo (ex: Admin, Mod, VIP)"
              className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
            <input
              type="color"
              value={roleColor}
              onChange={(e) => setRoleColor(e.target.value)}
              className="w-10 h-8 rounded bg-transparent cursor-pointer"
            />
            <button className="px-3 py-1.5 rounded-lg bg-[#23a559] text-white text-xs font-bold">
              Criar Cargo
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(server.roles || []).map((r) => (
              <span
                key={r.id}
                style={{ borderColor: r.color, color: r.color }}
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border bg-[#2b2d31]"
              >
                {r.name}
              </span>
            ))}
          </div>
        </form>

        {/* BAN / MUTE / KICK */}
        <div className="p-3.5 rounded-xl bg-[#1e1f22] border border-white/10 space-y-2">
          <p className="text-xs font-bold">Moderação — Ban, Mute e Kick</p>
          <div className="grid sm:grid-cols-2 gap-2">
            <input
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
              placeholder="Nome ou ID do usuário"
              className="bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo..."
              className="bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleModAction("MUTE")}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1"
            >
              <VolumeX className="w-3.5 h-3.5" /> Mute
            </button>
            <button
              type="button"
              onClick={() => handleModAction("KICK")}
              className="px-3 py-1.5 rounded-lg bg-orange-500/20 border border-orange-500/40 text-orange-300 text-xs font-bold flex items-center gap-1"
            >
              <UserMinus className="w-3.5 h-3.5" /> Kick
            </button>
            <button
              type="button"
              onClick={() => handleModAction("BANIR")}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-1"
            >
              <Ban className="w-3.5 h-3.5" /> Ban
            </button>
          </div>

          <div className="pt-2 border-t border-white/10 space-y-1 max-h-32 overflow-y-auto">
            <p className="text-[11px] font-bold text-zinc-400 flex items-center gap-1">
              <ScrollText className="w-3.5 h-3.5" /> Logs do Servidor
            </p>
            {logs.map((l) => (
              <p key={l.id} className="text-[11px] text-zinc-300">
                <strong className="text-[#9ea8ff]">[{l.action}]</strong> {l.target} — {l.reason}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}