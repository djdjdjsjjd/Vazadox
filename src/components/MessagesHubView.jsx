import React, { useState, useMemo } from "react";
import { Search, Mail, UserPlus, Plus, MessageSquare } from "lucide-react";

const STATUS_COLORS = {
  Online: "border-[#23a559]",
  Ausente: "border-[#f0b232]",
  "Não perturbe": "border-[#f23f43]",
  Invisível: "border-[#80848e]",
};

export default function MessagesHubView({
  users = [],
  currentUser,
  onOpenFriendsDm,
  onOpenQuickAdd,
  onSelectUserDm,
}) {
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // all | online | requests

  const otherUsers = useMemo(() => {
    return users
      .filter((u) => u.uid !== currentUser?.uid)
      .filter((u) => {
        const name = (u.username || "").toLowerCase();
        const matchesQuery = !query.trim() || name.includes(query.trim().toLowerCase());
        if (!matchesQuery) return false;
        if (filterMode === "online") return (u.status || "Online") === "Online";
        return true;
      });
  }, [users, currentUser, query, filterMode]);

  return (
    <div className="flex-1 flex flex-col bg-[#121216] text-zinc-100 overflow-y-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold tracking-tight text-white">Mensagens</h1>
        <button
          type="button"
          onClick={onOpenFriendsDm}
          className="px-3 py-1.5 rounded-full bg-[#26272d] hover:bg-[#32343c] text-xs font-bold text-zinc-200 flex items-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#5865f2]" /> Abrir DMs
        </button>
      </div>

      {/* BARRA DE BUSCA + ATALHOS */}
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 bg-[#232429] rounded-full px-3.5 py-2 border border-white/5">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar conversas e membros..."
            className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setFilterMode((m) => (m === "online" ? "all" : "online"))}
          title="Filtrar online"
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
            filterMode === "online" ? "bg-[#5865f2] text-white" : "bg-[#232429] text-zinc-300"
          }`}
        >
          <Mail className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenQuickAdd}
          title="Adicionar amigo"
          className="px-3 h-9 rounded-full bg-[#232429] hover:bg-[#2d2f36] text-xs font-semibold text-zinc-200 flex items-center gap-1.5 shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Adicionar a...</span>
        </button>

        <button
          type="button"
          onClick={onOpenFriendsDm}
          title="Nova conversa"
          className="w-9 h-9 rounded-full bg-[#232429] hover:bg-[#2d2f36] text-zinc-200 flex items-center justify-center shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* CARDS DE ATIVIDADE / DESTAQUE */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {otherUsers.slice(0, 3).map((u) => (
          <button
            key={u.uid}
            type="button"
            onClick={() => onSelectUserDm?.(u)}
            className="text-left rounded-2xl bg-[#1c1d22] hover:bg-[#24262d] border border-white/5 p-3 transition space-y-2"
          >
            <div className="flex items-center gap-2">
              {u.avatar ? (
                <img
                  src={u.avatar}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover border-2 border-[#5865f2]"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#2d2f38] text-white font-bold text-xs flex items-center justify-center border-2 border-[#5865f2]">
                  {(u.username || "M")[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{u.username || "Membro"}</p>
                <p className="text-[11px] text-zinc-400 truncate">
                  {u.bio || u.status || "Online"}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* LISTA DE CONVERSAS */}
      <div className="space-y-1">
        {otherUsers.length === 0 ? (
          <div className="py-12 text-center space-y-1">
            <p className="text-sm font-bold text-zinc-300">Nenhuma conversa encontrada</p>
            <p className="text-xs text-zinc-500">
              Crie um servidor na barra lateral ou adicione amigos para conversar.
            </p>
          </div>
        ) : (
          otherUsers.map((u) => {
            const ringClass = STATUS_COLORS[u.status] || "border-[#23a559]";
            return (
              <button
                key={u.uid}
                type="button"
                onClick={() => onSelectUserDm?.(u)}
                className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#1c1d22] transition text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt=""
                      className={`w-11 h-11 rounded-full object-cover border-2 ${ringClass} shrink-0`}
                    />
                  ) : (
                    <div
                      className={`w-11 h-11 rounded-full bg-[#25262c] text-white font-bold text-sm flex items-center justify-center border-2 ${ringClass} shrink-0`}
                    >
                      {(u.username || "M")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white truncate">
                        {u.username || "Membro"}
                      </span>
                      {u.isGlobalAdmin && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#5865f2]/30 text-[#c9cdff] font-bold">
                          STAFF
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      {u.bio || `Status: ${u.status || "Online"}`}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-zinc-500 shrink-0">
                  {u.status || "Online"}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}