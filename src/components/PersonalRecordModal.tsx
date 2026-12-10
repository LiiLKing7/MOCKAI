import { useEffect, useState } from "react";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { MockAiLogo } from "@/components/MockAiLogo";

interface PersonalRecordModalProps {
  open: boolean;
  score: number;
  maxScore?: number;
  level?: string;
  userName?: string;
  skillLabel?: string;
  onClose: () => void;
}

function FourPointSparkle({ className, fill }: { className?: string; fill: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2Z"
        fill={fill}
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PersonalRecordModal({
  open,
  score,
  maxScore = 75,
  level = "C1",
  userName = "O'quvchi",
  skillLabel,
  onClose,
}: PersonalRecordModalProps) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setDisplayScore(0);
      return;
    }
    let raf = 0;
    const duration = 650;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(score * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, score]);

  if (!open) return null;

  const monthYear = new Date().toLocaleDateString("uz-UZ", {
    month: "long",
    year: "numeric",
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shaxsiy rekord"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <style>{`
        @keyframes pr-pop {
          0% { opacity: 0; transform: scale(0.84) translateY(20px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes pr-float {
          0%, 100% { transform: translateY(0px) rotate(-3deg); }
          50% { transform: translateY(-7px) rotate(2deg); }
        }
        @keyframes pr-spin {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
      `}</style>

      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] bg-[#ffd84d] border-[3.5px] border-[#1a1a1a] shadow-[9px_9px_0_#1a1a1a] overflow-hidden relative select-none"
        style={{
          borderRadius: "var(--w1)",
          animation: "pr-pop 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        }}
      >
        {/* Warm Cream Sunburst Radial Rays */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[34%] w-[780px] h-[780px]"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, rgba(255,254,248,0.45) 0deg 11deg, transparent 11deg 23deg)",
            animation: "pr-spin 36s linear infinite",
          }}
        />

        {/* Diagonal Brand Orange Paper-Cut Ribbon Behind Trophy */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 top-7 w-[140%] h-24 -rotate-12 bg-[#ff5722] border-y-[3px] border-[#1a1a1a]"
        />

        {/* Subtle Tilted Watermark Rows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[44%] -rotate-6 opacity-[0.07] space-y-1 overflow-hidden text-[#1a1a1a] font-black text-2xl tracking-wider whitespace-nowrap leading-none"
        >
          <div>SHAXSIY REKORD · MOCKSI · SHAXSIY REKORD</div>
          <div>MOCKSI · SHAXSIY REKORD · MOCKSI</div>
          <div>SHAXSIY REKORD · MOCKSI · SHAXSIY REKORD</div>
        </div>

        {/* Main Content Stack */}
        <div className="relative z-10 px-6 pt-8 pb-6 flex flex-col items-center text-center">
          {/* Top Trophy Blob + 4 Hand-Drawn Paper Sparkle Stars */}
          <div className="relative flex items-center justify-center mb-5">
            <FourPointSparkle className="w-6 h-6 absolute -top-2 -left-10" fill="#fffef8" />
            <FourPointSparkle className="w-5 h-5 absolute top-3 -right-11" fill="#b6ef88" />
            <FourPointSparkle className="w-7 h-7 absolute -bottom-2 -left-12" fill="#a8d9ff" />
            <FourPointSparkle className="w-6 h-6 absolute -bottom-1 -right-9" fill="#ff5722" />

            <div
              className="paper-icon-blob w-32 h-32 flex items-center justify-center border-[3.5px] border-[#1a1a1a] bg-[#fffef8] shadow-[5px_5px_0_#1a1a1a]"
              style={{
                borderRadius: "47% 53% 42% 58% / 56% 42% 58% 44%",
                animation: "pr-float 3.2s ease-in-out infinite",
              }}
            >
              <BilimIcon name="trophy" size={88} />
            </div>
          </div>

          {/* Tilted Kinetic Headline */}
          <div className="-rotate-3 space-y-1.5 mb-6">
            <h2
              className="m-0 font-black uppercase tracking-tight text-[#1a1a1a] text-4xl sm:text-[42px] leading-[0.95]"
              style={{ textShadow: "3px 3px 0 #fffef8" }}
            >
              SHAXSIY
              <br />
              REKORD!
            </h2>
            <p className="m-0 text-sm sm:text-base font-black text-[#ff5722]">
              {skillLabel
                ? `${skillLabel} bo‘yicha yangi rekord!`
                : "Siz yangi shaxsiy rekord o‘rnatdingiz!"}
            </p>
          </div>

          {/* Chunky Tilted Paper Score Box */}
          <div
            className="-rotate-3 bg-[#fffef8] border-[3.5px] border-[#1a1a1a] px-6 py-4 flex items-center gap-4 mb-7"
            style={{
              borderRadius: "var(--w2)",
              boxShadow: "-8px 10px 0 #1a1a1a",
            }}
          >
            <div
              className="paper-icon-blob w-12 h-12 bg-[#b6ef88] border-2 border-[#1a1a1a] flex items-center justify-center shrink-0"
              style={{ borderRadius: "52% 48% 44% 56% / 48% 55% 45% 52%" }}
            >
              <BilimIcon name="star" size={28} />
            </div>
            <div className="flex items-baseline gap-2 text-[#1a1a1a]">
              <span className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums leading-none">
                {displayScore}
              </span>
              <span className="text-base font-black text-[#706f64] tabular-nums">
                / {maxScore}
              </span>
              {level && (
                <span className="text-base font-black text-[#ff5722] uppercase">
                  · {level}
                </span>
              )}
            </div>
          </div>

          {/* Bottom User Meta + Paper Logo + Action */}
          <div className="w-full space-y-4 pt-1">
            <div className="text-xs sm:text-sm font-black text-[#1a1a1a] tracking-wide">
              {userName} · {monthYear}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div
                className="px-2.5 py-1 bg-[#fffef8] border-2 border-[#1a1a1a] shadow-[2.5px_2.5px_0_#1a1a1a]"
                style={{ borderRadius: "var(--w2)" }}
              >
                <MockAiLogo size={28} withText={true} textSize="sm" />
              </div>

              <button
                type="button"
                onClick={onClose}
                className="btn orange font-black flex items-center justify-center cursor-pointer"
                style={{
                  borderRadius: "var(--w1)",
                  fontSize: "15px",
                  padding: "10px 18px",
                  gap: "8px",
                }}
              >
                <BilimIcon name="check" size={20} />
                <span>Davom etish</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
