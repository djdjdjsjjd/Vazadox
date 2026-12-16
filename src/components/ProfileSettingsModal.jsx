import React, { useState, useEffect } from "react";
import { updateDoc } from "firebase/firestore";
import { Settings, Upload, Flower2, X } from "lucide-react";
import { docUser } from "../config/firebase";
import { fileToDataUrl } from "../utils/media";

export default function ProfileSettingsModal({ open, onClose, user, profile }) {
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState("Online");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [banner, setBanner] = useState("");
  const [sakuraEnabled, setSakuraEnabled] = useState(true);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username || "");
      setStatus(profile.status || "Online");
      setBio(profile.bio || "");
      setAvatar(profile.avatar || "");
      setBanner(profile.banner || "");
      setSakuraEnabled(Boolean(profile.sakuraEnabled));
    }
  }, [profile, open]);

  if (!open || !user) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    await updateDoc(docUser(user.uid), {
      username: username.trim() || profile.username,
      status,
      bio: bio.trim(),
      avatar: avatar.trim(),
      banner: banner.trim(),
      sakuraEnabled,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Settings className="w-4 h-4 text-violet-400" /> Perfil & Configurações
          </h3>
          <button type="button" onClick={onClose}><X className="w-5 h-5" /></button>
        </div>

        <div>
          <label className="text-xs text-zinc-400">Nome de usuário</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-xs text-zinc-400">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          >
            <option value="Online">Online</option>
            <option value="Ausente">Ausente</option>
            <option value="Não perturbe">Não perturbe</option>
            <option value="Invisível">Invisível</option>
          </select>
        </div>

        <div>
          <label className="text-xs text-zinc-400">Biografia</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-400">Avatar (Upload do aparelho ou URL)</label>
          <div className="flex gap-2">
            <input
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="URL do avatar..."
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs"
            />
            <label className="px-3 py-1.5 rounded-xl bg-zinc-800 cursor-pointer text-xs flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Foto
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setAvatar(await fileToDataUrl(f));
                }}
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-zinc-400">Banner de Perfil (Upload do aparelho ou URL)</label>
          <div className="flex gap-2">
            <input
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="URL do banner..."
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs"
            />
            <label className="px-3 py-1.5 rounded-xl bg-zinc-800 cursor-pointer text-xs flex items-center gap-1">
              <Upload className="w-3.5 h-3.5" /> Capa
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setBanner(await fileToDataUrl(f));
                }}
              />
            </label>
          </div>
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-pink-500/10 border border-pink-500/30 cursor-pointer">
          <span className="text-xs font-bold text-pink-200 flex items-center gap-1.5">
            <Flower2 className="w-4 h-4" /> Animação de Perfil Sakura
          </span>
          <input
            type="checkbox"
            checked={sakuraEnabled}
            onChange={(e) => setSakuraEnabled(e.target.checked)}
          />
        </label>

        <button className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 font-bold text-sm">
          Salvar Perfil
        </button>
      </form>
    </div>
  );
}