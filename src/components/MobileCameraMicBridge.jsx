import React, { useState, useEffect, useRef } from "react";
import { onSnapshot, setDoc, updateDoc, serverTimestamp, arrayUnion } from "firebase/firestore";
import { Mic, MicOff, Camera, CameraOff, Smartphone, Radio } from "lucide-react";
import { db, RTC_CONFIG, docBridge } from "../config/firebase";

export default function MobileCameraMicBridge({ bridgeId }) {
  const [useMic, setUseMic] = useState(true);
  const [useCam, setUseCam] = useState(true);
  const [facingMode, setFacingMode] = useState("user");
  const [streaming, setStreaming] = useState(false);
  const [statusText, setStatusText] = useState("Pronto para ligar microfone ou câmera");

  const localVideoRef = useRef(null);
  const streamRef = useRef(null);
  const pcRef = useRef(null);

  const stopBridge = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    setStreaming(false);
    setStatusText("Transmissão encerrada");
  };

  useEffect(() => () => stopBridge(), []);

  const startMobileStream = async () => {
    try {
      stopBridge();
      setStatusText("Solicitando permissão de microfone/câmera...");

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: useMic ? { echoCancellation: true, noiseSuppression: true } : false,
        video: useCam ? { facingMode } : false,
      });

      streamRef.current = mediaStream;
      if (localVideoRef.current && useCam) {
        localVideoRef.current.srcObject = mediaStream;
      }

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      mediaStream.getTracks().forEach((track) => {
        pc.addTrack(track, mediaStream);
      });

      const bridgeRef = docBridge(bridgeId);
      await setDoc(
        bridgeRef,
        {
          active: true,
          mobileConnected: true,
          iceCandidatesFromMobile: [],
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      pc.onicecandidate = async (event) => {
        if (event.candidate) {
          await updateDoc(bridgeRef, {
            iceCandidatesFromMobile: arrayUnion(event.candidate.toJSON()),
          });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await setDoc(
        bridgeRef,
        {
          offer: { type: offer.type, sdp: offer.sdp },
          answer: null,
        },
        { merge: true }
      );

      setStreaming(true);
      setStatusText("Aguardando conexão do PC na chamada...");

      onSnapshot(bridgeRef, async (snap) => {
        const data = snap.data();
        if (data?.answer && pc.signalingState !== "stable" && !pc.currentRemoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
          setStatusText("Conectado! Microfone/câmera ativos na chamada");
        }
        if (Array.isArray(data?.iceCandidatesFromPc)) {
          for (const cand of data.iceCandidatesFromPc) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch (_) {}
          }
        }
      });
    } catch (err) {
      console.error(err);
      setStatusText("Erro ao acessar câmera/microfone. Verifique as permissões.");
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 p-4 flex flex-col items-center justify-center">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-violet-400" />
            <h1 className="font-bold text-base">Paradox — Celular na Call</h1>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-violet-300">
            {bridgeId}
          </span>
        </div>

        <p className="text-xs text-zinc-400">{statusText}</p>

        <div className="aspect-video bg-black rounded-xl overflow-hidden border border-zinc-800 flex items-center justify-center">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${!useCam || !streaming ? "hidden" : ""}`}
          />
          {(!useCam || !streaming) && (
            <div className="text-center text-xs text-zinc-500 p-4">
              {streaming ? "Modo apenas microfone ativo" : "Pré-visualização da câmera"}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setUseMic((v) => !v)}
            className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 ${
              useMic
                ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
                : "bg-zinc-950 border-zinc-800 text-zinc-500"
            }`}
          >
            {useMic ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />} Mic
          </button>

          <button
            type="button"
            onClick={() => setUseCam((v) => !v)}
            className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 ${
              useCam
                ? "bg-violet-600/20 border-violet-500/40 text-violet-300"
                : "bg-zinc-950 border-zinc-800 text-zinc-500"
            }`}
          >
            {useCam ? <Camera className="w-3.5 h-3.5" /> : <CameraOff className="w-3.5 h-3.5" />} Câmera
          </button>

          <button
            type="button"
            onClick={() => setFacingMode((f) => (f === "user" ? "environment" : "user"))}
            className="py-2 rounded-xl text-xs font-bold bg-zinc-950 border border-zinc-800 text-zinc-300"
          >
            {facingMode === "user" ? "Frontal" : "Traseira"}
          </button>
        </div>

        {!streaming ? (
          <button
            type="button"
            onClick={startMobileStream}
            className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Radio className="w-4 h-4" /> Enviar para a Call
          </button>
        ) : (
          <button
            type="button"
            onClick={stopBridge}
            className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm"
          >
            Desligar Ponte do Celular
          </button>
        )}
      </div>
    </div>
  );
}