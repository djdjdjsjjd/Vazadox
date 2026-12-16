import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  X,
  Save,
} from "lucide-react";
import { doc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { db, APP_ID, colModLogs } from "../config/firebase";
import { PERMISSION_GROUPS } from "../utils/permissions";

const GROUP_LABELS = {
  geral: "Permissões Gerais",
  membros: "Permissões de Membros",
  mensagens: "Permissões de Mensagens",
  canais: "Permissões de Canais",
  voz: "Permissões de Voz",
};

const PERMISSION_LABELS = {
  ADMINISTRAR_SERVIDOR: "Administrar servidor",
  GERENCIAR_CANAIS: "Gerenciar canais",
  GERENCIAR_CARGOS: "Gerenciar cargos",
  GERENCIAR_SERVIDOR: "Gerenciar servidor",
  GERENCIAR_EXPRESSOES: "Gerenciar expressões",
  VER_AUDITORIA: "Visualizar registros de auditoria",
  GERENCIAR_WEBHOOKS: "Gerenciar webhooks",
  CRIAR_CONVITES: "Criar convites",
  GERENCIAR_MEMBROS: "Gerenciar membros",
  EXPULSAR_MEMBROS: "Expulsar membros",
  BANIR_MEMBROS: "Banir membros",
  GERENCIAR_APELIDOS: "Gerenciar apelidos",
  GERENCIAR_EVENTOS: "Criar e gerenciar eventos",
  ENVIAR_MENSAGENS: "Enviar mensagens",
  ENVIAR_ARQUIVOS: "Enviar arquivos",
  INCORPORAR_LINKS: "Incorporar links",
  ADICIONAR_REACOES: "Adicionar reações",
  GERENCIAR_MENSAGENS: "Gerenciar mensagens",
  FIXAR_MENSAGENS: "Fixar mensagens",
  MENCIONAR_TODOS: "Mencionar todos os membros",
  USAR_COMANDOS_APP: "Utilizar comandos de aplicativos",
  CRIAR_TOPICOS: "Criar tópicos",
  VER_CANAIS: "Visualizar canais",
  CRIAR_CANAIS: "Criar canais",
  EDITAR_CANAIS: "Editar canais",
  EXCLUIR_CANAIS: "Excluir canais",
  GERENCIAR_PERMISSOES_CANAL: "Gerenciar permissões de canal",
  CRIAR_CATEGORIAS: "Criar categorias",
  CONECTAR_VOZ: "Conectar",
  FALAR_VOZ: "Falar",
  TRANSMITIR_VOZ: "Transmitir",
  COMPARTILHAR_TELA: "Compartilhar tela",
  USAR_ATIVIDADES_VOZ: "Utilizar atividades",
  SILENCIAR_MEMBROS: "Silenciar membros",
  ENSURDECER_MEMBROS: "Ensurdecer membros",
  MOVER_MEMBROS: "Mover membros",
  GERENCIAR_CANAIS_VOZ: "Gerenciar canais de voz",
};

export default function ServerRolesManagerModal({
  open,
  onClose,
  server,
  currentUser,
}) {
  const sortedRoles = useMemo(() => {
    const list = Array.isArray(server?.roles) ? [...server.roles] : [];
    return list.sort((a, b) => Number(b.position ?? 0) - Number(a.position ?? 0));
  }, [server]);

  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [name, setName] = useState("");
  const [color, setColor] = useState("#5865f2");
  const [icon, setIcon] = useState("🛡️");
  const [hoist, setHoist] = useState(true);
  const [mentionable, setMentionable] = useState(true);
  const [permissions, setPermissions] = useState([]);
  const [activeGroup, setActiveGroup] = useState("geral");

  useEffect(() => {
    if (!sortedRoles.length) {
      setSelectedRoleId("");
      return;
    }
    const target = sortedRoles.find((r) => r.id === selectedRoleId) || sortedRoles[0];
    setSelectedRoleId(target.id);
    setName(target.name || "");
    setColor(target.color || "#5865f2");
    setIcon(target.icon || "🛡️");
    setHoist(Boolean(target.hoist));
    setMentionable(Boolean(target.mentionable));
    setPermissions(Array.isArray(target.permissions) ? target.permissions : []);
  }, [sortedRoles, selectedRoleId]);

  if (!open || !server?.id) return null;

  const serverRef = doc(db, "artifacts", APP_ID, "public", "data", "servers", server.id);

  const persistRoles = async (nextRoles, auditAction, auditDetail) => {
    await updateDoc(serverRef, { roles: nextRoles });
    if (auditAction) {
      await addDoc(colModLogs(server.id), {
        action: auditAction,
        target: auditDetail || "Cargo",
        reason: "Atualização no sistema de cargos e permissões",
        moderator: currentUser?.email || currentUser?.uid || "Admin",
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleCreateRole = async () => {
    const maxPos = sortedRoles.reduce(
      (acc, r) => Math.max(acc, Number(r.position ?? 0)),
      0
    );
    const created = {
      id: `role-${Date.now().toString(36)}`,
      name: "Novo Cargo",
      color: "#5865f2",
      icon: "⭐",
      hoist: false,
      mentionable: true,
      position: maxPos + 1,
      permissions: ["VER_CANAIS", "ENVIAR_MENSAGENS", "CONECTAR_VOZ", "FALAR_VOZ"],
    };
    const next = [created, ...sortedRoles];
    await persistRoles(next, "CRIAR_CARGO", created.name);
    setSelectedRoleId(created.id);
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!selectedRoleId) return;
    const next = sortedRoles.map((r) =>
      r.id === selectedRoleId
        ? {
            ...r,
            name: name.trim() || r.name,
            color,
            icon,
            hoist,
            mentionable,
            permissions,
          }
        : r
    );
    await persistRoles(next, "EDITAR_CARGO", name.trim() || selectedRoleId);
    alert("Cargo e permissões guardados!");
  };

  const handleDeleteRole = async () => {
    if (!selectedRoleId) return;
    const target = sortedRoles.find((r) => r.id === selectedRoleId);
    const next = sortedRoles.filter((r) => r.id !== selectedRoleId);
    await persistRoles(next, "EXCLUIR_CARGO", target?.name || selectedRoleId);
    setSelectedRoleId(next[0]?.id || "");
  };

  const handleMoveHierarchy = async (roleId, direction) => {
    const idx = sortedRoles.findIndex((r) => r.id === roleId);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sortedRoles.length) return;

    const copy = [...sortedRoles];
    const temp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = temp;

    const reindexed = copy.map((r, i) => ({
      ...r,
      position: copy.length - i,
    }));
    await persistRoles(reindexed, "HIERARQUIA_CARGOS", `${temp.name} (${direction})`);
  };

  const togglePerm = (permKey) => {
    setPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#2b2d31] border border-white/10 rounded-2xl max-w-5xl w-full p-4 sm:p-5 space-y-4 text-zinc-100 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#5865f2]" /> Cargos e Permissões — {server.name}
            </h3>
            <p className="text-xs text-zinc-400">
              A ordem de cima para baixo define a hierarquia de cargos do servidor.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 text-xs">
          {/* COLUNA DE HIERARQUIA / CARGOS */}
          <div className="bg-[#1e1f22] rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase text-[11px] text-zinc-400">
                Cargos ({sortedRoles.length})
              </span>
              <button
                type="button"
                onClick={handleCreateRole}
                className="px-2.5 py-1 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Novo
              </button>
            </div>

            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {sortedRoles.map((r, index) => {
                const active = r.id === selectedRoleId;
                return (
                  <div
                    key={r.id}
                    className={`p-2 rounded-lg flex items-center justify-between gap-1.5 ${
                      active ? "bg-[#35373c] ring-1 ring-[#5865f2]" : "bg-[#2b2d31]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRoleId(r.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <span
                        style={{ backgroundColor: r.color || "#5865f2" }}
                        className="w-3 h-3 rounded-full shrink-0"
                      />
                      <span className="truncate font-bold text-white">
                        {r.icon ? `${r.icon} ` : ""}
                        {r.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveHierarchy(r.id, "up")}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                        title="Subir na hierarquia"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === sortedRoles.length - 1}
                        onClick={() => handleMoveHierarchy(r.id, "down")}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                        title="Descer na hierarquia"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* EDITOR DO CARGO SELECIONADO */}
          <form
            onSubmit={handleSaveRole}
            className="md:col-span-2 bg-[#1e1f22] rounded-xl p-3.5 space-y-3"
          >
            {!selectedRoleId ? (
              <p className="text-zinc-400 py-10 text-center">
                Crie ou selecione um cargo para configurar.
              </p>
            ) : (
              <>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-zinc-400">Nome do cargo</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full mt-1 bg-[#2b2d31] rounded-lg px-3 py-1.5 text-white outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-[11px] text-zinc-400">Cor</label>
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="w-full mt-1 h-8 rounded bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="w-16">
                      <label className="text-[11px] text-zinc-400">Ícone</label>
                      <input
                        value={icon}
                        onChange={(e) => setIcon(e.target.value)}
                        className="w-full mt-1 bg-[#2b2d31] rounded-lg px-2 py-1.5 text-center text-white outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hoist}
                      onChange={(e) => setHoist(e.target.checked)}
                    />
                    Exibir membros deste cargo separadamente
                  </label>
                  <label className="flex items-center gap-2 text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mentionable}
                      onChange={(e) => setMentionable(e.target.checked)}
                    />
                    Permitir menção ao cargo
                  </label>
                </div>

                {/* ABAS DE CATEGORIAS DE PERMISSÕES */}
                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(GROUP_LABELS).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveGroup(key)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          activeGroup === key
                            ? "bg-[#5865f2] text-white"
                            : "bg-[#2b2d31] text-zinc-300"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                    {(PERMISSION_GROUPS[activeGroup] || []).map((permKey) => {
                      const checked = permissions.includes(permKey);
                      return (
                        <label
                          key={permKey}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#2b2d31] cursor-pointer"
                        >
                          <span className="text-zinc-200">
                            {PERMISSION_LABELS[permKey] || permKey}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePerm(permKey)}
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={handleDeleteRole}
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir cargo
                  </button>

                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#23a559] hover:bg-[#1e8e4d] text-white font-bold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" /> Guardar alterações
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
