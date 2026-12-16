import React, { useState, useMemo } from "react";
import {
  Users,
  Search,
  Ban,
  VolumeX,
  UserMinus,
  Tag,
  X,
  MessageSquare,
} from "lucide-react";
import {
  doc,
  updateDoc,
  addDoc,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db, APP_ID, colModLogs } from "../config/firebase";
import { canManageTargetMember } from "../utils/permissions";

export default function ServerMembersModal({
  open,
  onClose,
  server,
  allUsers = [],
  currentUser,
  currentProfile,
  onOpenDmWithUser,
}) {
  const [queryText, setQueryText] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [nicknameInput, setNicknameInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");

  const members = useMemo(() => {
    const memberUids = new Set([
      ...(server?.memberUids || []),
      ...(server?.ownerId ? [server.ownerId] : []),
    ]);
    const baseList = memberUids.size
      ? allUsers.filter((u) => memberUids.has(u.uid))
      : allUsers;

    const q = queryText.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (u) =>
        (u.username || "").toLowerCase().includes(q) ||
        (u.displayName || "").toLowerCase().includes(q) ||
        (server?.nicknames?.[u.uid] || "").toLowerCase().includes(q)
    );
  }, [server, allUsers, queryText]);

  const selectedMember = useMemo(
    () => members.find((m) => m.uid === selectedMemberId) || members[0] || null,
    [members, selectedMemberId]
  );

  if (!open || !server?.id) return null;

  const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", server.id);
  const roles = Array.isArray(server.roles) ? server.roles : [];

  const actorMemberData = { roleIds: server.memberRoles?.[currentUser?.uid] || [] };
  const targetMemberData = selectedMember
    ? { roleIds: server.memberRoles?.[selectedMember.uid] || [] }
    : { roleIds: [] };

  const canManageSelected =
    selectedMember &&
    currentUser?.uid &&
    canManageTargetMember(
      server,
      currentUser.uid,
      actorMemberData,
      selectedMember.uid,
      targetMemberData
    );

  const logAction = async (action, targetName) => {
    await addDoc(colModLogs(server.id), {
      action,
      target: targetName,
      reason: reasonInput.trim() || "Sem motivo especificado",
      moderator: currentProfile?.username || currentUser?.email || "Staff",
      createdAt: serverTimestamp(),
    });
    setReasonInput("");
  };

  const handleToggleRole = async (roleId) => {
    if (!selectedMember || !canManageSelected) return;
    const currentRoles = server.memberRoles?.[selectedMember.uid] || [];
    const exists = currentRoles.includes(roleId);
    const nextRoles = exists
      ? currentRoles.filter((id) => id !== roleId)
      : [...currentRoles, roleId];

    await updateDoc(serverRef, {
      [`memberRoles.${selectedMember.uid}`]: nextRoles,
    });
    await logAction(
      exists ? "REMOVER_CARGO" : "ATRIBUIR_CARGO",
      selectedMember.username || selectedMember.uid
    );
  };

  const handleSaveNickname = async (e) => {
    e.preventDefault();
    if (!selectedMember || !canManageSelected) return;
    await updateDoc(serverRef, {
      [`nicknames.${selectedMember.uid}`]: nicknameInput.trim(),
    });
    await logAction("ALTERAR_APELIDO", selectedMember.username || selectedMember.uid);
    setNicknameInput("");
  };

  const handleMuteMember = async () => {
    if (!selectedMember || !canManageSelected) return;
    const muted = server.mutedUsers || [];
    const isMuted = muted.includes(selectedMember.uid);
    await updateDoc(serverRef, {
      mutedUsers: isMuted ? arrayRemove(selectedMember.uid) : arrayUnion(selectedMember.uid),
    });
    await logAction(
      isMuted ? "DESMUTAR" : "SILENCIAR",
      selectedMember.username || selectedMember.uid
    );
  };

  const handleKickMember = async () => {
    if (!selectedMember || !canManageSelected) return;
    await updateDoc(serverRef, {
      memberUids: arrayRemove(selectedMember.uid),
    });
    await logAction("EXPULSAR", selectedMember.username || selectedMember.uid);
  };

  const handleBanMember = async () => {
    if (!selectedMember || !canManageSelected) return;
    await updateDoc(serverRef, {
      bannedUsers: arrayUnion(selectedMember.uid),
      memberUids: arrayRemove(selectedMember.uid),
    });
    await logAction("BANIR", selectedMember.username || selectedMember.uid);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-4xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#5865f2]" /> Membros do Servidor — {server.name}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 bg-[#1e1f22] rounded-xl px-3 py-2 text-xs">
          <Search className="w-4 h-4 text-zinc-400" />
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Pesquisar membro por nome ou apelido..."
            className="w-full bg-transparent text-white outline-none"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs">
          {/* LISTA DE MEMBROS */}
          <div className="bg-[#1e1f22] rounded-xl p-3 space-y-1.5 max-h-96 overflow-y-auto">
            {members.map((m) => {
              const nick = server.nicknames?.[m.uid];
              const isSelected = selectedMember?.uid === m.uid;
              return (
                <button
                  key={m.uid}
                  type="button"
                  onClick={() => {
                    setSelectedMemberId(m.uid);
                    setNicknameInput(nick || "");
                  }}
                  className={`w-full p-2.5 rounded-lg flex items-center justify-between gap-2 text-left ${
                    isSelected ? "bg-[#35373c] ring-1 ring-[#5865f2]" : "bg-[#2b2d31] hover:bg-[#32343a]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">
                      {nick ? `${nick} (${m.username || "Membro"})` : m.username || "Membro"}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {server.ownerId === m.uid ? "Dono do servidor • " : ""}
                      {m.status || "Online"}
                    </p>
                  </div>
                  {(server.mutedUsers || []).includes(m.uid) && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      MUTADO
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* PAINEL DO MEMBRO SELECIONADO */}
          <div className="bg-[#1e1f22] rounded-xl p-3.5 space-y-3">
            {!selectedMember ? (
              <p className="text-zinc-400 py-10 text-center">Selecione um membro.</p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <p className="text-sm font-bold text-white">
                      {server.nicknames?.[selectedMember.uid] || selectedMember.username || "Membro"}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {selectedMember.bio || `Estado: ${selectedMember.status || "Online"}`}
                    </p>
                  </div>
                  {onOpenDmWithUser && selectedMember.uid !== currentUser?.uid && (
                    <button
                      type="button"
                      onClick={() => onOpenDmWithUser(selectedMember)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> DM
                    </button>
                  )}
                </div>

                {/* CARGOS DO MEMBRO */}
                <div className="space-y-1.5">
                  <p className="font-bold text-zinc-300 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-[#5865f2]" /> Cargos
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.map((r) => {
                      const hasRole = (server.memberRoles?.[selectedMember.uid] || []).includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          disabled={!canManageSelected}
                          onClick={() => handleToggleRole(r.id)}
                          style={{ borderColor: r.color || "#5865f2" }}
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-bold disabled:opacity-50 ${
                            hasRole ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-zinc-300"
                          }`}
                        >
                          {hasRole ? "✓ " : "+ "}
                          {r.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ALTERAR APELIDO */}
                <form onSubmit={handleSaveNickname} className="flex gap-2">
                  <input
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value)}
                    disabled={!canManageSelected}
                    placeholder="Apelido no servidor..."
                    className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!canManageSelected}
                    className="px-3 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold disabled:opacity-50"
                  >
                    Guardar Apelido
                  </button>
                </form>

                {/* MOTIVO E PUNIÇÕES */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <input
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    disabled={!canManageSelected}
                    placeholder="Motivo da ação administrativa..."
                    className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none disabled:opacity-50"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!canManageSelected}
                      onClick={handleMuteMember}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      {(server.mutedUsers || []).includes(selectedMember.uid) ? "Desmutar" : "Silenciar"}
                    </button>
                    <button
                      type="button"
                      disabled={!canManageSelected}
                      onClick={handleKickMember}
                      className="px-3 py-1.5 rounded-lg bg-orange-500/20 text-orange-300 font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <UserMinus className="w-3.5 h-3.5" /> Expulsar
                    </button>
                    <button
                      type="button"
                      disabled={!canManageSelected}
                      onClick={handleBanMember}
                      className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 font-bold flex items-center gap-1 disabled:opacity-40"
                    >
                      <Ban className="w-3.5 h-3.5" /> Banir
                    </button>
                  </div>

                  {!canManageSelected && (
                    <p className="text-[11px] text-zinc-400">
                      Sem permissão ou hierarquia suficiente para alterar este membro.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
