import React from "react";
import {
  Hash,
  Volume2,
  Video,
  Shield,
  Mic,
  MicOff,
  Camera,
  CameraOff,
  QrCode,
  Users,
  Store,
  Settings,
  ShieldCheck,
  LogOut,
  ChevronDown,
} from "lucide-react";

const STATUS_DOT = {
  Online: "bg-[#23a559]",
  Ausente: "bg-[#f0b232]",
  "Não perturbe": "bg-[#f23f43]",
  Invisível: "bg-[#80848e]",
};

export default function DiscordChannelSidebar({
  activeServer,
  channels,
  activeChannelId,
  onSelectChannel,
  newChannelName,
  setNewChannelName,
  newChannelType,
  setNewChannelType,
  onCreateChannel,
  onOpenModeration,
  inCall,
  onToggleCall,
  micOn,
  onToggleMic,
  camOn,
  onToggleCam,
  onOpenMobileQr,
  user,
  profile,
  onOpenFriendsDm,
  onOpenStore,
  onOpenSettingsOrAuth,
  onOpenAdminGate,
  onLogout,
}) {
  const dotClass = STATUS_DOT[profile.status] || "bg-[#23a559]";

  return (
    <aside className="w-full md:w-64 shrink-0 bg-[#2b2d31] border-b md:border-b-0 border-black/30 flex flex-col justify-between min-h-0 select-none">
      {/* CABEÇALHO DO SERVIDOR */}
      <div className="h-12 shrink-0 px-4 border-b border-black/25 flex items-center justify-between shadow-sm">
        <span className="font-bold text-sm text-white truncate">
          {activeServer ? activeServer.name : "Paradox Hub"}
        </span>
        <div className="flex items-center gap-1">
          {activeServer && (
            <button
              type="button"
              onClick={onOpenModeration}
              className="p-1.5 rounded hover:bg-[#35373c] text-zinc-300 hover:text-white"
              title="Moderação e cargos"
            >
              <Shield className="w-4 h-4" />
            </button>
          )}
          <ChevronDown className="w-4 h-4 text-zinc-400" />
        </div>
      </div>

      {/* LISTA DE CANAIS */}
      <div className="p-2.5 space-y-3 overflow-y-auto flex-1">
        <div className="space-y-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#949ba4] px-2 pb-1">
            Canais de Texto e Voz
          </p>
          {channels.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChannel(ch)}
                className={`w-full px-2.5 py-1.5 rounded-md text-[13px] flex items-center gap-2 transition ${
                  active
                    ? "bg-[#404249] text-white font-semibold"
                    : "text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1] font-medium"
                }`}
              >
                {ch.type === "voice" ? (
                  <Volume2 className="w-4 h-4 shrink-0 text-[#949ba4]" />
                ) : ch.type === "video" ? (
                  <Video className="w-4 h-4 shrink-0 text-[#949ba4]" />
                ) : (
                  <Hash className="w-4 h-4 shrink-0 text-[#949ba4]" />
                )}
                <span className="truncate">{ch.name}</span>
              </button>
            );
          })}
        </div>

        {activeServer && (
          <form onSubmit={onCreateChannel} className="pt-2 border-t border-white/5 space-y-1.5 px-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#949ba4]">
              Criar Canal
            </p>
            <div className="flex gap-1">
              <input
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder="novo-canal"
                className="flex-1 min-w-0 bg-[#1e1f22] text-zinc-100 placeholder:text-zinc-500 rounded px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-[#5865f2]"
              />
              <select
                value={newChannelType}
                onChange={(e) => setNewChannelType(e.target.value)}
                className="bg-[#1e1f22] text-zinc-200 rounded px-1.5 py-1 text-[11px] outline-none"
              >
                <option value="text">#</option>
                <option value="voice">Voz</option>
                <option value="video">Vídeo</option>
              </select>
              <button
                type="submit"
                className="px-2 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-bold"
              >
                +
              </button>
            </div>
          </form>
        )}
      </div>

      {/* PAINEL DE CHAMADA ESTILO DISCORD + QR CODE CELULAR */}
      <div className="p-2.5 bg-[#232428] border-t border-black/30 space-y-2 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className={`font-bold ${inCall ? "text-[#23a559]" : "text-[#949ba4]"}`}>
            {inCall ? "Voz Conectada" : "Canal de Voz"}
          </span>
          <button
            type="button"
            onClick={onToggleCall}
            className={`px-2 py-0.5 rounded text-[11px] font-bold text-white ${
              inCall ? "bg-[#da373c] hover:bg-[#a1282c]" : "bg-[#23a559] hover:bg-[#1e8e4d]"
            }`}
          >
            {inCall ? "Desconectar" : "Conectar"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleMic}
            className="py-1.5 rounded bg-[#2b2d31] hover:bg-[#35373c] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            {micOn ? (
              <Mic className="w-3.5 h-3.5 text-[#23a559]" />
            ) : (
              <MicOff className="w-3.5 h-3.5 text-[#f23f43]" />
            )}
            <span>Mic</span>
          </button>

          <button
            type="button"
            onClick={onToggleCam}
            className="py-1.5 rounded bg-[#2b2d31] hover:bg-[#35373c] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5"
          >
            {camOn ? (
              <Camera className="w-3.5 h-3.5 text-[#5865f2]" />
            ) : (
              <CameraOff className="w-3.5 h-3.5 text-[#f23f43]" />
            )}
            <span>Câmera</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenMobileQr}
          className="w-full py-1.5 px-2 rounded bg-[#5865f2]/20 hover:bg-[#5865f2]/30 border border-[#5865f2]/40 text-[#c9cdff] text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
        >
          <QrCode className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Mic / Câmera via QR Code</span>
        </button>
      </div>

      {/* BARRA INFERIOR DO PERFIL ESTILO DISCORD */}
      <div className="p-2 bg-[#1e1f22] border-t border-black/30 flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative shrink-0">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt=""
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#5865f2] text-white font-bold text-xs flex items-center justify-center">
                {(profile.username || "V")[0].toUpperCase()}
              </div>
            )}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1e1f22] ${dotClass}`}
            />
          </div>

          <div className="min-w-0 leading-tight">
            <p className="text-xs font-bold text-white truncate">{profile.username}</p>
            <p className="text-[10px] text-amber-300 truncate">{profile.stars ?? 100} StarS</p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenFriendsDm}
            className="p-1.5 rounded hover:bg-[#313338] text-zinc-300 hover:text-white"
            title="Amigos & DMs"
          >
            <Users className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenStore}
            className="p-1.5 rounded hover:bg-[#313338] text-amber-300 hover:text-amber-200"
            title="Loja StarS"
          >
            <Store className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenSettingsOrAuth}
            className="p-1.5 rounded hover:bg-[#313338] text-zinc-300 hover:text-white"
            title={user ? "Perfil & Configurações" : "Entrar / Criar Conta"}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenAdminGate}
            className="p-1.5 rounded hover:bg-[#313338] text-[#9ea8ff] hover:text-white"
            title="Painel Admin"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
          </button>
          {user && (
            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded hover:bg-[#da373c]/20 text-[#f23f43]"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}