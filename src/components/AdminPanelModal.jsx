import React from "react";
import { X } from "lucide-react";

export default function AdminPanelModal({
  open,
  onClose,
  itemName,
  setItemName,
  itemPrice,
  setItemPrice,
  itemKind,
  setItemKind,
  onCreateItem,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-violet-300">Painel Admin Global — Paradox</h3>
          <button onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={onCreateItem}
          className="space-y-2.5 bg-zinc-950 p-4 rounded-xl border border-zinc-800"
        >
          <p className="text-xs font-bold">Adicionar Item na Loja de StarS</p>
          <input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Nome do item (ex: Moldura Sakura)"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder="Preço em StarS"
              className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={itemKind}
              onChange={(e) => setItemKind(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
            >
              <option value="sakura">Animação Sakura</option>
              <option value="badge">Emblema / Tag</option>
              <option value="effect">Efeito de Perfil</option>
            </select>
          </div>
          <button className="w-full py-2 rounded-xl bg-emerald-600 font-bold text-xs">
            Publicar Item na Loja
          </button>
        </form>
      </div>
    </div>
  );
}