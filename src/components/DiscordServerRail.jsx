import React from "react";
import { MessageSquare, Plus, Compass } from "lucide-react";

export default function DiscordServerRail({
  servers,
  activeServerId,
  onSelectServer,
  onOpenFriendsDm,
  onOpenExplore,
  newServerName,
  setNewServerName,
  onCreateServer,
}) {
  return (
    <aside className="w-full md:w-[72px] shrink-0 bg-[#1e1f22] border-b md:border-b-0 border-black/40 p-2 flex md:flex-col items-center gap-2 overflow-x-auto md:overflow-y-auto select-none">
      <button
        type="button"
        onClick={onOpenFriendsDm}
        title="Mensagens Diretas e Amigos"
        className="group relative w-12 h-12 rounded-[24px] hover:rounded-[16px] transition-all duration-150 bg-[#313338] hover:bg-[#5865f2] text-zinc-100 flex items-center justify-center shrink-0"
      >
        <MessageSquare className="w-5 h-5" />
      </button>

      <div className="w-8 h-[2px] rounded-full bg-[#35363c] hidden md:block shrink-0" />

      {servers.map((srv) => {
        const selected = srv.id === activeServerId;
        return (
          <div key={srv.id} className="relative flex items-center justify-center shrink-0">
            <span
              className={`hidden md:block absolute -left-2 w-1 rounded-r-full bg-white transition-all duration-150 ${
                selected ? "h-9" : "h-0 group-hover:h-5"
              }`}
            />
            <button
              type="button"
              onClick={() => onSelectServer(srv.id)}
              title={srv.name}
              className={`w-12 h-12 font-extrabold text-xs flex items-center justify-center transition-all duration-150 ${
                selected
                  ? "rounded-[16px] bg-[#5865f2] text-white"
                  : "rounded-[24px] hover:rounded-[16px] bg-[#313338] hover:bg-[#5865f2] text-zinc-200 hover:text-white"
              }`}
            >
              {(srv.name || "PX").slice(0, 2).toUpperCase()}
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onOpenExplore}
        title="Explorar Servidores & Itens"
        className="w-12 h-12 rounded-[24px] hover:rounded-[16px] transition-all duration-150 bg-[#313338] hover:bg-[#23a559] text-[#23a559] hover:text-white flex items-center justify-center shrink-0"
      >
        <Compass className="w-5 h-5" />
      </button>

      <form
        onSubmit={onCreateServer}
        className="flex md:flex-col items-center gap-1.5 shrink-0 md:mt-auto pt-1"
      >
        <input
          value={newServerName}
          onChange={(e) => setNewServerName(e.target.value)}
          placeholder="Servidor"
          className="w-20 md:w-14 bg-[#2b2d31] text-zinc-100 placeholder:text-zinc-500 border border-white/10 focus:border-[#5865f2] rounded-lg px-1.5 py-1 text-[10px] text-center outline-none"
        />
        <button
          type="submit"
          title="Criar servidor"
          className="w-10 h-10 rounded-[20px] hover:rounded-[14px] transition-all bg-[#2b2d31] hover:bg-[#23a559] text-[#23a559] hover:text-white flex items-center justify-center"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}