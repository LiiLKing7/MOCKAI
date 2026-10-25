import { useEffect, useRef, useState, useMemo } from "react";
import { ReadingPart, PART_ICON_MAP } from "@/data/reading-test-1";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { ViewState } from "../../App";
import { AICoachingCards } from "@/components/reading/ai-coaching-cards";
import { saveTestResult, getTestHistory, calculateCefrLevel } from "@/lib/storage";
import { ShaderAnimeFire } from "@/components/ui/shader-anime-fire";

interface ResultsSummaryProps {
  parts: ReadingPart[];
  answers: Record<string, string>;
  onNavigate: (view: ViewState) => void;
  onReview?: () => void;
  onReviewQuestion?: (partId: string, questionIndex: number) => void;
  timeSpentSeconds?: number;
  totalDurationSeconds?: number;
}

export function ResultsSummary({
  parts,
  answers,
  onNavigate,
  onReview,
  onReviewQuestion,
  timeSpentSeconds = 1260, // Default to ~21m if missing
  totalDurationSeconds = 2100, // 35 min
}: ResultsSummaryProps) {
  const hasSavedRef = useRef(false);
  const [animate, setAnimate] = useState(false);
  const [displayPercent, setDisplayPercent] = useState(0);
  const [displayCorrect, setDisplayCorrect] = useState(0);
  const [preview100Parts, setPreview100Parts] = useState<Record<number, boolean>>({});

  // 1. Calculate scores per part and overall
  let totalOverallQuestions = 0;
  let totalOverallCorrect = 0;

  const partScores = parts.map((part) => {
    let partTotal = 0;
    let partCorrect = 0;

    if (part.taskType === "short-text-mc") {
      partTotal = part.items.length;
      part.items.forEach((item) => {
        const userAnswer = answers[item.id]?.toLowerCase().trim() || "";
        const correctAnswer = item.correctAnswer.toLowerCase().trim();
        if (userAnswer === correctAnswer) partCorrect++;
      });
    } else {
      partTotal = part.questions.length;
      part.questions.forEach((q) => {
        const userAnswer = answers[q.id]?.toLowerCase().trim() || "";
        const correctAnswer = q.correctAnswer.toLowerCase().trim();
        if (userAnswer === correctAnswer) partCorrect++;
      });
    }

    totalOverallQuestions += partTotal;
    totalOverallCorrect += partCorrect;

    const percent = partTotal > 0 ? Math.round((partCorrect / partTotal) * 100) : 0;

    return {
      partNumber: part.partNumber,
      title: part.title,
      correct: partCorrect,
      total: partTotal,
      percent,
      iconName: PART_ICON_MAP[part.partNumber] || "book",
    };
  });

  const percentage =
    totalOverallQuestions > 0 ? Math.round((totalOverallCorrect / totalOverallQuestions) * 100) : 0;
  const cefrLevel = calculateCefrLevel(percentage);

  // 2. Fetch previous tests for comparisons
  const previousReadingTests = useMemo(() => {
    return getTestHistory().filter((t) => t.testType === "reading");
  }, []);
  const prevTest = previousReadingTests.length > 0 ? previousReadingTests[0] : null;

  // 3. Time analytics
  const spentMinutes = Math.floor(timeSpentSeconds / 60);
  const spentSeconds = timeSpentSeconds % 60;
  const timeFormatted = `${spentMinutes}:${spentSeconds.toString().padStart(2, "0")}`;
  const totalLimitMinutes = Math.floor(totalDurationSeconds / 60);
  const timeUsagePercentage = Math.min(
    100,
    Math.round((timeSpentSeconds / Math.max(1, totalDurationSeconds)) * 100)
  );
  const avgSecondsPerQ = Math.round(timeSpentSeconds / Math.max(1, totalOverallQuestions));

  // Time comparison calculation
  let timeDiffText = "";
  let isFaster = true;
  if (prevTest && typeof prevTest.timeSpentSeconds === "number") {
    const diff = prevTest.timeSpentSeconds - timeSpentSeconds;
    if (diff > 0) {
      const dm = Math.floor(diff / 60);
      const ds = diff % 60;
      timeDiffText = `Oldingisidan ${dm > 0 ? `${dm}m ` : ""}${ds}s tezroq ⚡`;
      isFaster = true;
    } else if (diff < 0) {
      const absDiff = Math.abs(diff);
      const dm = Math.floor(absDiff / 60);
      const ds = absDiff % 60;
      timeDiffText = `Oldingisidan ${dm > 0 ? `${dm}m ` : ""}${ds}s sekinroq ⏳`;
      isFaster = false;
    } else {
      timeDiffText = `Oldingi bilan bir xil vaqt ⏱️`;
      isFaster = true;
    }
  } else {
    const saved = totalDurationSeconds - timeSpentSeconds;
    if (saved > 0) {
      const sm = Math.floor(saved / 60);
      const ss = saved % 60;
      timeDiffText = `Vaqtdan ${sm > 0 ? `${sm}m ` : ""}${ss}s tejaldi ⚡`;
      isFaster = true;
    } else {
      timeDiffText = `Vaqt to'liq ishlatildi ⏱️`;
      isFaster = true;
    }
  }

  // Accuracy comparison calculation
  let accDiffText = "";
  let isAccImproved = true;
  if (prevTest) {
    const diff = percentage - prevTest.percentage;
    if (diff > 0) {
      accDiffText = `Oldingisidan +${diff}% yuqori 📈`;
      isAccImproved = true;
    } else if (diff < 0) {
      accDiffText = `Oldingisidan ${diff}% past 📉`;
      isAccImproved = false;
    } else {
      accDiffText = `Oldingi natija bilan teng ⚖️`;
      isAccImproved = true;
    }
  } else {
    accDiffText = `Birinchi sinov natijasi 🚀`;
    isAccImproved = true;
  }

  // Find strongest and weakest parts for smart insights
  const sortedParts = [...partScores].sort((a, b) => b.percent - a.percent);
  const bestPart = sortedParts[0];
  const weakestPart = sortedParts[sortedParts.length - 1];

  // 4. Mount animation
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimate(true);
    }, 60);
    return () => clearTimeout(timer);
  }, []);

  // Number counting animation
  useEffect(() => {
    if (!animate) return;
    let startPercent = 0;
    const stepP = Math.max(1, Math.ceil(percentage / 30));
    const intervalP = setInterval(() => {
      startPercent += stepP;
      if (startPercent >= percentage) {
        setDisplayPercent(percentage);
        clearInterval(intervalP);
      } else {
        setDisplayPercent(startPercent);
      }
    }, 28);

    let startCorrect = 0;
    const stepC = Math.max(1, Math.ceil(totalOverallCorrect / 25));
    const intervalC = setInterval(() => {
      startCorrect += stepC;
      if (startCorrect >= totalOverallCorrect) {
        setDisplayCorrect(totalOverallCorrect);
        clearInterval(intervalC);
      } else {
        setDisplayCorrect(startCorrect);
      }
    }, 35);

    return () => {
      clearInterval(intervalP);
      clearInterval(intervalC);
    };
  }, [animate, percentage, totalOverallCorrect]);

  // 5. Save test result once
  useEffect(() => {
    if (!hasSavedRef.current && totalOverallQuestions > 0) {
      hasSavedRef.current = true;
      saveTestResult({
        testType: "reading",
        title: "CEFR Reading Mock Test",
        score: totalOverallCorrect,
        total: totalOverallQuestions,
        percentage,
        timeSpentSeconds,
        details: {
          breakdown: partScores.map((ps) => ({
            partNumber: ps.partNumber,
            title: ps.title,
            correct: ps.correct,
            total: ps.total,
          })),
        },
      });
    }
  }, [percentage, totalOverallCorrect, totalOverallQuestions, timeSpentSeconds, partScores]);

  return (
    <div className="fixed inset-0 z-50 w-full h-full overflow-x-hidden overflow-y-auto bg-[var(--paper)] py-4 sm:py-6 md:py-8 px-3 sm:px-5 lg:px-6 flex flex-col items-center justify-start select-none">
      <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start pb-6">
        
        {/* =========================================================================
            LEFT COLUMN: ASOSIY NATIJA VA BO'LIMLAR TAHLILI (AUTHENTIC SECOND.HTML)
            ========================================================================= */}
        <div className="lg:col-span-7 paper-box p-4 sm:p-6 md:p-7 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] rounded-[22px] animate-scale-in space-y-4 sm:space-y-5">
          
          {/* Top Header: Badges & Statistics Chips */}
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="badge by font-black text-xs sm:text-sm px-3 py-1.5 flex items-center gap-2 shadow-[2px_2px_0_var(--paper-ink)]">
                <BilimIcon name="trophy" size={17} />
                <span>CEFR Reading Mock Natijalari</span>
              </span>
              <span className="badge bg font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
                <BilimIcon name="bolt" size={13} />
                <span>+120 XP</span>
              </span>
              <span className="badge br font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
                <BilimIcon name="heart" size={13} />
                <span>To'liq jon</span>
              </span>
            </div>

            <span className="badge bp font-black text-xs px-2.5 py-1 flex items-center gap-1.5 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
              <BilimIcon name="clock" size={13} />
              <span>{new Date().toLocaleDateString("uz-UZ")}</span>
            </span>
          </div>

          {/* Title and Overall Score banner */}
          <div className="space-y-1.5 pt-0.5 border-b-2.5 border-dashed border-[var(--paper-ink)]/20 pb-4">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--paper-ink)] tracking-tight leading-tight m-0">
                Test Muvaffaqiyatli Yakunlandi!
              </h1>
              <BilimIcon name="star" size={24} />
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap pt-0.5">
              <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] m-0 flex items-center gap-1.5 flex-wrap">
                <BilimIcon name="quiz" size={18} />
                <span>Umumiy natijangiz:</span>
                <b className="text-[var(--paper-ink)] text-lg sm:text-xl font-black">
                  {displayCorrect} / {totalOverallQuestions}
                </b>
                <span>ta to'g'ri</span>
                <span className="text-[var(--paper-o)] font-black">({displayPercent}%)</span>
              </p>
              
              <div className="badge bo font-black text-xs sm:text-sm px-3 py-1 flex items-center gap-1.5 shadow-[2px_2px_0_var(--paper-ink)]">
                <BilimIcon name="crown" size={16} />
                <span>{cefrLevel} Daraja</span>
              </div>
            </div>
          </div>

          {/* Results by Part (Bo'limlar bo'yicha tahlil) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-black text-[var(--paper-ink)] flex items-center gap-2 m-0">
                <BilimIcon name="podium" size={20} />
                <span>Bo'limlar bo'yicha tahlil:</span>
              </h2>
              <span className="text-xs font-bold text-[var(--paper-mut)] flex items-center gap-1">
                <BilimIcon name="book" size={13} /> 5 ta bo'lim
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {partScores.map((score, sIdx) => {
                const isPerfect = score.percent === 100 || !!preview100Parts[score.partNumber];
                const displayPct = isPerfect ? 100 : score.percent;
                const displayCorr = isPerfect ? score.total : score.correct;
                const displayErr = isPerfect ? 0 : score.total - score.correct;
                const isGreat = displayPct >= 70;
                const isMedium = displayPct >= 40 && displayPct < 70;
                const badgeColor = isPerfect ? "bg-amber-300" : isGreat ? "bg" : isMedium ? "by" : "br";

                return (
                  <div
                    key={score.partNumber}
                    onClick={() => {
                      // Toggle 100% preview on click for quick testing
                      setPreview100Parts((prev) => ({
                        ...prev,
                        [score.partNumber]: !prev[score.partNumber],
                      }));
                    }}
                    title={
                      isPerfect
                        ? "100% Muvaffaqiyat! 🔥 (O'chirish uchun bosing)"
                        : "100% Fire animatsiyasini sinash uchun bosing"
                    }
                    className={`relative overflow-hidden p-3 sm:p-3.5 rounded-xl border-2 border-[var(--paper-ink)] bg-[var(--paper-soft)] shadow-[2px_2px_0_var(--paper-ink)] flex flex-col justify-between gap-2 hover:-translate-y-0.5 transition-all cursor-pointer ${
                      isPerfect
                        ? "ring-2 ring-amber-500/70 shadow-[3.5px_3.5px_0_var(--paper-ink)] border-[2.5px]"
                        : ""
                    }`}
                    style={{
                      borderRadius: sIdx % 2 === 0 ? "var(--w1)" : "var(--w2)",
                    }}
                  >
                    {/* Cel-shaded WebGL Fire Animation when Part is 100% */}
                    {isPerfect && (
                      <ShaderAnimeFire
                        speed={0.60}
                        intensity={1}
                        height={0.45}
                        interactive={false}
                        dither
                        pixelSize={1}
                        className="opacity-80 z-0"
                      />
                    )}

                    <div className="relative z-10 flex items-center justify-between gap-2 pointer-events-none">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="badge by font-black text-[11px] px-2 py-0.5 shrink-0 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
                          <BilimIcon name={score.iconName} size={13} />
                          <span>Part {score.partNumber}</span>
                        </span>
                        <span className="font-extrabold text-xs sm:text-sm text-[var(--paper-ink)] truncate" title={score.title}>
                          {score.title}
                        </span>
                      </div>

                      <span
                        className={`badge ${badgeColor} font-black text-xs px-2 py-0.5 shrink-0 shadow-[1.5px_1.5px_0_var(--paper-ink)] flex items-center gap-1 ${
                          isPerfect ? "bg-amber-300 text-stone-900 border-[1.5px] border-[var(--paper-ink)]" : ""
                        }`}
                      >
                        {isPerfect && <BilimIcon name="flame" size={13} />}
                        <span>{displayPct}%</span>
                      </span>
                    </div>

                    {/* Mini animated progress bar from 0 to actual */}
                    <div className="relative z-10 bar w-full h-2.5 bg-white border-2 border-[var(--paper-ink)] rounded-full overflow-hidden p-0.5 shadow-[1px_1px_0_var(--paper-ink)] pointer-events-none">
                      <i
                        className="block h-full rounded-full transition-all duration-1000"
                        style={{
                          width: animate ? `${displayPct}%` : "0%",
                          backgroundColor: isPerfect ? "var(--paper-o)" : isGreat ? "var(--paper-g)" : isMedium ? "var(--paper-y)" : "var(--paper-r)",
                        }}
                      />
                    </div>

                    <div className="relative z-10 flex items-center justify-between text-xs font-black pointer-events-none">
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-1 text-emerald-800" title="To'g'ri javoblar">
                          <BilimIcon name="check" size={15} />
                          <span>{displayCorr} to'g'ri</span>
                        </div>
                        <div className="flex items-center gap-1 text-rose-700" title="Noto'g'ri javoblar">
                          <BilimIcon name="close" size={15} />
                          <span>{displayErr} xato</span>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[var(--paper-mut)] flex items-center gap-1">
                        <BilimIcon name="quiz" size={12} />
                        <span>{displayCorr}/{score.total}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* AI Coaching Cards (if available) */}
          {onReviewQuestion && (
            <div className="pt-1">
              <AICoachingCards parts={parts} answers={answers} onReviewQuestion={onReviewQuestion} />
            </div>
          )}

          {/* Action Buttons using second.html .btn styling */}
          <div className="pt-3 border-t-2.5 border-dashed border-[var(--paper-ink)]/20 flex flex-col sm:flex-row items-center gap-3">
            {onReview && (
              <button
                type="button"
                onClick={onReview}
                className="btn gold font-black text-xs sm:text-sm px-5 py-3 shadow-[3px_3px_0_var(--paper-ink)] w-full sm:flex-1 flex items-center justify-center gap-2"
                style={{ borderRadius: "var(--w1)" }}
              >
                <BilimIcon name="pencil" size={17} />
                <span>Javoblarni ko'rib chiqish</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="btn out font-black text-xs sm:text-sm px-5 py-3 shadow-[3px_3px_0_var(--paper-ink)] w-full sm:flex-1 flex items-center justify-center gap-2"
              style={{ borderRadius: "var(--w2)" }}
            >
              <BilimIcon name="home" size={17} />
              <span>Bosh sahifaga qaytish</span>
            </button>
          </div>

        </div>

        {/* =========================================================================
            RIGHT COLUMN: YANGI SECTION (TEZLIK, VAQT, ANIKLIK & DIAGRAMMA TAHLILI)
            ========================================================================= */}
        <div
          className="lg:col-span-5 paper-box p-4 sm:p-6 md:p-7 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] rounded-[22px] animate-scale-in space-y-3.5 sm:space-y-4"
          style={{ animationDelay: "120ms" }}
        >
          {/* Section Header */}
          <div className="flex items-center justify-between gap-2 border-b-2.5 border-dashed border-[var(--paper-ink)]/20 pb-3">
            <div className="flex items-center gap-2">
              <BilimIcon name="bar" size={24} />
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[var(--paper-ink)] m-0 tracking-tight">
                  Tezlik & Aniqlik
                </h2>
                <p className="text-[11px] font-bold text-[var(--paper-mut)] m-0 mt-0.5">
                  Oldingi testlar bilan solishtirma tahlili
                </p>
              </div>
            </div>
            <span className="badge bo font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
              <BilimIcon name="flame" size={13} />
              <span>Tahlil</span>
            </span>
          </div>

          {/* CARD 1: SARFLANGAN VAQT VA TEZLIK TAHLILI */}
          <div
            className="p-3.5 sm:p-4 rounded-xl border-2 border-[var(--paper-ink)] bg-[var(--paper-soft)] shadow-[2.5px_2.5px_0_var(--paper-ink)] space-y-2.5"
            style={{ borderRadius: "var(--w1)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[var(--paper-mut)] uppercase tracking-wider flex items-center gap-1.5">
                <BilimIcon name="clock" size={16} />
                <span>Sarflangan Vaqt</span>
              </span>
              <span className={`badge ${isFaster ? "bg" : "br"} font-black text-[10.5px] px-2 py-0.5 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]`}>
                <BilimIcon name="flame" size={12} />
                <span>{timeDiffText}</span>
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] tracking-tight">
                  {timeFormatted}
                </span>
                <span className="text-xs font-bold text-[var(--paper-mut)]">
                  / {totalLimitMinutes}:00 daqiqa
                </span>
              </div>
              <span className="text-[11px] font-extrabold text-[var(--paper-mut)] flex items-center gap-1">
                <BilimIcon name="sparkles" size={13} />
                <span>~{avgSecondsPerQ}s / savol</span>
              </span>
            </div>

            {/* Time Animated Progress Bar */}
            <div className="space-y-1">
              <div className="bar w-full h-3.5 bg-white border-2 border-[var(--paper-ink)] rounded-full overflow-hidden p-0.5 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
                <i
                  className="block h-full rounded-full transition-all duration-1000"
                  style={{
                    width: animate ? `${timeUsagePercentage}%` : "0%",
                    backgroundColor: "var(--paper-o)",
                  }}
                />
              </div>
              <div className="flex justify-between text-[10.5px] font-bold text-[var(--paper-mut)]">
                <span className="flex items-center gap-1">
                  <BilimIcon name="play" size={10} /> 0:00
                </span>
                <span>{timeUsagePercentage}% vaqt sarflandi</span>
                <span className="flex items-center gap-1">
                  <BilimIcon name="flag" size={10} /> {totalLimitMinutes}:00
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2: ANIQLIK (ACCURACY) VA TO'G'RI JAVOBLAR TAHLILI */}
          <div
            className="p-3.5 sm:p-4 rounded-xl border-2 border-[var(--paper-ink)] bg-[var(--paper-soft)] shadow-[2.5px_2.5px_0_var(--paper-ink)] space-y-2.5"
            style={{ borderRadius: "var(--w2)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-[var(--paper-mut)] uppercase tracking-wider flex items-center gap-1.5">
                <BilimIcon name="target" size={16} />
                <span>Aniqlik Ko'rsatkichi</span>
              </span>
              <span className={`badge ${isAccImproved ? "bg" : "br"} font-black text-[10.5px] px-2 py-0.5 flex items-center gap-1 shadow-[1.5px_1.5px_0_var(--paper-ink)]`}>
                <BilimIcon name="trophy" size={12} />
                <span>{accDiffText}</span>
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] tracking-tight">
                  {displayPercent}%
                </span>
                <span className="text-xs font-bold text-[var(--paper-mut)]">
                  to'g'ri javob
                </span>
              </div>
              <span className="badge by font-black text-xs px-2.5 py-0.5 shadow-[1.5px_1.5px_0_var(--paper-ink)] flex items-center gap-1">
                <BilimIcon name="gem" size={12} />
                <span>{displayCorrect}/{totalOverallQuestions} ta</span>
              </span>
            </div>

            {/* Accuracy Animated Progress Bar */}
            <div className="space-y-1">
              <div className="bar w-full h-3.5 bg-white border-2 border-[var(--paper-ink)] rounded-full overflow-hidden p-0.5 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
                <i
                  className="block h-full rounded-full transition-all duration-1000"
                  style={{
                    width: animate ? `${percentage}%` : "0%",
                    backgroundColor: "var(--paper-g)",
                  }}
                />
              </div>
              <div className="flex justify-between text-[10.5px] font-bold text-[var(--paper-mut)]">
                <span>0%</span>
                <span className="flex items-center gap-1">
                  <BilimIcon name="crown" size={12} /> Maqsad: 70%+ (B2)
                </span>
                <span>100%</span>
              </div>
            </div>
          </div>

          {/* CARD 3: BO'LIMLAR BO'YICHA ROSTMANA ISHLAYDIGAN ANIMATSIYALI CHART */}
          <div
            className="p-3.5 sm:p-4 rounded-xl border-2 border-[var(--paper-ink)] bg-[var(--paper-soft)] shadow-[2.5px_2.5px_0_var(--paper-ink)] space-y-2"
            style={{ borderRadius: "var(--w1)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[var(--paper-ink)] uppercase tracking-wider flex items-center gap-1.5">
                <BilimIcon name="bar" size={18} />
                <span>Ko'nikmalar Diagrammasi</span>
              </span>
              <span className="badge by font-black text-[10px] px-2 py-0.5 shadow-[1.5px_1.5px_0_var(--paper-ink)] flex items-center gap-1">
                <BilimIcon name="line" size={12} />
                <span>0 — 100%</span>
              </span>
            </div>

            {/* Robust horizontal flex bar chart */}
            <div className="w-full bg-[var(--paper-card)] border-2 border-[var(--paper-ink)] rounded-xl p-2.5 sm:p-3 shadow-[1.5px_1.5px_0_var(--paper-ink)] space-y-1.5">
              <div className="relative w-full h-32 pt-2 pb-0 flex flex-row items-end justify-between gap-1 sm:gap-2.5 border-b-2.5 border-[var(--paper-ink)]">
                {/* Horizontal dotted grid guide lines: 25%, 50%, 75% */}
                <div className="absolute inset-x-0 bottom-1/4 border-b border-dashed border-[var(--paper-ink)]/20 pointer-events-none flex justify-between pr-1">
                  <span className="text-[8.5px] font-bold text-[var(--paper-mut)] -mt-3 bg-[var(--paper-card)] px-0.5">25%</span>
                </div>
                <div className="absolute inset-x-0 bottom-2/4 border-b border-dashed border-[var(--paper-ink)]/20 pointer-events-none flex justify-between pr-1">
                  <span className="text-[8.5px] font-bold text-[var(--paper-mut)] -mt-3 bg-[var(--paper-card)] px-0.5">50% (B1)</span>
                </div>
                <div className="absolute inset-x-0 bottom-3/4 border-b border-dashed border-[var(--paper-ink)]/20 pointer-events-none flex justify-between pr-1">
                  <span className="text-[8.5px] font-bold text-[var(--paper-mut)] -mt-3 bg-[var(--paper-card)] px-0.5">75% (B2)</span>
                </div>

                {partScores.map((ps) => {
                  const isGreat = ps.percent >= 70;
                  const isMedium = ps.percent >= 40 && ps.percent < 70;
                  const barColor = isGreat
                    ? "var(--paper-g, #b6ef88)"
                    : isMedium
                    ? "var(--paper-y, #ffd84d)"
                    : "var(--paper-r, #ff9a90)";
                  // 74px max bar height with minimum 8px anchor so even 0% is cleanly anchored
                  const barHeightPx = animate ? Math.max(8, Math.round((ps.percent / 100) * 70)) : 8;

                  return (
                    <div
                      key={ps.partNumber}
                      className="flex-1 flex flex-col items-center justify-end h-full z-10 group cursor-pointer"
                      title={`${ps.title}: ${ps.percent}% (${ps.correct}/${ps.total})`}
                    >
                      {/* Dynamic bar + badge wrapper animating together from baseline */}
                      <div
                        className="w-full flex flex-col items-center justify-end transition-all duration-1000 ease-out"
                        style={{
                          height: `${barHeightPx + 20}px`,
                        }}
                      >
                        {/* Percent badge directly on top of bar */}
                        <span
                          className="badge text-[9.5px] sm:text-[10px] font-black px-1.5 py-0.5 mb-0.5 shadow-[1px_1px_0_var(--paper-ink)] transition-transform group-hover:scale-110"
                          style={{
                            backgroundColor: barColor,
                          }}
                        >
                          {ps.percent}%
                        </span>

                        {/* Bar element */}
                        <div
                          className="w-full max-w-[34px] sm:max-w-[40px] border-2 border-[var(--paper-ink)] border-b-0 rounded-t-lg shadow-[1.5px_-1.5px_0_rgba(26,26,26,0.15)] group-hover:-translate-y-0.5 relative overflow-hidden"
                          style={{
                            height: `${barHeightPx}px`,
                            backgroundColor: barColor,
                          }}
                        >
                          {/* Glossy paper reflection highlight on bar */}
                          <div className="absolute inset-x-0 top-0 h-1 bg-white/40" />
                        </div>
                      </div>

                      {/* Part Label & Icon at bottom */}
                      <div className="flex flex-col items-center gap-0.5 mt-1.5">
                        <BilimIcon name={ps.iconName} size={14} />
                        <span className="text-[10px] font-black text-[var(--paper-ink)] whitespace-nowrap">
                          P{ps.partNumber}
                        </span>
                        <span className="text-[8.5px] font-bold text-[var(--paper-mut)]">
                          {ps.correct}/{ps.total}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chart baseline guide */}
              <div className="flex justify-between items-center text-[9.5px] sm:text-[10px] font-extrabold text-[var(--paper-mut)] pt-1 px-1">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[var(--paper-r)] border border-[var(--paper-ink)] inline-block"></span> 0-39% A1/A2
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[var(--paper-y)] border border-[var(--paper-ink)] inline-block"></span> 40-69% B1
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-sm bg-[var(--paper-g)] border border-[var(--paper-ink)] inline-block"></span> 70%+ B2/C1
                </span>
              </div>
            </div>
          </div>

          {/* CARD 4: CEFR AI TAVSIYA BOX */}
          <div
            className="p-3 sm:p-3.5 rounded-xl border-2 border-[var(--paper-ink)] bg-[#fff9db] shadow-[2px_2px_0_var(--paper-ink)] flex items-start gap-2.5"
            style={{ borderRadius: "var(--w2)" }}
          >
            <div className="w-8 h-8 rounded-lg bg-[var(--paper-y)] border-2 border-[var(--paper-ink)] flex items-center justify-center font-black text-sm shrink-0 shadow-[1.5px_1.5px_0_var(--paper-ink)]">
              <BilimIcon name="bulb" size={19} />
            </div>
            <div className="text-xs text-[var(--paper-ink)] leading-snug">
              <b className="font-black block mb-0.5 text-xs sm:text-sm flex items-center gap-1">
                <BilimIcon name="sparkles" size={14} />
                <span>Tezkor CEFR Tavsiyasi:</span>
              </b>
              Sizda eng yuqori natija <b className="inline-flex items-center gap-0.5"><BilimIcon name="star" size={12} /> Part {bestPart?.partNumber} ({bestPart?.percent}%)</b> bo'ldi. Keyingi safar ko'proq e'tiborni <b className="inline-flex items-center gap-0.5"><BilimIcon name="target" size={12} /> Part {weakestPart?.partNumber} ({weakestPart?.percent}%)</b> ga qarating!
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
