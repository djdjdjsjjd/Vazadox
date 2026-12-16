import React, { useState, useEffect } from "react";
import {
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from "firebase/firestore";
import { Shield, Ban, UserMinus, ScrollText, X } from "lucide-react";
import { db, APP_ID, colModLogs } from "../config/firebase";

export default function ServerModerationModal({ open, onClose, server, currentUser }) {
  const [roleName, setRoleName] = useState("");
  const [roleColor, setRoleColor] = useState("#8b5cf6");
  const [targetMember, setTargetMember] = useState("");
  const [banReason, setBanReason] = useState("");
  const [blockedWordsText, setBlockedWordsText] = useState("");
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    setBlockedWordsText(Array.isArray(server?.blockedWords) ? server.blockedWords.join(", ") : "");
    if (!open || !server?.id) return;

    const unsub = onSnapshot(colModLogs(server.id), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setLogs(list);
    });

    return () => unsub();
  }, [open, server]);

  if (!open || !server?.id) return null;

  const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", server.id);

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

  const handlePunishMember = async (actionType) => {
    if (!targetMember.trim()) return;
    if (actionType === "ban") {
      await updateDoc(serverRef, { bannedUsers: arrayUnion(targetMember.trim()) });
    }
    await addDoc(colModLogs(server.id), {
      action: actionType === "ban" ? "BANIR" : "EXPULSAR",
      target: targetMember.trim(),
      reason: banReason.trim() || "Sem motivo informado",
      moderator: currentUser?.email || "Moderador",
      createdAt: serverTimestamp(),
    });
    setTargetMember("");
    setBanReason("");
  };

  const handleSaveBlockedWords = async (e) => {
    e.preventDefault();
    const words = blockedWordsText
      .split(",")
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    await updateDoc(serverRef, { blockedWords: words });
    alert("Palavras bloqueadas atualizadas!");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-violet-400" /> Moderação & Cargos — {server.name}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleAddRole}
          className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800"
        >
          <p className="text-xs font-bold">Criar Cargo do Servidor</p>
          <div className="flex gap-2">
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Ex: Moderador, VIP, Staff"
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />
            <input
              type="color"
              value={roleColor}
              onChange={(e) => setRoleColor(e.target.value)}
              className="w-10 h-8 rounded bg-transparent cursor-pointer"
            />
            <button className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold">Criar</button>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(server.roles || []).map((r) => (
              <span
                key={r.id}
                style={{ borderColor: r.color, color: r.color }}
                className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-zinc-900"
              >
                {r.name}
              </span>
            ))}
          </div>
        </form>

        <div className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
          <p className="text-xs font-bold">Ações Disciplinares</p>
          <div className="grid sm:grid-cols-2 gap-2">
            <input
              value={targetMember}
              onChange={(e) => setTargetMember(e.target.value)}
              placeholder="Nome ou ID do usuário"
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />
            <input
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Motivo da punição"
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handlePunishMember("kick")}
              className="px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1"
            >
              <UserMinus className="w-3.5 h-3.5" /> Expulsar
            </button>
            <button
              type="button"
              onClick={() => handlePunishMember("ban")}
              className="px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-1"
            >
              <Ban className="w-3.5 h-3.5" /> Banir
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveBlockedWords}
          className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800"
        >
          <p className="text-xs font-bold">
            Automoderação — Palavras Bloqueadas (separadas por vírgula)
          </p>
          <input
            value={blockedWordsText}
            onChange={(e) => setBlockedWordsText(e.target.value)}
            placeholder="spam, golpe, palavra1"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
          />
          <button className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold">
            Salvar Filtro
          </button>
        </form>

        <div className="space-y-1.5 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800 max-h-40 overflow-y-auto">
          <p className="text-xs font-bold flex items-center gap-1.5 text-zinc-400">
            <ScrollText className="w-3.5 h-3.5" /> Logs de Moderação
          </p>
          {logs.map((l) => (
            <p key={l.id} className="text-[11px] text-zinc-300">
              <strong className="text-violet-300">[{l.action}]</strong> {l.target} — {l.reason} (por{" "}
              {l.moderator})
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}