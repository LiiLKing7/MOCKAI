import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { ReadingPart, PART_ICON_MAP } from "@/data/reading-test-1";
import { ListeningPart } from "@/data/listening-test-1";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { ViewState } from "../../App";
import { AICoachingCards } from "@/components/reading/ai-coaching-cards";
import { multilevelBand } from "@/lib/assessment";
import { saveTestResult, isNewPersonalRecord, getActiveUser } from "@/lib/storage";
import { PersonalRecordModal } from "@/components/PersonalRecordModal";
import { ShaderAnimeFire } from "@/components/ui/shader-anime-fire";

interface ResultsSummaryProps {
  parts: Array<ReadingPart | ListeningPart>;
  answers: Record<string, string>;
  onNavigate: (view: ViewState) => void;
  onReview?: () => void;
  onReviewQuestion?: (partId: string, questionIndex: number) => void;
  timeSpentSeconds?: number;
  totalDurationSeconds?: number;
  testType?: "reading" | "listening";
  attemptId?: string;
  skipSave?: boolean;
}

// Weights and metadata according to DTM / CEFR reading specifications and tarozi-v4.html
const PART_WEIGHTS = [1, 1.3, 1.7, 2.0, 2.5];
const PART_DIFFS = ["A2", "B1", "B2", "B2", "C1"];
const PART_BLOB_COLORS = [
  "var(--paper-b, #a8d9ff)",
  "var(--paper-p, #d9c3ff)",
  "var(--paper-y, #ffd84d)",
  "var(--paper-o, #ff5722)",
  "var(--paper-g, #b6ef88)",
];

// Speedometer SVG Geometry & Math Constants
const CX = 200;
const CY = 190;
const R = 125;
const th = (v: number) => ((210 - (v / 75) * 240) * Math.PI) / 180;
const pnt = (v: number, r: number): [number, number] => [
  CX + r * Math.cos(th(v)),
  CY - r * Math.sin(th(v)),
];
const arc = (a: number, b: number, r: number) => {
  const p = pnt(a, r);
  const q = pnt(b, r);
  const largeArc = ((b - a) / 75) * 240 > 180 ? 1 : 0;
  return `M${p[0]} ${p[1]}A${r} ${r} 0 ${largeArc} 1 ${q[0]} ${q[1]}`;
};

const ZV: [number, number, string, string][] = [
  [0, 38, "var(--paper-r, #ff8f85)", "<B1"],
  [38, 51, "var(--paper-y, #ffd84d)", "B1"],
  [51, 65, "var(--paper-b, #a8d9ff)", "B2"],
  [65, 75, "var(--paper-g, #b6ef88)", "C1"],
];
const ZC_HEX = [
  "var(--paper-r, #ff8f85)",
  "var(--paper-y, #ffd84d)",
  "var(--paper-b, #a8d9ff)",
  "var(--paper-g, #b6ef88)",
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
  life: number;
  c: string;
  k: number; // 0: cross, 1: rect, 2: circle
  z: number;
}

