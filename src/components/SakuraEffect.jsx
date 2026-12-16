import React from "react";
import { Flower2 } from "lucide-react";

export default function SakuraEffect({ active }) {
  if (!active) return null;

  const petals = Array.from({ length: 14 }, (_, i) => ({
    id: i,
    left: `${(i * 7.3) % 96}%`,
    delay: `${(i * 0.45) % 4}s`,
    duration: `${4.5 + (i % 4)}s`,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <style>{`
        @keyframes sakuraFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          15% { opacity: 0.9; }
          100% { transform: translateY(105vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
      {petals.map((p) => (
        <div
          key={p.id}
          style={{
            left: p.left,
            animation: `sakuraFall ${p.duration} linear ${p.delay} infinite`,
          }}
          className="absolute -top-6 text-pink-300/80"
        >
          <Flower2 className="w-4 h-4" />
        </div>
      ))}
    </div>
  );
}