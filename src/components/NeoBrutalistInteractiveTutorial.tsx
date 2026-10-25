import React, { useState, useEffect, useRef, useCallback } from "react";
import { BilimIcon } from "./ui/bilim-icon";

/* ==========================================================================
   NEO-BRUTALIST INTERACTIVE TUTORIAL (X-Ray Reading Mini-Game)
   - Fullscreen immersive 3-step game simulator
   - Deepgram AI tutor voice (English) + Uzbek subtitle (karaoke-synced)
   - Live avatar stage is mounted by the parent page via `avatarMountRef`
   ========================================================================== */

export interface TutorialSpeechLine {
  en: string;
  uz: string;
}

/** Bilingual tutor voice lines — spoken via Deepgram, cached in the page's audioCacheRef. */
export const STEP_LINES: TutorialSpeechLine[] = [
  {
    en: "Step one: type your answer. If it's wrong, don't worry, just try again!",
    uz: "1-qadam: Javobingizni yozing. Xato bo'lsa xavotir olmang, qayta urining!",
  },
  {
    en: "Step two: when you enter the correct word, the evidence challenge unlocks!",
    uz: "2-qadam: To'g'ri so'z kiritilgach, isbotlash sinovi ochiladi!",
  },
  {
    en: "Step three: prove it! Click the clue sentence in the text within 15 seconds before the screen freezes!",
    uz: "3-qadam: Isbotlang! Ekran muzlab qolmasdan 15 soniya ichida matndan dalil gapni bosing!",
  },
];

interface TutorialProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called with (english, uzbek) — the page plays it through Deepgram + drives the avatar mouth. */
  onPlaySpeech?: (en: string, uz: string) => void;
  /** Parent mounts the live SVG avatar into this slot (ref rendered inside the tutor panel). */
  avatarMountRef?: React.RefObject<HTMLDivElement | null>;
  /** Karaoke-synced English line currently being spoken by the tutor. */
  speechEn?: string;
  /** Uzbek translation shown under the English karaoke line. */
  speechUz?: string;
  /** Index of the word currently being spoken (-1 = idle). */
  activeWordIdx?: number;
  isSpeaking?: boolean;
}

const CONFETTI_COLORS = ["#FFE600", "#A7F3D0", "#FF6B6B", "#A3E7FC", "#FF9ADF", "#FFFFFF"];

function fireConfetti(count: number) {
  if (typeof window === "undefined") return;
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.42;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("i");
    const size = 7 + Math.random() * 7;
    el.style.cssText = `position:fixed;z-index:99999;pointer-events:none;left:${cx + (Math.random() - 0.5) * 160}px;top:${cy}px;width:${size}px;height:${size}px;background:${
      CONFETTI_COLORS[i % CONFETTI_COLORS.length]
    };border:2px solid #1a1a1a;border-radius:${Math.random() < 0.4 ? "50%" : "3px"};`;
    document.body.append(el);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const velocity = 260 + Math.random() * 320;
    const vx = Math.cos(angle) * velocity;
    const vy = Math.sin(angle) * velocity;
    el.animate(
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        {
          transform: `translate(${vx * 0.55}px, ${vy * 0.55}px) rotate(${200 + Math.random() * 200}deg)`,
          opacity: 1,
          offset: 0.42,
        },
        {
          transform: `translate(${vx}px, ${vy + 420}px) rotate(${460 + Math.random() * 320}deg)`,
          opacity: 0,
        },
      ],
      { duration: 1000 + Math.random() * 600, easing: "cubic-bezier(.3,.6,.5,1)" }
    ).onfinish = () => el.remove();
  }
}

type Step = 1 | 2 | 3;

