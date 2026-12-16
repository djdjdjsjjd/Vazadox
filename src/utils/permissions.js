export const PERMISSION_GROUPS = {
  geral: [
    "ADMINISTRAR_SERVIDOR",
    "GERENCIAR_CANAIS",
    "GERENCIAR_CARGOS",
    "GERENCIAR_SERVIDOR",
    "GERENCIAR_EXPRESSOES",
    "VER_AUDITORIA",
    "GERENCIAR_WEBHOOKS",
    "CRIAR_CONVITES",
  ],
  membros: [
    "GERENCIAR_MEMBROS",
    "EXPULSAR_MEMBROS",
    "BANIR_MEMBROS",
    "GERENCIAR_APELIDOS",
    "GERENCIAR_EVENTOS",
  ],
  mensagens: [
    "ENVIAR_MENSAGENS",
    "ENVIAR_ARQUIVOS",
    "INCORPORAR_LINKS",
    "ADICIONAR_REACOES",
    "GERENCIAR_MENSAGENS",
    "FIXAR_MENSAGENS",
    "MENCIONAR_TODOS",
    "USAR_COMANDOS_APP",
    "CRIAR_TOPICOS",
  ],
  canais: [
    "VER_CANAIS",
    "CRIAR_CANAIS",
    "EDITAR_CANAIS",
    "EXCLUIR_CANAIS",
    "GERENCIAR_PERMISSOES_CANAL",
    "CRIAR_CATEGORIAS",
  ],
  voz: [
    "CONECTAR_VOZ",
    "FALAR_VOZ",
    "TRANSMITIR_VOZ",
    "COMPARTILHAR_TELA",
    "USAR_ATIVIDADES_VOZ",
    "SILENCIAR_MEMBROS",
    "ENSURDECER_MEMBROS",
    "MOVER_MEMBROS",
    "GERENCIAR_CANAIS_VOZ",
  ],
};

export function getMemberRoles(server, userId, memberData) {
  const roles = Array.isArray(server?.roles) ? server.roles : [];
  const assignedIds = memberData?.roleIds || [];
  return roles.filter((r) => assignedIds.includes(r.id));
}

export function getHighestRolePosition(server, userId, memberData) {
  if (!server || !userId) return -1;
  if (server.ownerId === userId) return Number.MAX_SAFE_INTEGER;
  const roles = getMemberRoles(server, userId, memberData);
  if (!roles.length) return 0;
  return Math.max(...roles.map((r) => Number(r.position ?? 0)));
}

export function hasServerPermission(server, userId, memberData, permission, channelOverride = null) {
  if (!server || !userId) return false;
  if (server.ownerId === userId) return true;

  const memberRoles = getMemberRoles(server, userId, memberData);
  const perms = new Set();

  for (const role of memberRoles) {
    for (const p of role.permissions || []) {
      perms.add(p);
    }
  }

  if (channelOverride?.allow) {
    for (const p of channelOverride.allow) perms.add(p);
  }
  if (channelOverride?.deny) {
    for (const p of channelOverride.deny) perms.delete(p);
  }

  if (perms.has("ADMINISTRAR_SERVIDOR")) return true;
  return perms.has(permission);
}

export function canManageTargetMember(server, actorId, actorData, targetId, targetData) {
  if (!server || !actorId || !targetId || actorId === targetId) return false;
  if (server.ownerId === targetId) return false;
  if (server.ownerId === actorId) return true;
  return (
    getHighestRolePosition(server, actorId, actorData) >
    getHighestRolePosition(server, targetId, targetData)
  );
}
