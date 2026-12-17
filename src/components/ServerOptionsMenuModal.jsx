import React, { useState } from "react";
import {
  UserPlus,
  Settings,
  Hash,
  FolderPlus,
  CalendarPlus,
  Bell,
  CheckCheck,
  VolumeX,
  UserCog,
  LogOut,
  X,
} from "lucide-react";
import {
  doc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db, APP_ID } from "../config/firebase";
import { hasServerPermission } from "../utils/permissions";

export default function ServerOptionsMenuModal({
  open,
  onClose,
  server,
  currentUser,
  currentProfile,
  onOpenInvitesTab,
  onOpenServerConfig,
  onOpenRolesManager,
  onOpenMembersManager,
  onLeftServer,
}) {
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [serverNick, setServerNick] = useState(
    server?.nicknames?.[currentUser?.uid] || ""
  );
  const [notifLevel, setNotifLevel] = useState(
    server?.memberNotifPrefs?.[currentUser?.uid] || "all"
  );

  if (!open || !server?.id) return null;

  const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", server.id);
  const actorData = { roleIds: server.memberRoles?.[currentUser?.uid] || [] };

  const canInvite = hasServerPermission(server, currentUser?.uid, actorData, "CRIAR_CONVITES");
  const canManageServer = hasServerPermission(server, currentUser?.uid, actorData, "GERENCIAR_SERVIDOR");
  const canCreateChannel = hasServerPermission(server, currentUser?.uid, actorData, "CRIAR_CANAIS");
  const canCreateCategory = hasServerPermission(server, currentUser?.uid, actorData, "CRIAR_CATEGORIAS");
  const canCreateEvent = hasServerPermission(server, currentUser?.uid, actorData, "GERENCIAR_EVENTOS");

  const isMuted = (server.mutedServers || []).includes(currentUser?.uid);

  const handleToggleMuteServer = async () => {
    if (!currentUser?.uid) return;
    await updateDoc(serverRef, {
      mutedServers: isMuted ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid),
    });
  };

  const handleMarkServerRead = async () => {
    if (!currentUser?.uid) return;
    await updateDoc(serverRef, {
      [`lastReadAt.${currentUser.uid}`]: Date.now(),
    });
    alert("Servidor marcado como lido!");
  };

  const handleSaveNotifPref = async (level) => {
    setNotifLevel(level);
    if (!currentUser?.uid) return;
    await updateDoc(serverRef, {
      [`memberNotifPrefs.${currentUser.uid}`]: level,
    });
  };

  const handleSaveServerNick = async (e) => {
    e.preventDefault();
    if (!currentUser?.uid) return;
    await updateDoc(serverRef, {
      [`nicknames.${currentUser.uid}`]: serverNick.trim(),
    });
    alert("Perfil no servidor atualizado!");
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!canCreateEvent || !eventTitle.trim()) return;
    await addDoc(
      collection(db, "artifacts", APP_ID, "public", "data", "servers", server.id, "events"),
      {
        title: eventTitle.trim(),
        dateLabel: eventDate.trim() || "Em breve",
        createdBy: currentProfile?.username || currentUser?.email || "Membro",
        createdAt: serverTimestamp(),
      }
    );
    setEventTitle("");
    setEventDate("");
    alert("Evento criado no servidor!");
  };

  const handleLeaveServer = async () => {
    if (!currentUser?.uid) return;
    if (server.ownerId === currentUser.uid) {
      return alert("O dono do servidor precisa transferir a posse ou gerir o servidor antes de sair.");
    }
    await updateDoc(serverRef, {
      memberUids: arrayRemove(currentUser.uid),
    });
    onClose?.();
    onLeftServer?.();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="font-bold text-base text-white">{server.name}</h3>
            <p className="text-xs text-zinc-400">Menu de opções e preferências do servidor</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            disabled={!canInvite}
            onClick={() => {
              onClose();
              onOpenInvitesTab?.("invites");
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] disabled:opacity-40 flex items-center gap-2 font-semibold text-left"
          >
            <UserPlus className="w-4 h-4 text-[#23a559]" /> Convidar pessoas
          </button>

          <button
            type="button"
            disabled={!canManageServer}
            onClick={() => {
              onClose();
              onOpenServerConfig?.();
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] disabled:opacity-40 flex items-center gap-2 font-semibold text-left"
          >
            <Settings className="w-4 h-4 text-[#5865f2]" /> Configurações do servidor
          </button>

          <button
            type="button"
            disabled={!canCreateChannel}
            onClick={() => {
              onClose();
              onOpenInvitesTab?.("channels");
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] disabled:opacity-40 flex items-center gap-2 font-semibold text-left"
          >
            <Hash className="w-4 h-4 text-zinc-300" /> Criar canal
          </button>

          <button
            type="button"
            disabled={!canCreateCategory}
            onClick={() => {
              onClose();
              onOpenInvitesTab?.("categories");
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] disabled:opacity-40 flex items-center gap-2 font-semibold text-left"
          >
            <FolderPlus className="w-4 h-4 text-amber-300" /> Criar categoria
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRolesManager?.();
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] flex items-center gap-2 font-semibold text-left"
          >
            <UserCog className="w-4 h-4 text-indigo-300" /> Cargos e permissões
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMembersManager?.();
            }}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] flex items-center gap-2 font-semibold text-left"
          >
            <UserCog className="w-4 h-4 text-emerald-300" /> Ver e gerir membros
          </button>

          <button
            type="button"
            onClick={handleMarkServerRead}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] flex items-center gap-2 font-semibold text-left"
          >
            <CheckCheck className="w-4 h-4 text-emerald-400" /> Marcar como lido
          </button>

          <button
            type="button"
            onClick={handleToggleMuteServer}
            className="p-3 rounded-xl bg-[#1e1f22] hover:bg-[#35373c] flex items-center gap-2 font-semibold text-left"
          >
            <VolumeX className="w-4 h-4 text-amber-400" />
            {isMuted ? "Ativar som do servidor" : "Silenciar servidor"}
          </button>
        </div>

        {/* NOTIFICAÇÕES DO SERVIDOR */}
        <div className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2 text-xs">
          <p className="font-bold text-white flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#5865f2]" /> Configurar notificações deste servidor
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "Todas as mensagens" },
              { id: "mentions", label: "Apenas menções" },
              { id: "none", label: "Nada" },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSaveNotifPref(opt.id)}
                className={`px-3 py-1.5 rounded-lg font-bold ${
                  notifLevel === opt.id ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-zinc-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* PERFIL NO SERVIDOR */}
        <form onSubmit={handleSaveServerNick} className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2 text-xs">
          <p className="font-bold text-white">Personalizar perfil neste servidor</p>
          <div className="flex gap-2">
            <input
              value={serverNick}
              onChange={(e) => setServerNick(e.target.value)}
              placeholder="Seu apelido neste servidor..."
              className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold">
              Guardar
            </button>
          </div>
        </form>

        {/* CRIAR EVENTO */}
        <form onSubmit={handleCreateEvent} className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2 text-xs">
          <p className="font-bold text-white flex items-center gap-1.5">
            <CalendarPlus className="w-4 h-4 text-[#23a559]" /> Criar evento
          </p>
          <div className="grid sm:grid-cols-2 gap-2">
            <input
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              disabled={!canCreateEvent}
              placeholder="Nome do evento..."
              className="bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none disabled:opacity-40"
            />
            <input
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              disabled={!canCreateEvent}
              placeholder="Data / horário (ex: Sexta às 21h)"
              className="bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none disabled:opacity-40"
            />
          </div>
          <button
            type="submit"
            disabled={!canCreateEvent}
            className="px-3 py-1.5 rounded-lg bg-[#23a559] disabled:opacity-40 text-white font-bold"
          >
            Publicar evento
          </button>
        </form>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleLeaveServer}
            className="px-3.5 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Sair do servidor
          </button>
        </div>
      </div>
    </div>
  );
}
