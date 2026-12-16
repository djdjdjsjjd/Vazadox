import React, { useState, useMemo } from "react";
import {
  Link2,
  FolderPlus,
  Hash,
  Volume2,
  MessageSquareText,
  Trash2,
  Copy,
  Check,
  X,
  Lock,
  Globe,
  Pin,
} from "lucide-react";

export default function ServerInvitesAndChannelsModal({
  open,
  onClose,
  server,
  invites = [],
  categories = [],
  channels = [],
  onCreateInvite,
  onRevokeInvite,
  onCreateCategory,
  onDeleteCategory,
  onCreateChannel,
  onUpdateChannel,
  onDeleteChannel,
}) {
  const [tab, setTab] = useState("invites"); // invites | categories | channels
  const [maxUses, setMaxUses] = useState("0");
  const [expiresHours, setExpiresHours] = useState("24");
  const [copiedCode, setCopiedCode] = useState("");

  const [catName, setCatName] = useState("");
  const [deleteCatStrategy, setDeleteCatStrategy] = useState("uncategorized"); // uncategorized | delete_channels

  const [chName, setChName] = useState("");
  const [chType, setChType] = useState("text"); // text | voice | forum
  const [chTopic, setChTopic] = useState("");
  const [chCategoryId, setChCategoryId] = useState("");
  const [chPrivate, setChPrivate] = useState(false);
  const [chUserLimit, setChUserLimit] = useState("0");

  const [selectedChannelId, setSelectedChannelId] = useState("");

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) || channels[0] || null,
    [channels, selectedChannelId]
  );

  if (!open || !server) return null;

  const copyInviteLink = async (code) => {
    const link = `${window.location.origin}/?invite=${code}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch (_) {}
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-4xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="font-bold text-base text-white">
              Estrutura do Servidor — {server.name}
            </h3>
            <p className="text-xs text-zinc-400">
              Convites, categorias, canais e configurações individuais
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "invites", label: "Convites", icon: Link2 },
            { id: "categories", label: "Categorias", icon: FolderPlus },
            { id: "channels", label: "Canais & Configs", icon: Hash },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                tab === id ? "bg-[#5865f2] text-white" : "bg-[#1e1f22] text-zinc-300"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {tab === "invites" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onCreateInvite?.({
                  maxUses: Number(maxUses) || 0,
                  expiresHours: Number(expiresHours) || 0,
                });
              }}
              className="p-3.5 rounded-xl bg-[#1e1f22] grid sm:grid-cols-3 gap-2.5 items-end"
            >
              <div>
                <label className="text-[11px] text-zinc-400">Limite de usos (0 = ilimitado)</label>
                <input
                  type="number"
                  min="0"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400">Validade em horas (0 = nunca expira)</label>
                <input
                  type="number"
                  min="0"
                  value={expiresHours}
                  onChange={(e) => setExpiresHours(e.target.value)}
                  className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="py-2 px-3 rounded-lg bg-[#23a559] hover:bg-[#1e8e4d] text-white text-xs font-bold"
              >
                Gerar Convite
              </button>
            </form>

            <div className="space-y-2">
              {invites.length === 0 ? (
                <p className="text-xs text-zinc-400">Nenhum convite ativo criado para este servidor.</p>
              ) : (
                invites.map((inv) => {
                  const expired = inv.expiresAt && Date.now() > inv.expiresAt;
                  const maxed = inv.maxUses > 0 && (inv.uses || 0) >= inv.maxUses;
                  const statusText = inv.revoked
                    ? "Revogado"
                    : expired
                    ? "Expirado"
                    : maxed
                    ? "Limite atingido"
                    : "Ativo";

                  return (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl bg-[#1e1f22] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-mono font-bold text-white">
                          Código: {inv.code}{" "}
                          <span className="ml-2 font-sans text-[11px] px-2 py-0.5 rounded bg-white/10">
                            {statusText}
                          </span>
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          Usos: {inv.uses || 0}
                          {inv.maxUses > 0 ? ` / ${inv.maxUses}` : " / ∞"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyInviteLink(inv.code)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold flex items-center gap-1"
                        >
                          {copiedCode === inv.code ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedCode === inv.code ? "Copiado" : "Copiar Link"}
                        </button>
                        {!inv.revoked && (
                          <button
                            type="button"
                            onClick={() => onRevokeInvite?.(inv.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-300 font-bold"
                          >
                            Revogar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === "categories" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!catName.trim()) return;
                onCreateCategory?.(catName.trim());
                setCatName("");
              }}
              className="p-3.5 rounded-xl bg-[#1e1f22] flex flex-col sm:flex-row gap-2"
            >
              <input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Nome da categoria (ex: Bate-Papo, Voz & Jogos)"
                className="flex-1 bg-[#2b2d31] rounded-lg px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#5865f2] text-white text-xs font-bold"
              >
                Criar Categoria
              </button>
            </form>

            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span>Ao excluir categoria:</span>
              <select
                value={deleteCatStrategy}
                onChange={(e) => setDeleteCatStrategy(e.target.value)}
                className="bg-[#1e1f22] rounded px-2 py-1 text-white"
              >
                <option value="uncategorized">Mover canais para Sem Categoria</option>
                <option value="delete_channels">Excluir canais da categoria</option>
              </select>
            </div>

            <div className="space-y-2">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 rounded-xl bg-[#1e1f22] flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-white uppercase">{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteCategory?.(cat.id, deleteCatStrategy)}
                    className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "channels" && (
          <div className="grid lg:grid-cols-2 gap-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chName.trim()) return;
                onCreateChannel?.({
                  name: chName.trim().toLowerCase().replace(/\s+/g, "-"),
                  type: chType,
                  topic: chTopic.trim(),
                  categoryId: chCategoryId || null,
                  isPrivate: chPrivate,
                  userLimit: chType === "voice" ? Number(chUserLimit) || 0 : 0,
                  slowModeSec: 0,
                  pinnedMessages: [],
                });
                setChName("");
                setChTopic("");
              }}
              className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2.5 text-xs"
            >
              <p className="font-bold text-white">Novo Canal (Texto, Voz ou Fórum)</p>
              <input
                value={chName}
                onChange={(e) => setChName(e.target.value)}
                placeholder="nome-do-canal"
                className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={chType}
                  onChange={(e) => setChType(e.target.value)}
                  className="bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-white"
                >
                  <option value="text">Canal de Texto</option>
                  <option value="voice">Canal de Voz</option>
                  <option value="forum">Canal de Fórum</option>
                </select>
                <select
                  value={chCategoryId}
                  onChange={(e) => setChCategoryId(e.target.value)}
                  className="bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-white"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={chTopic}
                onChange={(e) => setChTopic(e.target.value)}
                placeholder="Descrição / tópico do canal"
                className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
              />
              {chType === "voice" && (
                <input
                  type="number"
                  min="0"
                  value={chUserLimit}
                  onChange={(e) => setChUserLimit(e.target.value)}
                  placeholder="Limite de usuários (0 = sem limite)"
                  className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                />
              )}
              <label className="flex items-center gap-2 text-zinc-300">
                <input
                  type="checkbox"
                  checked={chPrivate}
                  onChange={(e) => setChPrivate(e.target.checked)}
                />
                Canal privado
              </label>
              <button
                type="submit"
                className="w-full py-2 rounded-lg bg-[#5865f2] text-white font-bold"
              >
                Criar Canal
              </button>
            </form>

            <div className="p-3.5 rounded-xl bg-[#1e1f22] space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-white">Configuração Individual do Canal</p>
                <select
                  value={selectedChannel?.id || ""}
                  onChange={(e) => setSelectedChannelId(e.target.value)}
                  className="bg-[#2b2d31] rounded px-2 py-1 text-white"
                >
                  {channels.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedChannel && (
                <ChannelInspector
                  key={selectedChannel.id}
                  channel={selectedChannel}
                  categories={categories}
                  onSave={(patch) => onUpdateChannel?.(selectedChannel.id, patch)}
                  onDelete={() => onDeleteChannel?.(selectedChannel.id)}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChannelInspector({ channel, categories, onSave, onDelete }) {
  const [name, setName] = useState(channel.name || "");
  const [topic, setTopic] = useState(channel.topic || "");
  const [categoryId, setCategoryId] = useState(channel.categoryId || "");
  const [slowModeSec, setSlowModeSec] = useState(String(channel.slowModeSec || 0));
  const [isPrivate, setIsPrivate] = useState(Boolean(channel.isPrivate));

  return (
    <div className="space-y-2">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
      />
      <input
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="Descrição do canal"
        className="w-full bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="bg-[#2b2d31] rounded-lg px-2 py-1.5 text-white"
        >
          <option value="">Sem categoria</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          value={slowModeSec}
          onChange={(e) => setSlowModeSec(e.target.value)}
          placeholder="Modo lento (seg)"
          className="bg-[#2b2d31] rounded-lg px-2.5 py-1.5 text-white"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <label className="flex items-center gap-1.5 text-zinc-300">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
          />
          {isPrivate ? <Lock className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
          Privado
        </label>
        <span className="text-[11px] text-zinc-400 flex items-center gap-1">
          <Pin className="w-3 h-3" /> Fixadas: {(channel.pinnedMessages || []).length}
        </span>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() =>
            onSave({
              name: name.trim().toLowerCase().replace(/\s+/g, "-") || channel.name,
              topic: topic.trim(),
              categoryId: categoryId || null,
              slowModeSec: Number(slowModeSec) || 0,
              isPrivate,
            })
          }
          className="px-3 py-1.5 rounded-lg bg-[#5865f2] text-white font-bold"
        >
          Salvar Canal
        </button>

        <button
          type="button"
          onClick={onDelete}
          className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 font-bold flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" /> Excluir Canal
        </button>
      </div>
    </div>
  );
}
