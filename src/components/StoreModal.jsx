import React from "react";
import { Coins, X } from "lucide-react";

export default function StoreModal({ open, onClose, storeItems, onBuyItem }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" /> Loja Paradox (Moeda: StarS)
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-between">
          <div>
            <p className="font-bold text-sm text-pink-200">Animação de Perfil Sakura</p>
            <p className="text-xs text-zinc-400">Chuva animada de pétalas Sakura na tela</p>
          </div>
          <button
            onClick={() =>
              onBuyItem({ id: "sakura-anim", name: "Animação Sakura", price: 100, kind: "sakura" })
            }
            className="px-3 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold"
          >
            100 StarS
          </button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {storeItems.map((it) => (
            <div
              key={it.id}
              className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between"
            >
              <div>
                <p className="font-semibold text-sm">{it.name}</p>
                <p className="text-xs text-amber-400">{it.price} StarS</p>
              </div>
              <button
                onClick={() => onBuyItem(it)}
                className="px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold"
              >
                Comprar
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}