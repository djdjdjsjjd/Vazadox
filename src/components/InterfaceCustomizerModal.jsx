import React from "react";
import { Layout, Flower2, X, Sun, Moon } from "lucide-react";

const ACCENTS = [
  { name: "Blurple", hex: "#5865f2" },
  { name: "Sakura Pink", hex: "#ec4899" },
  { name: "Esmeralda", hex: "#10b981" },
  { name: "Âmbar", hex: "#f59e0b" },
  { name: "Roxo", hex: "#8b5cf6" },
];

export default function InterfaceCustomizerModal({
  open,
  onClose,
  uiConfig,
  setUiConfig,
  darkMode,
  setDarkMode,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-lg w-full p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#5865f2]" /> Personalizar Interface
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5 text-zinc-400 hover:text-white" />
          </button>
        </div>

        {/* POSIÇÃO DA BARRA DE NAVEGAÇÃO / AÇÕES */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Posição da Barra Principal (Embaixo / Em cima / Lateral)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "bottom", label: "Embaixo" },
              { id: "top", label: "Em cima" },
              { id: "left", label: "Lateral" },
            ].map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => setUiConfig((c) => ({ ...c, navPosition: pos.id }))}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  uiConfig.navPosition === pos.id
                    ? "bg-[#5865f2] border-[#5865f2] text-white"
                    : "bg-[#1e1f22] border-white/10 text-zinc-300"
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>

        {/* MODO LADO A LADO / PAINEL DE MEMBROS */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Organização das Colunas (Lado a Lado)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setUiConfig((c) => ({ ...c, sideBySidePanels: true }))}
              className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                uiConfig.sideBySidePanels
                  ? "bg-[#5865f2] border-[#5865f2] text-white"
                  : "bg-[#1e1f22] border-white/10 text-zinc-300"
              }`}
            >
              Canais + Chat + Membros lado a lado
            </button>
            <button
              type="button"
              onClick={() => setUiConfig((c) => ({ ...c, sideBySidePanels: false }))}
              className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                !uiConfig.sideBySidePanels
                  ? "bg-[#5865f2] border-[#5865f2] text-white"
                  : "bg-[#1e1f22] border-white/10 text-zinc-300"
              }`}
            >
              Foco no Chat (oculta coluna direita)
            </button>
          </div>
        </div>

        {/* TEMA E COR DE DESTAQUE */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Tema & Cor de Destaque
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="px-3 py-1.5 rounded-xl bg-[#1e1f22] border border-white/10 text-xs font-bold flex items-center gap-1.5"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-indigo-300" />}
              {darkMode ? "Mudar para Claro" : "Mudar para Escuro"}
            </button>

            {ACCENTS.map((acc) => (
              <button
                key={acc.hex}
                type="button"
                onClick={() => setUiConfig((c) => ({ ...c, accentColor: acc.hex }))}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                  uiConfig.accentColor === acc.hex ? "border-white bg-white/10" : "border-white/10 bg-[#1e1f22]"
                }`}
              >
                <span
                  style={{ backgroundColor: acc.hex }}
                  className="w-3 h-3 rounded-full inline-block"
                />
                {acc.name}
              </button>
            ))}
          </div>
        </div>

        {/* SAKURA */}
        <label className="flex items-center justify-between p-3 rounded-xl bg-pink-500/10 border border-pink-500/30 cursor-pointer">
          <span className="text-xs font-bold text-pink-200 flex items-center gap-2">
            <Flower2 className="w-4 h-4" /> Chuva de Pétalas Sakura
          </span>
          <input
            type="checkbox"
            checked={Boolean(uiConfig.sakuraEnabled)}
            onChange={(e) => setUiConfig((c) => ({ ...c, sakuraEnabled: e.target.checked }))}
          />
        </label>
      </div>
    </div>
  );
}