export function ResultsSummary({
  parts,
  answers,
  onNavigate,
  onReview,
  onReviewQuestion,
  timeSpentSeconds = 1260,
  totalDurationSeconds = 2100,
  testType = "reading",
  attemptId,
  skipSave = false,
}: ResultsSummaryProps) {
  const [review, setReview] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState(false);
  async function reviewAnswers() {
    setReviewBusy(true);
    setReviewError(false);
    try {
      const items = parts.flatMap(part => {
        const questions = "items" in part ? part.items : part.questions;
        return questions.map(q => ({question:q, answer:answers[q.id] || null}));
      });
      const res = await fetch("/api/assessment", {method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({skill:testType, evidence:JSON.stringify(items)}), signal:AbortSignal.timeout(60000)});
      if (!res.ok) throw new Error();
      const {feedback} = await res.json();
      if (typeof feedback !== "string" || !feedback.trim()) throw new Error();
      setReview(feedback);
    } catch { setReviewError(true); }
    finally { setReviewBusy(false); }
  }
  const hasSavedRef = useRef(false);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hubCircleRef = useRef<SVGCircleElement | null>(null);
  const partCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const runIdRef = useRef(0);
  const targetScoreRef = useRef(0);
  const animRunningRef = useRef(false);

  // 1. Parse individual question results per part
  const parsedPartScores = useMemo(() => {
    let overallQ = 0;
    let overallC = 0;

    const list = parts.map((part, pIdx) => {
      let partTotal = 0;
      let partCorrect = 0;
      const questionResults: { id: string; isCorrect: boolean }[] = [];

      if ("taskType" in part && part.taskType === "short-text-mc") {
        partTotal = part.items.length;
        part.items.forEach((item) => {
          const userAnswer = answers[item.id]?.toLowerCase().trim() || "";
          const correctAnswer = item.correctAnswer.toLowerCase().trim();
          const isCorrect = userAnswer !== "" && userAnswer === correctAnswer;
          if (isCorrect) partCorrect++;
          questionResults.push({ id: item.id, isCorrect });
        });
      } else if ("questions" in part) {
        partTotal = part.questions.length;
        part.questions.forEach((q) => {
          const userAnswer = answers[q.id]?.toLowerCase().trim() || "";
          const correctAnswer = q.correctAnswer.toLowerCase().trim();
          const isCorrect = userAnswer !== "" && userAnswer === correctAnswer;
          if (isCorrect) partCorrect++;
          questionResults.push({ id: q.id, isCorrect });
        });
      }

      overallQ += partTotal;
      overallC += partCorrect;
      const percent = partTotal > 0 ? Math.round((partCorrect / partTotal) * 100) : 0;

      return {
        partNumber: part.partNumber,
        title: part.title,
        difficulty: PART_DIFFS[pIdx] || "B2",
        weight: PART_WEIGHTS[pIdx] || 1,
        correct: partCorrect,
        total: partTotal,
        percent,
        iconName: PART_ICON_MAP[part.partNumber] || "book",
        questionResults,
      };
    });

    return list;
  }, [parts, answers]);

  const totalOverallQuestions = useMemo(
    () => parsedPartScores.reduce((s, p) => s + p.total, 0),
    [parsedPartScores]
  );
  const totalOverallCorrect = useMemo(
    () => parsedPartScores.reduce((s, p) => s + p.correct, 0),
    [parsedPartScores]
  );
  const finalPercentage =
    totalOverallQuestions > 0 ? Math.round((totalOverallCorrect / totalOverallQuestions) * 100) : 0;

  // Allocate the practice estimate across parts while preserving its rounded total.
  const { partPoints75, finalTotal75 } = useMemo(() => {
    const count = parsedPartScores.reduce((sum, part) => sum + part.total, 0);
    const ex = parsedPartScores.map(
      (p) => (p.correct / (count || 1)) * 75
    );
    const total = Math.round(ex.reduce((a, b) => a + b, 0));
    const f = ex.map(Math.floor);
    let r = total - f.reduce((a, b) => a + b, 0);

    ex.map((v, i) => [v - f[i], i] as [number, number])
      .sort((a, b) => b[0] - a[0])
      .forEach(([, i]) => {
        if (r > 0) {
          f[i]++;
          r--;
        }
      });

    return { partPoints75: f, finalTotal75: total };
  }, [parsedPartScores]);

  // 3. Animation State per part
  interface PartAnimState {
    revealedCount: number;
    revealedCorrect: number;
    revealedWrong: number;
    revealedPercent: number;
    isActive: boolean;
  }

  const [partStates, setPartStates] = useState<PartAnimState[]>(() =>
    parsedPartScores.map(() => ({
      revealedCount: 0,
      revealedCorrect: 0,
      revealedWrong: 0,
      revealedPercent: 0,
      isActive: false,
    }))
  );

  // Speedometer needle and readout state
  const [needleVal, setNeedleVal] = useState(0);
  const [smoothedVal, setSmoothedVal] = useState(0);
  const [displayCorrect, setDisplayCorrect] = useState(0);
  const [displayPercent, setDisplayPercent] = useState(0);
  const [dialCardPulse, setDialCardPulse] = useState(false);
  const [isStarPop, setIsStarPop] = useState(false);
  const [isSequenceRunning, setIsSequenceRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // 4. Confetti Canvas Particle Engine from tarozi-v4.html
  const particlesRef = useRef<Particle[]>([]);
  const isLoopRunningRef = useRef(false);

  const burst = useCallback((x: number, y: number, isZero: boolean = false) => {
    const cols = ["#ff5722", "#ffd84d", "#b6ef88", "#a8d9ff", "#d9c3ff", "#ff9a90"];
    const count = isZero ? 16 : 46;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (isZero ? 3 : 4) + Math.random() * (isZero ? 4 : 7);
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isZero ? 2 : 3.5),
        r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.45,
        life: 1,
        c: isZero ? "#e0301e" : cols[i % 6],
        k: isZero ? 0 : i % 3 ? 1 : 2,
        z: isZero ? 16 + Math.random() * 12 : 6 + Math.random() * 6,
      });
    }

    if (!isLoopRunningRef.current && canvasRef.current) {
      isLoopRunningRef.current = true;
      const cv = canvasRef.current;
      const cc = cv.getContext("2d");
      if (!cc) return;

      const loop = () => {
        cc.clearRect(0, 0, window.innerWidth, window.innerHeight);
        particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

        particlesRef.current.forEach((p) => {
          p.vy += 0.24;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.r += p.vr;
          p.life -= 0.013;

          cc.save();
          cc.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
          cc.translate(p.x, p.y);
          cc.rotate(p.r);

          if (p.k === 0) {
            cc.fillStyle = p.c;
            cc.font = `900 ${p.z}px Arial,sans-serif`;
            cc.textAlign = "center";
            cc.textBaseline = "middle";
            cc.fillText("✕", 0, 0);
          } else {
            cc.fillStyle = p.c;
            cc.strokeStyle = "#1a1a1a";
            cc.lineWidth = 1.5;
            cc.beginPath();
            if (p.k === 1) {
              cc.rect(-p.z / 2, -p.z / 3, p.z, p.z * 0.66);
            } else {
              cc.arc(0, 0, p.z / 2.2, 0, 6.29);
            }
            cc.fill();
            cc.stroke();
          }
          cc.restore();
        });

        if (particlesRef.current.length > 0) {
          requestAnimationFrame(loop);
        } else {
          isLoopRunningRef.current = false;
          cc.clearRect(0, 0, window.innerWidth, window.innerHeight);
        }
      };

      requestAnimationFrame(loop);
    }
  }, []);

  // Window resize for full-viewport canvas
  useEffect(() => {
    const fitCanvas = () => {
      if (!canvasRef.current) return;
      const cv = canvasRef.current;
      const dpr = window.devicePixelRatio || 1;
      cv.width = window.innerWidth * dpr;
      cv.height = window.innerHeight * dpr;
      const ctx = cv.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    fitCanvas();
    window.addEventListener("resize", fitCanvas);
    return () => window.removeEventListener("resize", fitCanvas);
  }, []);

  // 5. Spring Physics Loop for Speedometer Needle from tarozi-v4.html
  useEffect(() => {
    let animId: number;
    let last = performance.now();
    let val = 0;
    let pv = 0;
    let sv = 0;
    const K = 70;
    const C = 11.7;

    function frame(now: number) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;

      // 3 iterations for robust Runge-Kutta style integration
      for (let s = 0; s < 3; s++) {
        const h = dt / 3;
        pv += (K * (targetScoreRef.current - val) - C * pv) * h;
        val += pv * h;
      }
      sv += (targetScoreRef.current - sv) * (1 - Math.exp(-dt / 0.2));
      if (Math.abs(targetScoreRef.current - sv) < 0.01) sv = targetScoreRef.current;
      if (Math.abs(targetScoreRef.current - val) < 0.003 && Math.abs(pv) < 0.01) {
        val = targetScoreRef.current;
        pv = 0;
      }

      setNeedleVal(val);
      setSmoothedVal(sv);

      animId = requestAnimationFrame(frame);
    }

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Helper sleep
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // 6. Flying Blob Physics: Part Card -> Dial Hub
  const flyBlob = useCallback((partIndex: number, pts: number): Promise<void> => {
    return new Promise((resolve) => {
      const cardEl = partCardRefs.current[partIndex];
      const hubEl = hubCircleRef.current;
      if (!cardEl || !hubEl) {
        resolve();
        return;
      }

      const r = cardEl.getBoundingClientRect();
      const sx = r.left + r.width / 2;
      const sy = r.top + r.height / 2 - 26;

      const hubRect = hubEl.getBoundingClientRect();
      const hx = hubRect.left + hubRect.width / 2;
      const hy = hubRect.top + hubRect.height / 2;

      const weight = PART_WEIGHTS[partIndex] || 1;
      const d = Math.round(46 + (weight - 1) * 30);

      const b = document.createElement("div");
      b.className = "blob";
      b.style.width = `${d}px`;
      b.style.height = `${d}px`;
      b.style.background = pts > 0 ? PART_BLOB_COLORS[partIndex] : "var(--paper-r, #ff8f85)";
      b.style.fontSize = `${13 + d / 9}px`;
      b.textContent = pts > 0 ? `+${pts}` : "0";
      document.body.appendChild(b);

      const T1 = 280;
      const T2 = 120;
      const T3 = 680;
      const t0 = performance.now();

      const put = (x: number, y: number, s: number, rot: number) => {
        b.style.transform = `translate(${x - d / 2}px, ${y - d / 2}px) rotate(${rot}deg) scale(${s})`;
      };

      function step(now: number) {
        const t = now - t0;
        if (t < T1) {
          // Easing backOut
          const u = t / T1;
          const e = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
          put(sx, sy + 26 - 26 * e, 0.15 + 0.85 * e, 0);
        } else if (t < T1 + T2) {
          // Sine anticipation wobble
          const u = (t - T1) / T2;
          const w = Math.sin(u * Math.PI);
          put(sx, sy - 6 * w, 1 + 0.05 * w, -6 * w);
        } else {
          // Bezier curve trajectory
          const u = Math.min(1, (t - T1 - T2) / T3);
          const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const v = 1 - e;
          const cx = (sx + hx) / 2;
          const cy = Math.min(sy, hy) - 110;
          const curX = v * v * sx + 2 * v * e * cx + e * e * hx;
          const curY = v * v * sy + 2 * v * e * cy + e * e * hy;
          const curS = u < 0.75 ? 1 : 1 - ((u - 0.75) / 0.25) * 0.7;
          put(curX, curY, curS, e * 200);

          if (u >= 1) {
            b.remove();
            resolve();
            return;
          }
        }
        requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    });
  }, []);

  // 7. Full Animation Sequence
  const runSequence = useCallback(
    async (immediate: boolean = false) => {
      const runId = ++runIdRef.current;
      animRunningRef.current = true;
      setIsSequenceRunning(true);
      setIsCompleted(false);

      if (immediate) {
        // Instantly complete without delays
        targetScoreRef.current = finalTotal75;
        setDisplayCorrect(totalOverallCorrect);
        setDisplayPercent(finalPercentage);
        setPartStates(
          parsedPartScores.map((p) => ({
            revealedCount: p.total,
            revealedCorrect: p.correct,
            revealedWrong: p.total - p.correct,
            revealedPercent: p.percent,
            isActive: false,
          }))
        );
        setIsCompleted(true);
        setIsSequenceRunning(false);
        animRunningRef.current = false;
        return;
      }

      // Reset states
      targetScoreRef.current = 0;
      setDisplayCorrect(0);
      setDisplayPercent(0);
      setPartStates(
        parsedPartScores.map(() => ({
          revealedCount: 0,
          revealedCorrect: 0,
          revealedWrong: 0,
          revealedPercent: 0,
          isActive: false,
        }))
      );

      await sleep(350);
      if (runId !== runIdRef.current) return;

      let runningCorrect = 0;

      // Sequential evaluation of each part (0 to 4)
      for (let i = 0; i < parsedPartScores.length; i++) {
        if (runId !== runIdRef.current) return;
        const p = parsedPartScores[i];
        const pts = partPoints75[i];

        // 1. Activate current card
        setPartStates((prev) =>
          prev.map((st, idx) => ({
            ...st,
            isActive: idx === i,
          }))
        );

        await sleep(100);
        if (runId !== runIdRef.current) return;

        // 2. Reveal dots sequentially with pop effect
        let curPartCorrect = 0;
        for (let j = 0; j < p.questionResults.length; j++) {
          if (runId !== runIdRef.current) return;
          if (p.questionResults[j].isCorrect) curPartCorrect++;
          const curWrong = j + 1 - curPartCorrect;
          const curPct = Math.round((curPartCorrect / p.total) * 100);

          setPartStates((prev) =>
            prev.map((st, idx) =>
              idx === i
                ? {
                    ...st,
                    revealedCount: j + 1,
                    revealedCorrect: curPartCorrect,
                    revealedWrong: curWrong,
                    revealedPercent: curPct,
                  }
                : st
            )
          );

          await sleep(40);
        }

        await sleep(90);
        if (runId !== runIdRef.current) return;

        // 3. Launch flying blob from card to speedometer hub
        await flyBlob(i, pts);
        if (runId !== runIdRef.current) return;

        // 4. Blob impacts hub: particles explode, target increments, needle springs
        if (hubCircleRef.current) {
          const rect = hubCircleRef.current.getBoundingClientRect();
          burst(rect.left + rect.width / 2, rect.top + rect.height / 2, pts === 0);
        }

        targetScoreRef.current += pts;
        runningCorrect += p.correct;
        setDisplayCorrect(runningCorrect);
        setDisplayPercent(
          Math.round((runningCorrect / Math.max(1, totalOverallQuestions)) * 100)
        );

        // Tactile dial pulse
        setDialCardPulse(true);
        setTimeout(() => setDialCardPulse(false), 460);

        // De-activate card
        setPartStates((prev) =>
          prev.map((st, idx) => (idx === i ? { ...st, isActive: false } : st))
        );

        await sleep(160);
      }

      // 5. Celebration on finish
      if (finalTotal75 >= 51 && hubCircleRef.current) {
        const rect = hubCircleRef.current.getBoundingClientRect();
        burst(rect.left + rect.width / 2, rect.top + rect.height / 2, false);
        setTimeout(() => {
          if (hubCircleRef.current) {
            const r2 = hubCircleRef.current.getBoundingClientRect();
            burst(r2.left + r2.width / 2, r2.top + r2.height / 2, false);
          }
        }, 260);
      }

      setIsStarPop(true);
      setTimeout(() => setIsStarPop(false), 800);
      setIsCompleted(true);
      setIsSequenceRunning(false);
      animRunningRef.current = false;
    },
    [
      burst,
      finalPercentage,
      finalTotal75,
      flyBlob,
      parsedPartScores,
      partPoints75,
      totalOverallQuestions,
    ]
  );

  // Auto-run on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      runSequence(false);
    }, 150);
    return () => {
      clearTimeout(timer);
      runIdRef.current++;
    };
  }, [runSequence]);

  useEffect(() => () => clearTimeout(recordTimerRef.current), []);

  // Save result once
  useEffect(() => {
    if (!skipSave && !hasSavedRef.current && totalOverallQuestions > 0) {
      hasSavedRef.current = true;
      const isRecord = isNewPersonalRecord(testType, finalTotal75, attemptId);
      saveTestResult({
        id: attemptId,
        rating75: finalTotal75,
        cefrLevel: multilevelBand(finalTotal75),
        testType,
        title: testType === "listening" ? "CEFR Listening Mock Test" : "CEFR Reading Mock Test",
        score: totalOverallCorrect,
        total: totalOverallQuestions,
        percentage: finalPercentage,
        timeSpentSeconds,
        details: {
          breakdown: parsedPartScores.map((ps) => ({
            partNumber: ps.partNumber,
            title: ps.title,
            correct: ps.correct,
            total: ps.total,
          })),
        },
      });
      if (isRecord) {
        recordTimerRef.current = setTimeout(() => setShowRecordModal(true), 700);
      }
    }
  }, [
    finalPercentage,
    totalOverallCorrect,
    totalOverallQuestions,
    timeSpentSeconds,
    parsedPartScores,
  ]);

  // Level determination based on smoothed score out of 75
  const currentLevel = multilevelBand(Math.round(smoothedVal));
  const currentZone =
    smoothedVal < 38 ? 0 : smoothedVal < 51 ? 1 : smoothedVal < 65 ? 2 : 3;
  const currentZoneColor = ZC_HEX[currentZone];

  // Strongest and weakest parts for advice tip
  const bestPart = useMemo(
    () => [...parsedPartScores].sort((a, b) => b.percent - a.percent)[0],
    [parsedPartScores]
  );
  const weakestPart = useMemo(
    () => [...parsedPartScores].sort((a, b) => a.percent - b.percent)[0],
    [parsedPartScores]
  );

  return (
    <div className="fixed inset-0 z-50 w-full h-screen overflow-hidden bg-[var(--paper)] p-[6px] sm:p-3 flex flex-col items-center justify-center select-none">
      {/* Particle Canvas */}
      <canvas
        ref={canvasRef}
        id="cf"
        className="fixed inset-0 pointer-events-none z-[90] w-full h-full"
      />

      {/* Embedded High-Fidelity Second.html & Tarozi-v4 CSS */}
      <style>{`
        .card2 {
          background: var(--paper-soft, #f5f2e4);
          border: 3px solid var(--paper-ink, #1a1a1a);
          border-radius: 17px 25px 16px 23px / 25px 16px 24px 17px;
          box-shadow: 4px 4px 0 var(--paper-ink, #1a1a1a);
          padding: 16px 18px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          transition: transform .25s cubic-bezier(.175,.885,.32,1.275);
        }
        .pc {
          background: var(--paper-soft, #f5f2e4);
          border: 3px solid var(--paper-ink, #1a1a1a);
          border-radius: 17px 25px 16px 23px / 25px 16px 24px 17px;
          box-shadow: 4px 4px 0 var(--paper-ink, #1a1a1a);
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 11px;
          min-width: 0;
          transition: transform .3s cubic-bezier(.175,.885,.32,1.275), background .25s, box-shadow .25s;
        }
        .pc.act {
          transform: translateY(-4px) rotate(-.6deg);
          background: var(--paper-y, #ffd84d);
          color: var(--paper-ink, #1a1a1a);
          box-shadow: 6px 6px 0 var(--paper-o, #ff5722);
        }
        .pill {
          display: inline-flex;
          gap: 6px;
          align-items: center;
          background: var(--paper-y, #ffd84d);
          color: var(--paper-ink, #1a1a1a);
          border: 2.5px solid var(--paper-ink, #1a1a1a);
          border-radius: 16px 10px 14px 9px / 10px 15px 9px 14px;
          padding: 3px 11px;
          font-weight: 900;
          font-size: 14px;
          box-shadow: 2px 2px 0 var(--paper-ink, #1a1a1a);
          white-space: nowrap;
        }
        .tt {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-weight: 800;
          font-size: 15px;
        }
        .pp {
          border: 2.5px solid var(--paper-ink, #1a1a1a);
          border-radius: 16px 10px 14px 9px / 10px 15px 9px 14px;
          padding: 2px 11px;
          font-weight: 900;
          font-size: 13px;
          color: var(--paper-ink, #1a1a1a);
          box-shadow: 2px 2px 0 var(--paper-ink, #1a1a1a);
          transition: background .3s;
        }
        .pp.r { background: var(--paper-r, #ff8f85); }
        .pp.y { background: var(--paper-y, #ffd84d); }
        .pp.g { background: var(--paper-g, #b6ef88); }
        .dr {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .dots {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          align-items: center;
        }
        .d {
          width: 20px;
          height: 20px;
          border-radius: 54% 46% 42% 58% / 46% 56% 44% 54%;
          border: 3px solid var(--paper-mut, #706f64);
          background: transparent;
          opacity: .55;
          transition: transform .25s cubic-bezier(.175,.885,.32,1.275), background .25s, border-color .25s;
        }
        .d:nth-child(even) {
          border-radius: 44% 56% 55% 45% / 56% 42% 58% 44%;
        }
        .d.f {
          border-color: #c4271a;
          opacity: 1;
          animation: bp .3s cubic-bezier(.175,.885,.32,1.275) both;
        }
        .d.t {
          border-color: var(--paper-ink, #1a1a1a);
          background: var(--paper-g, #b6ef88);
          opacity: 1;
          animation: bp .3s cubic-bezier(.175,.885,.32,1.275) both;
        }
        .ct {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          font-size: 13px;
          font-weight: 800;
          flex-wrap: wrap;
          align-items: center;
        }
        .ct .ok { color: #1d7a2f; }
        .ct .no { color: #c4271a; }
        .ct .fr { color: var(--paper-mut, #706f64); }
        .pulse {
          animation: pls .45s cubic-bezier(.175,.885,.32,1.275);
        }
        @keyframes pls {
          0% { transform: scale(1); }
          40% { transform: scale(1.035) rotate(.4deg); }
          100% { transform: none; }
        }
        .blob {
          position: fixed;
          left: 0;
          top: 0;
          z-index: 70;
          display: grid;
          place-items: center;
          border: 3px solid #1a1a1a;
          border-radius: 45% 55% 50% 50%/55% 45% 55% 45%;
          box-shadow: 3px 3px 0 #1a1a1a;
          font-weight: 1000;
          color: #1a1a1a;
          pointer-events: none;
          will-change: transform;
          animation: mor .8s ease-in-out infinite alternate;
        }
        @keyframes mor {
          0% { border-radius: 42% 58% 53% 47%/55% 40% 60% 45%; }
          50% { border-radius: 58% 42% 40% 60%/42% 58% 42% 58%; }
          100% { border-radius: 47% 53% 60% 40%/60% 47% 53% 40%; }
        }
        @keyframes bp {
          from { transform: scale(0); }
          to { transform: none; }
        }
        .star-pop {
          animation: bp .5s cubic-bezier(.175,.885,.32,1.275);
        }
      `}</style>

      {/* Main Container conforming strictly to ANTI-DESERT RULE & 1520px maxWidth (No Scroll) */}
      <div className="w-full max-w-[1520px] h-full min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* =========================================================================
            LEFT COLUMN: ASOSIY NATIJA VA YANGILANGAN PART CARDLAR (BLOB & HAND-DRAWN)
            ========================================================================= */}
        <div
          className="lg:col-span-7 paper-box p-4 sm:p-5 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-3 h-full min-h-0 overflow-hidden"
          style={{ borderRadius: "var(--w1)" }}
        >
          {/* Top Header: Blob Hero Icon + Title + Replay Control */}
          <div className="flex items-center justify-between gap-3 flex-wrap border-b-[2.5px] border-dashed border-[var(--paper-ink)]/20 pb-4">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="paper-icon-blob shrink-0"
                style={{
                  width: "58px",
                  height: "58px",
                  background: "var(--paper-y)",
                  borderWidth: "3px",
                  boxShadow: "3px 3px 0 var(--paper-ink)",
                }}
              >
                <BilimIcon name="trophy" size={30} />
              </div>
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-black uppercase tracking-wider text-[var(--paper-o)]">
                  {testType === "listening"
                    ? "CEFR Listening Mock Natijalari"
                    : "CEFR Reading Mock Natijalari"}
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] tracking-tight leading-tight m-0">
                    Mashq natijasi · taxminiy 75 ballik shkala
                  </h1>
                  <span className={`inline-block ${isStarPop ? "star-pop" : ""}`}>
                    <BilimIcon name="star" size={28} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Overall Score Summary Row */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-base sm:text-lg font-bold text-[var(--paper-mut)] m-0 flex items-center gap-2 flex-wrap">
              <span>Umumiy natijangiz:</span>
              <b className="text-[var(--paper-ink)] text-xl sm:text-2xl font-black">
                {displayCorrect} / {totalOverallQuestions}
              </b>
              <span>ta to'g'ri</span>
              <span className="text-[var(--paper-o)] font-black text-lg sm:text-xl">
                ({displayPercent}%)
              </span>
            </p>

            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-[var(--paper-mut)]">
                {new Date().toLocaleDateString("uz-UZ")}
              </span>
              <div className="badge bo font-black text-xs sm:text-sm px-3 py-1 flex items-center gap-1.5 shadow-[2px_2px_0_var(--paper-ink)]">
                <BilimIcon name="crown" size={16} />
                <span>{currentLevel} Daraja</span>
              </div>
            </div>
          </div>

          {/* Section Header: Bo'limlar bo'yicha tahlil */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide text-[var(--paper-o)] m-0">
                Bo'limlar bo'yicha tahlil:
              </h2>
              <span className="text-sm font-black text-[var(--paper-mut)]">
                {parsedPartScores.length} ta bo'lim
              </span>
            </div>

            {/* Part Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {parsedPartScores.map((score, sIdx) => {
                const st = partStates[sIdx];
                const pct = isCompleted ? score.percent : st.revealedPercent;
                const corr = isCompleted ? score.correct : st.revealedCorrect;
                const wrong = isCompleted ? score.total - score.correct : st.revealedWrong;

                const isPerfect = pct === 100 && score.total > 0;
                const displayPct = pct;
                const displayCorr = corr;
                const displayWrong = wrong;

                return (
                  <div
                    key={score.partNumber}
                    ref={(el) => {
                      partCardRefs.current[sIdx] = el;
                    }}
                    className={`pc relative overflow-hidden ${
                      st.isActive ? "act" : ""
                    } ${
                      isPerfect
                        ? "ring-2 ring-amber-500/70 shadow-[5px_5px_0_var(--paper-ink)]"
                        : ""
                    }`}
                    style={{ borderRadius: sIdx % 2 === 0 ? "var(--w1)" : "var(--w2)" }}
                  >
                    {/* Cel-shaded WebGL Fire Animation when Part is 100% */}
                    {isPerfect && (
                      <ShaderAnimeFire
                        speed={0.6}
                        intensity={1}
                        height={0.45}
                        interactive={false}
                        dither
                        pixelSize={1}
                        transparent
                        className="opacity-80 z-0 pointer-events-none"
                      />
                    )}

                    <div className="relative z-10 flex flex-col gap-3 w-full pointer-events-none">
                      {/* Top Row: Part Badge + Title + Percentage */}
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="badge by font-black text-xs px-2.5 py-0.5 shadow-[1.5px_1.5px_0_var(--paper-ink)] shrink-0">
                            Part {score.partNumber}
                          </span>
                          <span className="tt text-sm sm:text-base font-black text-[var(--paper-ink)]" title={score.title}>
                            {score.title}
                          </span>
                        </div>
                        <span
                          className={`text-base sm:text-lg font-black shrink-0 ${
                            displayPct < 40
                              ? "text-[#c4271a]"
                              : displayPct < 70
                              ? "text-[#b45309]"
                              : "text-[#1d7a2f]"
                          }`}
                        >
                          {displayPct}%
                        </span>
                      </div>

                      {/* Second Row: Question Blob Dots & Difficulty Text */}
                      <div className="dr">
                        <div className="dots">
                          {score.questionResults.map((q, qIdx) => {
                            const totalDots = score.questionResults.length;
                            const hue =
                              totalDots > 1 ? Math.round((qIdx / (totalDots - 1)) * 110) : 110;
                            const dotColor = `hsl(${hue}, 86%, 72%)`;
                            const isRevealed =
                              isCompleted || st.revealedCount > qIdx || isPerfect;
                            if (!isRevealed) {
                              return (
                                <i
                                  key={q.id || qIdx}
                                  className="d"
                                  style={{ background: dotColor, opacity: 0.45 }}
                                />
                              );
                            }
                            const isQCorrect = isPerfect ? true : q.isCorrect;
                            return (
                              <i
                                key={q.id || qIdx}
                                className={`d ${isQCorrect ? "t" : "f"}`}
                                style={{
                                  background: dotColor,
                                  borderColor: isQCorrect
                                    ? "var(--paper-ink, #1a1a1a)"
                                    : "#c4271a",
                                }}
                                title={
                                  isQCorrect
                                    ? `Savol ${qIdx + 1}: To'g'ri`
                                    : `Savol ${qIdx + 1}: Xato`
                                }
                              />
                            );
                          })}
                        </div>

                        <span className="text-xs sm:text-sm font-black text-[var(--paper-mut)] whitespace-nowrap">
                          {score.difficulty}
                        </span>
                      </div>

                      {/* Third Row: Correct/Wrong Counts (Clean Bold Text) */}
                      <div className="ct text-sm sm:text-[15px]">
                        <span className="ok font-black text-[#1d7a2f]">
                          <b>{displayCorr}</b> to'g'ri
                        </span>

                        <span className="no font-black text-[#c4271a]">
                          <b>{displayWrong}</b> xato
                        </span>

                        <span className="fr font-black text-[var(--paper-mut)]">
                          {displayCorr}/{score.total}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <section className="paper-box p-4 space-y-2">
            <h2 className="text-xl font-black">AI tahlili</h2>
            <p>To‘g‘ri javoblar kalit bilan tekshirildi. 75 ballik taxmin uchun savollar teng og‘irlikda hisoblandi.</p>
            {review && <p role="status">{review}</p>}
            {reviewError && <p role="alert">AI javobi kelmadi. Qayta urinib ko‘ring.</p>}
            {!review && <button className="btn blue" disabled={reviewBusy} onClick={reviewAnswers}>{reviewBusy ? "Tekshirilmoqda…" : "Javoblarni AI bilan tahlil qilish"}</button>}
          </section>
          {onReviewQuestion && parts.every((part): part is ReadingPart => "taskType" in part) && (
            <div className="pt-1">
              <AICoachingCards
                parts={parts}
                answers={answers}
                onReviewQuestion={onReviewQuestion}
              />
            </div>
          )}

          {/* Action Buttons using consistent page .btn styling */}
          <div className="pt-3 border-t-2 border-dashed border-[var(--paper-ink)]/20 flex flex-wrap items-center justify-between gap-3">
            {onReview && (
              <button
                type="button"
                onClick={onReview}
                className="btn yellow font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
                style={{
                  borderRadius: "var(--w1)",
                  fontSize: "16px",
                  padding: "10px 16px",
                  gap: "8px",
                }}
              >
                <BilimIcon name="pencil" size={21} />
                <span>Javoblarni ko'rib chiqish</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="btn out font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
              style={{
                borderRadius: "var(--w2)",
                fontSize: "16px",
                padding: "10px 16px",
                gap: "8px",
              }}
            >
              <BilimIcon name="home" size={21} />
              <span>Bosh sahifaga qaytish</span>
            </button>
          </div>
        </div>

        {/* =========================================================================
            RIGHT COLUMN: BALL SPIDOMETRI
            ========================================================================= */}
        <aside
          className="lg:col-span-5 paper-box p-4 sm:p-5 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-3 h-full min-h-0 overflow-hidden"
          style={{ borderRadius: "var(--w2)" }}
        >
          {/* Section Header: Ball spidometri */}
          <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-dashed border-[var(--paper-ink)]/20 pb-3">
            <h2 className="text-xl sm:text-2xl font-black text-[var(--paper-ink)] m-0 tracking-tight flex items-center gap-2.5">
              <BilimIcon name="bar" size={26} />
              <span>Ball spidometri</span>
            </h2>
          </div>

          {/* CARD 1: THE SVG SPEEDOMETER */}
          <div
            id="dialcard"
            className={`card2 flex-1 flex items-center justify-center ${dialCardPulse ? "pulse" : ""}`}
            style={{ borderRadius: "var(--w1)" }}
          >
            <svg
              className="dl block w-full max-w-[430px] mx-auto overflow-visible select-none"
              viewBox="0 0 400 336"
              aria-hidden="true"
            >
              {/* Outer black stroke arcs for border thickness */}
              {ZV.map(([a, b], idx) => (
                <path
                  key={`border-${idx}`}
                  d={arc(a, b, R)}
                  style={{
                    fill: "none",
                    stroke: "var(--paper-ink, #1a1a1a)",
                    strokeWidth: 34,
                  }}
                />
              ))}

              {/* Inner colored zone arcs */}
              {ZV.map(([a, b, color], idx) => (
                <path
                  key={`zone-${idx}`}
                  d={arc(a, b, R)}
                  style={{ fill: "none", stroke: color, strokeWidth: 27 }}
                />
              ))}

              {/* Zone divider lines at 38, 51, 65 */}
              {[38, 51, 65].map((v) => {
                const p = pnt(v, R - 17);
                const q = pnt(v, R + 17);
                return (
                  <line
                    key={`div-${v}`}
                    x1={p[0]}
                    y1={p[1]}
                    x2={q[0]}
                    y2={q[1]}
                    style={{ stroke: "var(--paper-ink, #1a1a1a)", strokeWidth: 3 }}
                  />
                );
              })}

              {/* Minor scale tick marks every 5 units */}
              {Array.from({ length: 16 }, (_, i) => i * 5).map((v) => {
                const p = pnt(v, R + 21);
                const q = pnt(v, R + 27);
                return (
                  <line
                    key={`tick-${v}`}
                    x1={p[0]}
                    y1={p[1]}
                    x2={q[0]}
                    y2={q[1]}
                    style={{
                      stroke: "var(--paper-mut, #706f64)",
                      strokeWidth: 2.5,
                      strokeLinecap: "round",
                    }}
                  />
                );
              })}

              {/* Zone label texts inside arcs (A1-A2, B1, B2, C1) */}
              {ZV.map(([a, b, , name], idx) => {
                const mid = (a + b) / 2;
                const p = pnt(mid, R);
                const angle = 90 - (210 - (mid / 75) * 240);
                return (
                  <text
                    key={`name-${idx}`}
                    x={p[0]}
                    y={p[1]}
                    dy=".35em"
                    textAnchor="middle"
                    transform={`rotate(${angle}, ${p[0]}, ${p[1]})`}
                    style={{
                      font: "1000 12px ui-rounded, 'Trebuchet MS', Arial, sans-serif",
                      fill: "var(--paper-ink, #1a1a1a)",
                    }}
                  >
                    {name}
                  </text>
                );
              })}

              {/* Scale perimeter numbers: 0, 38, 51, 65, 75 */}
              {[0, 38, 51, 65, 75].map((v) => {
                const p = pnt(v, R + 42);
                return (
                  <text
                    key={`num-${v}`}
                    x={p[0]}
                    y={p[1]}
                    dy=".35em"
                    textAnchor="middle"
                    style={{
                      font: "900 15px ui-rounded, 'Trebuchet MS', Arial, sans-serif",
                      fill: "var(--paper-ink, #1a1a1a)",
                    }}
                  >
                    {v}
                  </text>
                );
              })}

              {/* The Needle pointer with physics-based spring rotation */}
              <g
                transform={`translate(${CX}, ${CY}) rotate(${
                  (Math.max(0, Math.min(75, needleVal)) / 75) * 240 - 210
                })`}
              >
                <polygon
                  points={`-16,-5 ${R - 24},0 -16,5`}
                  style={{
                    fill: "var(--paper-ink, #1a1a1a)",
                    stroke: "var(--paper-ink, #1a1a1a)",
                    strokeWidth: 2,
                    strokeLinejoin: "round",
                  }}
                />
              </g>

              {/* Center Hub */}
              <circle
                ref={hubCircleRef}
                cx={CX}
                cy={CY}
                r={15}
                style={{
                  fill: "var(--paper-o, #ff5722)",
                  stroke: "var(--paper-ink, #1a1a1a)",
                  strokeWidth: 3,
                }}
              />
              <circle
                cx={CX}
                cy={CY}
                r={4}
                style={{ fill: "var(--paper-ink, #1a1a1a)" }}
              />

              {/* Big Score Readout (e.g. 31 / 75) */}
              <text
                x={CX}
                y={292}
                textAnchor="middle"
                style={{
                  font: "1000 46px ui-rounded, 'Trebuchet MS', Arial, sans-serif",
                  fill: "var(--paper-ink, #1a1a1a)",
                }}
              >
                {Math.round(smoothedVal)}
                <tspan
                  style={{
                    font: "900 15px ui-rounded, 'Trebuchet MS', Arial, sans-serif",
                    fill: "var(--paper-mut, #706f64)",
                  }}
                >
                  {" "}
                  / 75
                </tspan>
              </text>

              {/* Level text (no pill badge) */}
              <text
                x={CX}
                y={322}
                textAnchor="middle"
                style={{
                  font: "1000 18px ui-rounded, 'Trebuchet MS', Arial, sans-serif",
                  fill: "var(--paper-o, #ff5722)",
                }}
              >
                {currentLevel} Daraja
              </text>
            </svg>
          </div>
        </aside>
      </div>

      <PersonalRecordModal
        open={showRecordModal}
        score={finalTotal75}
        maxScore={75}
        level={multilevelBand(finalTotal75)}
        userName={getActiveUser()?.fullName || "O'quvchi"}
        skillLabel={testType === "listening" ? "Listening" : "Reading"}
        onClose={() => setShowRecordModal(false)}
      />
    </div>
  );
}
