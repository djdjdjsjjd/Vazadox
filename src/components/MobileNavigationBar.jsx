import React from "react";
import { MessageSquare, Hash, Bell, User, Sliders } from "lucide-react";

export default function MobileNavigationBar({
  activeTab,
  onSelectTab,
  unreadCount = 0,
  onOpenNotifications,
  onOpenAccount,
  onOpenInterfaceCustomizer,
}) {
  return (
    <nav className="md:hidden shrink-0 bg-[#191a1f] border-t border-white/10 px-2 py-1.5 flex items-center justify-around text-[11px] select-none">
      <button
        type="button"
        onClick={() => onSelectTab("messages")}
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg ${
          activeTab === "messages" ? "text-white bg-white/10 font-bold" : "text-zinc-400"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>DMs</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("server")}
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg ${
          activeTab === "server" ? "text-white bg-white/10 font-bold" : "text-zinc-400"
        }`}
      >
        <Hash className="w-4 h-4" />
        <span>Servidor</span>
      </button>

      <button
        type="button"
        onClick={onOpenNotifications}
        className="relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-zinc-300 hover:text-white"
      >
        <Bell className="w-4 h-4" />
        <span>Avisos</span>
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-1 min-w-4 h-4 px-1 rounded-full bg-[#f23f43] text-white text-[9px] font-black flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={onOpenAccount}
        className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-zinc-300 hover:text-white"
      >
        <User className="w-4 h-4" />
        <span>Conta</span>
      </button>

      <button
        type="button"
        onClick={onOpenInterfaceCustomizer}
        className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-zinc-300 hover:text-white"
      >
        <Sliders className="w-4 h-4" />
        <span>Layout</span>
      </button>
    </nav>
  );
}
