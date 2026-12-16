import React from "react";
import { X } from "lucide-react";

export function AuthModal({
  open,
  onClose,
  isRegister,
  setIsRegister,
  email,
  setEmail,
  password,
  setPassword,
  usernameInput,
  setUsernameInput,
  authMsg,
  onEmailSubmit,
  onGoogleLogin,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <form
        onSubmit={onEmailSubmit}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base">
            {isRegister ? "Criar Conta Paradox" : "Entrar no Paradox"}
          </h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        {authMsg && <p className="text-xs text-red-400">{authMsg}</p>}
        {isRegister && (
          <input
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            placeholder="Nome de usuário"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
        )}
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail"
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
        />
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Senha"
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
        />
        <button className="w-full py-2.5 rounded-xl bg-violet-600 font-bold text-sm">
          {isRegister ? "Cadastrar" : "Entrar com E-mail"}
        </button>
        <button
          type="button"
          onClick={onGoogleLogin}
          className="w-full py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-sm"
        >
          Continuar com Google
        </button>
        <button
          type="button"
          onClick={() => setIsRegister((r) => !r)}
          className="w-full text-xs text-zinc-400 hover:text-white"
        >
          {isRegister ? "Já tenho conta — Entrar" : "Não tem conta — Criar conta"}
        </button>
      </form>
    </div>
  );
}

export function AdminGateModal({ open, onClose, adminPassInput, setAdminPassInput, onSubmit }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-sm w-full p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base">Acesso Admin Paradox</h3>
          <button type="button" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>
        <input
          type="password"
          required
          value={adminPassInput}
          onChange={(e) => setAdminPassInput(e.target.value)}
          placeholder="Digite a senha do admin"
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
        />
        <button className="w-full py-2.5 rounded-xl bg-violet-600 font-bold text-sm">
          Entrar no Painel Admin
        </button>
      </form>
    </div>
  );
}