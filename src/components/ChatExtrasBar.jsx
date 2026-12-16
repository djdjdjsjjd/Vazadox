import React, { useState } from "react";
import { Smile, Sticker, Film, Upload, X } from "lucide-react";

const EMOJIS = ["😀", "😂", "😍", "🔥", "💜", "🌸", "⚡", "👑", "🎶", "🫡", "😭", "✨"];

const STICKERS = [
  {
    id: "sakura-cat",
    label: "Sakura Vibe",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXJqZ2J4d3F5Z3J4a3J4d3F5Z3J4a3J4d3F5Z3J4a3J4/3o7abKhOup0N392aRy/giphy.gif",
  },
  {
    id: "hype-star",
    label: "StarS Hype",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNWh6d3F5Z3J4a3J4d3F5Z3J4a3J4d3F5Z3J4a3J4/l0MYt5jPR6QX5pnqM/giphy.gif",
  },
  {
    id: "chill-wave",
    label: "Chill Wave",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExOGJ6d3F5Z3J4a3J4d3F5Z3J4a3J4d3F5Z3J4a3J4/26AHONQ79FdWTeAI0/giphy.gif",
  },
];

const PRESET_GIFS = [
  {
    name: "Neon Pulse",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3F5Z3J4a3J4d3F5Z3J4a3J4d3F5Z3J4a3J4d3F5/xT9IgG50Fb7Mi0prBC/giphy.gif",
  },
  {
    name: "Sakura Petals",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNXF5Z3J4a3J4d3F5Z3J4a3J4d3F5Z3J4a3J4d3F5/3o6Zt4HU9uwXMxA9OK/giphy.gif",
  },
];

export default function ChatExtrasBar({
  onPickEmoji,
  onPickMediaUrl,
  onUploadFile,
}) {
  const [openTab, setOpenTab] = useState(null); // "emoji" | "sticker" | "gif" | null
  const [gifSearch, setGifSearch] = useState("");
  const [customGifUrl, setCustomGifUrl] = useState("");

  const filteredGifs = PRESET_GIFS.filter((g) =>
    g.name.toLowerCase().includes(gifSearch.trim().toLowerCase())
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpenTab((t) => (t === "emoji" ? null : "emoji"))}
          className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 ${
            openTab === "emoji" ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-zinc-300 hover:text-white"
          }`}
        >
          <Smile className="w-3.5 h-3.5" /> Emoji
        </button>

        <button
          type="button"
          onClick={() => setOpenTab((t) => (t === "sticker" ? null : "sticker"))}
          className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 ${
            openTab === "sticker" ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-zinc-300 hover:text-white"
          }`}
        >
          <Sticker className="w-3.5 h-3.5" /> Figurinha
        </button>

        <button
          type="button"
          onClick={() => setOpenTab((t) => (t === "gif" ? null : "gif"))}
          className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 ${
            openTab === "gif" ? "bg-[#5865f2] text-white" : "bg-[#2b2d31] text-zinc-300 hover:text-white"
          }`}
        >
          <Film className="w-3.5 h-3.5" /> GIF
        </button>

        <label className="px-2.5 py-1 rounded-md text-xs font-bold bg-[#2b2d31] hover:bg-[#35373c] text-zinc-300 hover:text-white cursor-pointer flex items-center gap-1">
          <Upload className="w-3.5 h-3.5" /> Foto / Figurinha
          <input
            type="file"
            accept="image/*,image/gif"
            className="hidden"
            onChange={onUploadFile}
          />
        </label>
      </div>

      {openTab === "emoji" && (
        <div className="p-2.5 rounded-xl bg-[#232428] border border-white/10 flex flex-wrap gap-1.5 items-center">
          {EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => onPickEmoji(em)}
              className="w-8 h-8 rounded hover:bg-[#35373c] text-base flex items-center justify-center"
            >
              {em}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOpenTab(null)}
            className="ml-auto p-1 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {openTab === "sticker" && (
        <div className="p-2.5 rounded-xl bg-[#232428] border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-300">
            <span>Figurinhas Paradox</span>
            <button type="button" onClick={() => setOpenTab(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STICKERS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onPickMediaUrl(st.url);
                  setOpenTab(null);
                }}
                className="p-2 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-center space-y-1"
              >
                <img src={st.url} alt={st.label} className="w-12 h-12 mx-auto rounded object-cover" />
                <span className="block text-[10px] font-semibold truncate">{st.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {openTab === "gif" && (
        <div className="p-2.5 rounded-xl bg-[#232428] border border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <input
              value={gifSearch}
              onChange={(e) => setGifSearch(e.target.value)}
              placeholder="Buscar GIF..."
              className="flex-1 bg-[#1e1f22] rounded px-2.5 py-1 text-xs text-white outline-none"
            />
            <button type="button" onClick={() => setOpenTab(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {filteredGifs.map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() => {
                  onPickMediaUrl(g.url);
                  setOpenTab(null);
                }}
                className="p-1.5 rounded-lg bg-[#2b2d31] hover:bg-[#35373c] text-left space-y-1"
              >
                <img src={g.url} alt={g.name} className="w-full h-16 rounded object-cover" />
                <span className="block text-[10px] font-semibold truncate">{g.name}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1.5 pt-1">
            <input
              value={customGifUrl}
              onChange={(e) => setCustomGifUrl(e.target.value)}
              placeholder="Colar link direto de GIF ou imagem..."
              className="flex-1 bg-[#1e1f22] rounded px-2.5 py-1 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (customGifUrl.trim()) {
                  onPickMediaUrl(customGifUrl.trim());
                  setCustomGifUrl("");
                  setOpenTab(null);
                }
              }}
              className="px-2.5 py-1 rounded bg-[#5865f2] text-white text-xs font-bold"
            >
              Usar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}