export const NeoBrutalistInteractiveTutorial: React.FC<TutorialProps> = ({
  isOpen,
  onClose,
  onPlaySpeech,
  avatarMountRef,
  speechEn = "",
  speechUz = "",
  activeWordIdx = -1,
  isSpeaking = false,
}) => {
  const [activeStep, setActiveStep] = useState<Step>(1);
  const [runId, setRunId] = useState(0);

  // Walkthrough simulation state
  const [mockText, setMockText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [proofUnlocked, setProofUnlocked] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 84, y: 86 });
  const [isClicking, setIsClicking] = useState(false);
  const [isSentenceVerified, setIsSentenceVerified] = useState(false);
  const [showProofSuccess, setShowProofSuccess] = useState(false);
  const [frostMelting, setFrostMelting] = useState(false);
  const [countdown, setCountdown] = useState(15);
  const [isLeaving, setIsLeaving] = useState(false);

  const timersRef = useRef<number[]>([]);
  const countdownIntRef = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const evidenceRef = useRef<HTMLSpanElement>(null);
  const prevOpenRef = useRef(false);

  // Keep the latest speech callback without making it an effect dependency:
  // the parent passes an inline arrow that changes identity on every karaoke
  // word update, which would otherwise restart this simulation forever.
  const onPlaySpeechRef = useRef(onPlaySpeech);
  onPlaySpeechRef.current = onPlaySpeech;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    if (countdownIntRef.current !== null) {
      clearInterval(countdownIntRef.current);
      countdownIntRef.current = null;
    }
  }, []);

  const after = useCallback((ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const stopCountdown = useCallback(() => {
    if (countdownIntRef.current !== null) {
      clearInterval(countdownIntRef.current);
      countdownIntRef.current = null;
    }
  }, []);

  /** Float the virtual cursor onto the evidence sentence (measured live from the DOM). */
  const moveCursorOverEvidence = useCallback(() => {
    const board = boardRef.current?.getBoundingClientRect();
    const target = evidenceRef.current?.getBoundingClientRect();
    if (!board || !target || board.width === 0 || board.height === 0) {
      setCursorPos({ x: 46, y: 42 });
      return;
    }
    const x = ((target.left + target.width * 0.6 - board.left) / board.width) * 100;
    const y = ((target.top + target.height / 2 - board.top) / board.height) * 100;
    setCursorPos({ x: Math.min(94, Math.max(6, x)), y: Math.min(92, Math.max(8, y)) });
  }, []);

  /* ------------------------------------------------------------------
     STEP SIMULATION ENGINE — re-runs on open, step change and replay.
     ------------------------------------------------------------------ */
  useEffect(() => {
    if (!isOpen) return;
    clearTimers();

    // Shared reset
    setMockText("");
    setIsTyping(false);
    setIsShaking(false);
    setShowErrorAlert(false);
    setShowSuccessAlert(false);
    setProofUnlocked(false);
    setIsClicking(false);
    setIsSentenceVerified(false);
    setShowProofSuccess(false);
    setFrostMelting(false);
    setCursorPos({ x: 84, y: 86 });
    setCountdown(15);

    // Give the parent a beat to mount the avatar before the tutor speaks.
    const line = STEP_LINES[activeStep - 1];
    after(350, () => onPlaySpeechRef.current?.(line.en, line.uz));

    if (activeStep === 1) {
      // STEP 1 — wrong attempt: types "water", shakes red, error badge.
      const word = "water";
      setIsTyping(true);
      word.split("").forEach((_, i) => {
        after(650 + i * 140, () => setMockText(word.slice(0, i + 1)));
      });
      after(650 + word.length * 140 + 260, () => {
        setIsTyping(false);
        setIsShaking(true);
        setShowErrorAlert(true);
      });
    } else if (activeStep === 2) {
      // STEP 2 — correct answer: types "surface", slot turns mint, proof unlocks.
      const word = "surface";
      setIsTyping(true);
      word.split("").forEach((_, i) => {
        after(650 + i * 115, () => setMockText(word.slice(0, i + 1)));
      });
      after(650 + word.length * 115 + 240, () => {
        setIsTyping(false);
        setShowSuccessAlert(true);
        setProofUnlocked(true);
      });
    } else {
      // STEP 3 — proof challenge: 15s badge, cursor finds the evidence, frost melts.
      setMockText("surface");
      after(500, () => {
        if (countdownIntRef.current !== null) return;
        countdownIntRef.current = window.setInterval(() => {
          setCountdown((c) => (c > 0 ? c - 1 : 0));
        }, 1000);
      });
      after(1000, moveCursorOverEvidence);
      after(2150, () => setIsClicking(true));
      after(2450, () => {
        setIsClicking(false);
        setIsSentenceVerified(true);
        setFrostMelting(true);
        setShowProofSuccess(true);
        stopCountdown();
        fireConfetti(16);
      });
    }

    return clearTimers;
    // `after`/`clearTimers`/`moveCursorOverEvidence`/`stopCountdown` are stable
    // (empty-dep useCallbacks) and `onPlaySpeech` is read through a ref.
  }, [isOpen, activeStep, runId, after, clearTimers, moveCursorOverEvidence, stopCountdown]);

  // Every fresh open restarts from step 1.
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setActiveStep(1);
      setRunId((r) => r + 1);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  // Escape closes the tutorial.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const goToStep = (s: Step) => {
    setActiveStep(s);
    setRunId((r) => r + 1);
  };

  const replay = () => setRunId((r) => r + 1);

  const finish = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    fireConfetti(46);
    window.setTimeout(() => {
      setIsLeaving(false);
      onClose();
    }, 620);
  };

  if (!isOpen) return null;

  const slotFilled = activeStep === 2 || activeStep === 3;
  const speechWords = speechEn.split(/\s+/).filter(Boolean);

  const stepTabs: { step: Step; label: string; activeBg: string; hoverBg: string }[] = [
    { step: 1, label: "1. Xato urinish", activeBg: "bg-[#FF6B6B]", hoverBg: "hover:bg-[#FFEBE6]" },
    { step: 2, label: "2. To'g'ri javob", activeBg: "bg-[#A7F3D0]", hoverBg: "hover:bg-[#E6FBF0]" },
    { step: 3, label: "3. Matndan isbotlash", activeBg: "bg-[#A3E7FC]", hoverBg: "hover:bg-[#EBF8FE]" },
  ];

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/75 flex items-center justify-center p-2.5 sm:p-5 select-none font-sans"
      onClick={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-label="O'yin qo'llanmasi"
    >
      <div
        className={`relative w-full max-w-5xl h-[85vh] max-h-[900px] bg-[#FFFDF5] border-[3.5px] border-black rounded-2xl shadow-[6px_6px_0px_#000] flex flex-col overflow-hidden animate-scale-in ${
          isLeaving ? "tutorial-exit" : ""
        } [background-image:radial-gradient(#d6d1c0_1px,transparent_1px)] [background-size:22px_22px]`}
      >
        {/* ============ TOP HEADER ============ */}
        <div className="flex-shrink-0 flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b-[3px] border-black bg-[#FFE600]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-black flex items-center justify-center shadow-[2.5px_2.5px_0px_rgba(0,0,0,0.35)] flex-none">
              <BilimIcon name="target" size={22} />
            </span>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-black text-black leading-tight truncate">
                O'yin Mexanikasi Qo'llanmasi
              </div>
              <div className="text-[10px] sm:text-[11px] font-black text-black/60 uppercase tracking-wide">
                X-Ray Reading · Qadam {activeStep} / 3
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-none">
            <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`w-2.5 h-2.5 rounded-full border-2 border-black transition-colors ${
                    s < activeStep ? "bg-[#A7F3D0]" : s === activeStep ? "bg-[#FF6B6B] animate-pulse" : "bg-white"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg border-2 border-black bg-[#FF6B6B] text-black font-black text-sm flex items-center justify-center cursor-pointer shadow-[2px_2px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000] transition-all"
              title="O'tkazib yuborish (Esc)"
            >
              <BilimIcon name="close" size={15} />
            </button>
          </div>
        </div>

        {/* ============ STEPPER TABS ============ */}
        <div className="flex-shrink-0 grid grid-cols-3 gap-2 px-4 sm:px-6 pt-3">
          {stepTabs.map((tab) => (
            <button
              key={tab.step}
              type="button"
              onClick={() => goToStep(tab.step)}
              className={`py-2 px-1 sm:px-2 text-[10px] sm:text-xs font-black rounded-lg border-2 border-black transition-all cursor-pointer text-center truncate ${
                activeStep === tab.step
                  ? `${tab.activeBg} text-black shadow-[3px_3px_0px_#000] translate-y-[-1px]`
                  : `bg-white text-black/70 shadow-[1.5px_1.5px_0px_#000] ${tab.hoverBg}`
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ============ MAIN CONTENT ============ */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden px-4 sm:px-6 py-3 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_264px] gap-3 items-stretch">
          {/* -------- WALKTHROUGH BOARD -------- */}
          <div
            ref={boardRef}
            className="relative min-h-[300px] lg:min-h-0 bg-white border-[3px] border-black rounded-xl p-3.5 sm:p-5 shadow-[5px_5px_0px_#000] overflow-hidden flex flex-col gap-3"
          >
            {/* Step brief / Proof header */}
            {activeStep === 3 ? (
              <div className="flex-shrink-0 p-2.5 bg-[#A3E7FC] text-black border-[2.5px] border-black rounded-lg shadow-[3px_3px_0px_#000] font-black text-[11px] sm:text-sm flex items-center justify-between gap-2 animate-scale-in">
                <span className="flex items-center gap-2 min-w-0">
                  <BilimIcon name="target" size={20} className="flex-none" />
                  <span className="truncate">ISBOTLASH SINOVI: Matndan dalil gapni bosing!</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-lg border-2 border-black font-mono text-[11px] sm:text-xs flex-none transition-colors ${
                    isSentenceVerified ? "bg-[#A7F3D0]" : countdown <= 5 ? "bg-[#FF6B6B] animate-pulse" : "bg-black text-[#FFE600]"
                  }`}
                >
                  <BilimIcon name="clock" size={14} className="inline-block align-[-3px]" /> {countdown}s
                </span>
              </div>
            ) : (
              <div
                className={`flex-shrink-0 p-2.5 border-[2.5px] border-black rounded-lg shadow-[3px_3px_0px_#000] font-black text-[11px] sm:text-sm flex items-center gap-2 ${
                  activeStep === 1 ? "bg-[#FFEBE6]" : "bg-[#E6FBF0]"
                }`}
              >
                <span className="flex-none">
                  {activeStep === 1 ? <BilimIcon name="pencil" size={18} /> : <BilimIcon name="check" size={18} />}
                </span>
                <span className="truncate">
                  {activeStep === 1
                    ? "1-QADAM · Aktiv bo'shliqqa javobingizni yozing"
                    : "2-QADAM · To'g'ri so'z kiritilgach — isbotlash sinovi ochiladi"}
                </span>
              </div>
            )}

            {/* Passage simulation */}
            <div className="flex-1 min-h-0 flex items-center text-[13px] sm:text-[15px] md:text-base font-black text-[#1A1A1A] leading-[2.5] select-none">
              <p className="m-0">
                <span>Mars is the Red Planet. </span>

                {/* Evidence sentence */}
                <span
                  ref={evidenceRef}
                  className={`p-1 rounded-md transition-all duration-300 relative inline ${
                    activeStep === 3 && !isSentenceVerified
                      ? "bg-[#FEF9C3] border-2 border-dashed border-black shadow-[2px_2px_0px_#000]"
                      : isSentenceVerified
                      ? "bg-[#A7F3D0] border-2 border-black shadow-[3px_3px_0px_#000]"
                      : activeStep === 2 && proofUnlocked
                      ? "bg-[#FEF9C3]/70 border-2 border-dashed border-black/60"
                      : ""
                  }`}
                >
                  <span>The </span>

                  {/* Mock cloze slot */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 align-middle border-[2.5px] border-black rounded-lg font-mono font-black transition-all ${
                      isShaking
                        ? "brutal-shake bg-[#FFEBE6] !border-[#FF4D4D] shadow-[2.5px_2.5px_0px_#FF4D4D]"
                        : slotFilled
                        ? "bg-[#A7F3D0] shadow-[2.5px_2.5px_0px_#000]"
                        : "bg-[#FFF9DB] shadow-[2.5px_2.5px_0px_#000]"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center text-[11px] font-black border-2 border-black flex-none ${
                        slotFilled ? "bg-black text-white" : "bg-[#FFE600] text-black"
                      }`}
                    >
                      {slotFilled ? "✓" : "1"}
                    </span>
                    <span className="min-w-[72px] text-center">
                      {mockText || <span className="text-black/40">yozing...</span>}
                      {isTyping && (
                        <span className="inline-block w-[2px] h-[1em] align-[-0.15em] ml-0.5 bg-black animate-caret-blink" />
                      )}
                    </span>
                    <span className="flex-none" aria-hidden="true">
                      {slotFilled ? <BilimIcon name="lock" size={13} /> : <BilimIcon name="pencil" size={13} />}
                    </span>
                  </span>

                  <span> is covered in iron oxide, which gives it a reddish appearance.</span>

                  {isSentenceVerified && (
                    <span className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 bg-[#A7F3D0] text-black text-[11px] font-black rounded-md border-2 border-black shadow-[2px_2px_0px_#000] animate-bounce align-middle whitespace-nowrap">
                      <BilimIcon name="target" size={13} />
                      <span>Isbotlandi!</span>
                    </span>
                  )}
                </span>

                <span> Scientists study Mars for signs of life.</span>

                {/* Locked next slot */}
                <span className="inline-flex items-center gap-1.5 ml-2 px-2.5 py-0.5 align-middle bg-[#EDE8D8] border-2 border-[#8C897F] rounded-lg text-[#706F64] text-[11px] font-black opacity-70 shadow-[1.5px_1.5px_0px_#8C897F]">
                  <BilimIcon name="lock" size={12} />
                  <span>2: bloklangan</span>
                </span>
              </p>
            </div>

            {/* Status feedback banner */}
            <div className="flex-shrink-0 min-h-[48px] flex items-center">
              {activeStep === 1 && showErrorAlert && (
                <div className="w-full p-2.5 bg-[#FF6B6B] text-black border-[2.5px] border-black rounded-lg shadow-[3.5px_3.5px_0px_#000] font-black text-[11px] sm:text-sm flex items-center gap-2 brutal-shake">
                  <BilimIcon name="close" size={18} className="flex-none" />
                  <span>Noto'g'ri, qaytadan urining — boshqa so'z bilan sinab ko'ring!</span>
                </div>
              )}
              {activeStep === 2 && showSuccessAlert && (
                <div className="w-full p-2.5 bg-[#A7F3D0] text-black border-[2.5px] border-black rounded-lg shadow-[3.5px_3.5px_0px_#000] font-black text-[11px] sm:text-sm flex items-center gap-2 animate-scale-in">
                  <BilimIcon name="check" size={18} className="flex-none" />
                  <span>
                    To'g'ri javob! Endi bu so'zni matndan isbotlashingiz kerak —{" "}
                    <span className="underline decoration-2">Isbotlash sinovi ochildi!</span>
                  </span>
                </div>
              )}
              {activeStep === 3 && showProofSuccess && (
                <div className="w-full p-2.5 bg-[#FFE600] text-black border-[2.5px] border-black rounded-lg shadow-[3.5px_3.5px_0px_#000] font-black text-[11px] sm:text-sm flex items-center gap-2 animate-scale-in">
                  <BilimIcon name="star" size={18} className="flex-none" />
                  <span>Ajoyib! Dalil topildi, muz eriydi va keyingi bo'shliq ochiladi!</span>
                </div>
              )}
            </div>

            {/* EDGE FROST SIMULATION (Step 3) */}
            {activeStep === 3 && (
              <div
                className={`absolute inset-0 z-20 pointer-events-none transition-all ease-out ${
                  frostMelting ? "duration-[1400ms] opacity-0 translate-y-[35%] blur-[3px]" : "duration-500 opacity-100"
                }`}
                aria-hidden="true"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-[#A3E7FC]/90 via-[#DFF6FF]/75 to-[#A3E7FC]/90 backdrop-blur-[1.5px]" />
                <div className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,0.9)_1.5px,transparent_1.5px)] [background-size:26px_26px] opacity-70" />
                <span className="absolute top-[12%] left-[8%]"><BilimIcon name="snow" size={20} /></span>
                <span className="absolute top-[30%] right-[10%]"><BilimIcon name="snow" size={24} /></span>
                <span className="absolute bottom-[18%] left-[22%]"><BilimIcon name="snow" size={18} /></span>
                <span className="absolute top-[8%] right-[34%]"><BilimIcon name="snow" size={16} /></span>
              </div>
            )}

            {/* VIRTUAL CURSOR (Step 3) */}
            {activeStep === 3 && (
              <div
                className="absolute pointer-events-none z-30 transition-all duration-[900ms] ease-in-out"
                style={{ left: `${cursorPos.x}%`, top: `${cursorPos.y}%` }}
              >
                <div
                  className="relative"
                  style={{ transform: `translate(-6px, -6px) scale(${isClicking ? 0.8 : 1})`, transition: "transform .12s ease" }}
                >
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" className="drop-shadow-[2.5px_2.5px_0px_#000000]">
                    <path
                      d="M4 3L11 20L14 13L21 10L4 3Z"
                      fill="#FFFFFF"
                      stroke="#000000"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {isClicking && (
                    <div className="absolute top-1 left-1 w-9 h-9 rounded-full border-2 border-black bg-[#FFE600]/40 click-ripple" />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* -------- AI TUTOR PANEL -------- */}
          <div className="flex flex-col gap-3 min-h-0">
            {/* Avatar stage — the parent mounts the live SVG avatar here */}
            <div className="flex-1 min-h-[168px] lg:min-h-0 bg-[#FFFDF5] border-[3px] border-black rounded-xl shadow-[5px_5px_0px_#000] p-3 flex flex-col items-center justify-center gap-2">
              <div className="flex items-center gap-2 self-stretch pb-1.5 border-b-2 border-dashed border-black/20">
                <span className="w-6 h-6 rounded-md bg-[#FFE600] border-2 border-black flex items-center justify-center shadow-[1.5px_1.5px_0px_#000]">
                  <BilimIcon name="sparkles" size={13} />
                </span>
                <span className="text-[11px] font-black text-black uppercase tracking-wide">AI Tutor</span>
                <span
                  className={`ml-auto w-2.5 h-2.5 rounded-full border-2 border-black ${
                    isSpeaking ? "bg-[#FF6B6B] animate-pulse" : "bg-[#A7F3D0]"
                  }`}
                  title={isSpeaking ? "Gapiryapti..." : "Kutish rejimi"}
                />
              </div>
              <div ref={avatarMountRef} className="w-[148px] h-[152px] flex items-center justify-center" />
            </div>

            {/* Karaoke subtitle (synced to Deepgram audio) */}
            <div className="flex-shrink-0 max-h-[168px] overflow-y-auto p-3 bg-white border-[3px] border-black rounded-xl shadow-[4px_4px_0px_#000]">
              <p className="m-0 flex flex-wrap gap-1.5 items-center text-[12px] font-extrabold leading-relaxed">
                {speechWords.length > 0 ? (
                  speechWords.map((word, idx) => {
                    const isCurrent = idx === activeWordIdx;
                    const isPast = idx < activeWordIdx;
                    return (
                      <span
                        key={idx}
                        className={`inline-block px-1.5 py-0.5 rounded transition-all duration-150 ${
                          isCurrent
                            ? "bg-[#FFE600] text-black font-black border-[1.5px] border-black shadow-[2px_2px_0px_#000] scale-105"
                            : isPast
                            ? "text-black font-bold"
                            : "text-[#374151] font-semibold opacity-70"
                        }`}
                      >
                        {word}
                      </span>
                    );
                  })
                ) : (
                  <span className="text-black/40">Tutor gapirishga tayyorlanmoqda...</span>
                )}
              </p>
              {speechUz && (
                <p className="m-0 mt-2 pt-2 border-t-2 border-dashed border-black/20 text-[11px] font-bold text-[#4B5563] leading-snug">
                  {speechUz}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ============ BOTTOM CONTROLS ============ */}
        <div className="flex-shrink-0 flex items-center justify-between gap-2 flex-wrap px-4 sm:px-6 py-3 border-t-[3px] border-black bg-[#FFFDF5]">
          <div className="flex items-center gap-2">
            {activeStep > 1 && (
              <button
                type="button"
                onClick={() => goToStep((activeStep - 1) as Step)}
                className="py-2 px-3 sm:px-4 rounded-lg bg-white text-black font-black text-[11px] sm:text-sm border-[2.5px] border-black shadow-[3px_3px_0px_#000] hover:bg-[#F3F0E6] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-[1px_1px_0px_#000] transition-all cursor-pointer flex items-center gap-1.5"
              >
                <BilimIcon name="back" size={15} />
                <span>Oldingi</span>
              </button>
            )}
            <button
              type="button"
              onClick={replay}
              className="py-2 px-3 sm:px-3.5 rounded-lg bg-[#E5E0D0] text-black font-black text-[11px] sm:text-sm border-[2.5px] border-black shadow-[2.5px_2.5px_0px_#000] hover:bg-[#D8D2BF] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3.5px_3.5px_0px_#000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-[1px_1px_0px_#000] transition-all cursor-pointer flex items-center gap-1.5"
              title="Animatsiya va ovozni qayta ko'rish"
            >
              <BilimIcon
                name="replay"
                size={15}
                className={isTyping || activeStep === 3 ? "inline-block animate-spin" : "inline-block"}
              />
              <span className="hidden sm:inline">Qayta ko'rish</span>
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {activeStep < 3 && (
              <button
                type="button"
                onClick={() => goToStep((activeStep + 1) as Step)}
                className="py-2 px-4 sm:px-5 rounded-lg bg-[#A3E7FC] text-black font-black text-[11px] sm:text-sm border-[2.5px] border-black shadow-[3.5px_3.5px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4.5px_4.5px_0px_#000] active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-[1px_1px_0px_#000] transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Keyingi</span>
                <BilimIcon name="next" size={15} />
              </button>
            )}
            <button
              type="button"
              onClick={finish}
              className="py-2.5 px-5 sm:px-7 rounded-lg bg-[#FFE600] text-black font-black text-xs sm:text-base border-[3.5px] border-black shadow-[5px_5px_0px_#000] hover:translate-x-[-1.5px] hover:translate-y-[-1.5px] hover:shadow-[6.5px_6.5px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#000] transition-all cursor-pointer flex items-center gap-2"
            >
              <span>Boshlash</span>
              <BilimIcon name="play" size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
