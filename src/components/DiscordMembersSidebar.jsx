import React from "react";

const STATUS_DOT = {
  Online: "bg-[#23a559]",
  Ausente: "bg-[#f0b232]",
  "Não perturbe": "bg-[#f23f43]",
  Invisível: "bg-[#80848e]",
};

export default function DiscordMembersSidebar({ members }) {
  return (
    <aside className="hidden lg:flex w-60 shrink-0 flex-col bg-[#2b2d31] border-l border-black/25 p-3 space-y-2.5 overflow-y-auto select-none">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#949ba4] px-1">
        Membros — {members.length}
      </p>

      <div className="space-y-1">
        {members.map((m) => {
          const dot = STATUS_DOT[m.status] || "bg-[#23a559]";
          return (
            <div
              key={m.uid}
              className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[#35373c] transition"
            >
              <div className="relative shrink-0">
                {m.avatar ? (
                  <img
                    src={m.avatar}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#4e5058] text-white text-xs font-bold flex items-center justify-center">
                    {(m.username || "M")[0].toUpperCase()}
                  </div>
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#2b2d31] ${dot}`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-[#dbdee1] truncate">
                    {m.username || "Membro"}
                  </p>
                  {m.isGlobalAdmin && (
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#5865f2] text-white">
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#949ba4] truncate">
                  {m.bio || m.status || "Online"}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}