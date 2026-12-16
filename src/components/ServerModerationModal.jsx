
import React, { useState, useEffect } from "react";
import {
  addDoc,
  updateDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
} from "firebase/firestore";

import {
  Shield,
  Ban,
  UserMinus,
  ScrollText,
  X,
  Loader2,
} from "lucide-react";

import { db, APP_ID, colModLogs } from "../config/firebase";

export default function ServerModerationModal({
  open,
  onClose,
  server,
  currentUser,
}) {
  const [roleName, setRoleName] = useState("");
  const [roleColor, setRoleColor] = useState("#8b5cf6");

  const [targetMember, setTargetMember] = useState("");
  const [banReason, setBanReason] = useState("");

  const [blockedWordsText, setBlockedWordsText] = useState("");
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const serverId = server?.id;

  // Referência do servidor
  const serverRef = serverId
    ? doc(
        db,
        "artifacts",
        APP_ID,
        "public",
        "data",
        "servers",
        serverId
      )
    : null;

  // Atualizar palavras bloqueadas quando o servidor mudar
  useEffect(() => {
    setBlockedWordsText((server?.blockedWords || []).join(", "));
  }, [serverId, server?.blockedWords]);

  // Buscar logs de moderação
  useEffect(() => {
    if (!open || !serverId) {
      setLogs([]);
      return;
    }

    let unsubscribe;

    try {
      unsubscribe = onSnapshot(
        colModLogs(serverId),
        (snapshot) => {
          const list = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));

          list.sort(
            (a, b) =>
              (b.createdAt?.seconds || 0) -
              (a.createdAt?.seconds || 0)
          );

          setLogs(list);
        },
        (err) => {
          console.error("Erro ao carregar logs:", err);
          setError("Não foi possível carregar os logs de moderação.");
        }
      );
    } catch (err) {
      console.error("Erro ao iniciar logs:", err);
      setError("Erro ao conectar aos logs.");
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [open, serverId]);

  if (!open || !server) return null;

  // Criar cargo
  const handleAddRole = async (e) => {
    e.preventDefault();

    if (!roleName.trim() || !serverRef) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const newRole = {
        id: `role-${Date.now()}`,
        name: roleName.trim(),
        color: roleColor,
      };

      await updateDoc(serverRef, {
        roles: arrayUnion(newRole),
      });

      setRoleName("");
      setSuccess("Cargo criado com sucesso!");
    } catch (err) {
      console.error("Erro ao criar cargo:", err);
      setError("Não foi possível criar o cargo. Verifique suas permissões.");
    } finally {
      setLoading(false);
    }
  };

  // Registrar punição
  const handlePunishMember = async (actionType) => {
    if (!targetMember.trim() || !serverRef) {
      setError("Informe o usuário que deseja moderar.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const target = targetMember.trim();

      // Registrar usuário banido
      if (actionType === "ban") {
        await updateDoc(serverRef, {
          bannedUsers: arrayUnion(target),
        });
      }

      // Registrar ação nos logs
      await addDoc(colModLogs(serverId), {
        action: actionType === "ban" ? "BANIR" : "EXPULSAR",
        target,
        reason: banReason.trim() || "Sem motivo informado",
        moderator: currentUser?.email || "Moderador",
        createdAt: serverTimestamp(),
      });

      setTargetMember("");
      setBanReason("");

      setSuccess(
        actionType === "ban"
          ? "Banimento registrado!"
          : "Expulsão registrada nos logs."
      );

    } catch (err) {
      console.error("Erro ao aplicar punição:", err);
      setError("Não foi possível registrar a punição. Verifique suas permissões.");
    } finally {
      setLoading(false);
    }
  };

  // Salvar palavras bloqueadas
  const handleSaveBlockedWords = async (e) => {
    e.preventDefault();

    if (!serverRef) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const words = [
        ...new Set(
          blockedWordsText
            .split(",")
            .map((word) => word.trim().toLowerCase())
            .filter(Boolean)
        ),
      ];

      await updateDoc(serverRef, {
        blockedWords: words,
      });

      setSuccess("Palavras bloqueadas atualizadas!");
    } catch (err) {
      console.error("Erro ao salvar palavras:", err);
      setError("Não foi possível salvar as palavras bloqueadas.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">

        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-violet-400" />
            Moderação & Cargos — {server.name}
          </h3>

          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mensagens */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-lg p-3 text-xs">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-300 rounded-lg p-3 text-xs">
            {success}
          </div>
        )}

        {/* Criar cargos */}
        <form
          onSubmit={handleAddRole}
          className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800"
        >
          <p className="text-xs font-bold">Criar Cargo do Servidor</p>

          <div className="flex gap-2">
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Ex: Moderador, VIP, Staff"
              className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />

            <input
              type="color"
              value={roleColor}
              onChange={(e) => setRoleColor(e.target.value)}
              className="w-10 h-8 rounded bg-transparent cursor-pointer"
            />

            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold disabled:opacity-50"
            >
              Criar
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {(server.roles || []).map((role) => (
              <span
                key={role.id}
                style={{
                  borderColor: role.color,
                  color: role.color,
                }}
                className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-zinc-900"
              >
                {role.name}
              </span>
            ))}
          </div>
        </form>

        {/* Ações disciplinares */}
        <div className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
          <p className="text-xs font-bold">Ações Disciplinares</p>

          <div className="grid sm:grid-cols-2 gap-2">
            <input
              value={targetMember}
              onChange={(e) => setTargetMember(e.target.value)}
              placeholder="Nome ou ID do usuário"
              className="min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />

            <input
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              placeholder="Motivo da punição"
              className="min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handlePunishMember("kick")}
              className="px-3 py-1.5 rounded-lg bg-amber-600/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
            >
              <UserMinus className="w-3.5 h-3.5" />
              Expulsar
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handlePunishMember("ban")}
              className="px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
            >
              <Ban className="w-3.5 h-3.5" />
              Banir
            </button>
          </div>
        </div>

        {/* Palavras bloqueadas */}
        <form
          onSubmit={handleSaveBlockedWords}
          className="space-y-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800"
        >
          <p className="text-xs font-bold">
            Automoderação — Palavras Bloqueadas
          </p>

          <input
            value={blockedWordsText}
            onChange={(e) => setBlockedWordsText(e.target.value)}
            placeholder="spam, golpe, palavra1"
            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs"
          />

          <button
            type="submit"
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-bold disabled:opacity-50"
          >
            Salvar Filtro
          </button>
        </form>

        {/* Logs */}
        <div className="space-y-1.5 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800 max-h-40 overflow-y-auto">
          <p className="text-xs font-bold flex items-center gap-1.5 text-zinc-400">
            <ScrollText className="w-3.5 h-3.5" />
            Logs de Moderação
          </p>

          {logs.length === 0 ? (
            <p className="text-[11px] text-zinc-500">
              Nenhum registro de moderação encontrado.
            </p>
          ) : (
            logs.map((log) => (
              <p key={log.id} className="text-[11px] text-zinc-300">
                <strong className="text-violet-300">
                  [{log.action}]
                </strong>{" "}
                {log.target} — {log.reason} (por {log.moderator})
              </p>
            ))
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            Processando...
          </div>
        )}

      </div>
    </div>
  );
}
