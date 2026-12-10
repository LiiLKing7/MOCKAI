import { useState, useEffect, useRef, useCallback } from "react";
import { ReadingPart, InlineGapFill, PART_ICON_MAP } from "@/data/reading-test-1";
import { toQuestionAiExplanation } from "@/data/reading-ai-explanations";
import { loadReadingExam } from "@/lib/exam-loader";
import { AiQuestionReviewCard } from "@/components/reading/ai-review-card";
import { ResultsSummary } from "@/components/reading/results-summary";
import { PartTransitionOverlay } from "@/components/reading/part-transition-overlay";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { MockAiLogo } from "@/components/MockAiLogo";
import { PageProps } from "../App";
import { cn } from "@/lib/utils";

const TEST_DURATION_MS = 35 * 60 * 1000; // 35 minutes

export default function ReadingTestPage({ onNavigate, theme, toggleTheme }: PageProps) {
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const [parts, setParts] = useState<ReadingPart[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState("part-1");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState<string>("q1-1");

  // Transition state (kept as requested)
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionLabels, setTransitionLabels] = useState({ old: "", new: "" });
  const [pendingTab, setPendingTab] = useState<string | null>(null);

  // Timer state
  const [timeLeft, setTimeLeft] = useState<number>(() => TEST_DURATION_MS / 1000);
  const [isTimerPaused, setIsTimerPaused] = useState(false);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const fetchNewReadingTest = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    sessionStorage.removeItem("cefr_reading_timer");
    try {
      const loaded = await loadReadingExam();
      setParts(loaded);
      setAttemptId(crypto.randomUUID());
      setAnswers({});
      setIsFinished(false);
      setIsReviewMode(false);
      setTimeLeft(TEST_DURATION_MS / 1000);
      setIsTimerPaused(false);
      if (loaded[0]) {
        setActiveTab(loaded[0].id);
        const firstQ = (loaded[0] as any).questions?.[0]?.id;
        if (firstQ) setActiveQuestionId(firstQ);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Reading testini yuklab bo‘lmadi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchNewReadingTest();
  }, [fetchNewReadingTest]);

  const currentIndex = parts.findIndex((p) => p.id === activeTab);
  const currentPart = parts[currentIndex] || parts[0];

  // Calculate overall answered count & correct count
  let totalQuestionsCount = 0;
  let answeredCount = 0;
  let totalCorrectCount = 0;
  parts.forEach((p) => {
    const qList = (p as any).questions || [];
    totalQuestionsCount += qList.length;
    qList.forEach((q: any) => {
      const u = (answers[q.id] || "").trim().toLowerCase();
      if (u) answeredCount++;
      const c = String(q.correctAnswer || "").trim().toLowerCase();
      if (u && u === c) totalCorrectCount++;
    });
  });

  const part1Obj = parts.find((p) => p.id === "part-1") as any;
  const part1Questions: any[] = part1Obj?.questions || [];
  const part1Score = part1Questions.filter((q) => {
    const u = (answers[q.id] || "").trim().toLowerCase();
    const c = String(q.correctAnswer || "").trim().toLowerCase();
    return u !== "" && u === c;
  }).length;

  const part2Obj = parts.find((p) => p.id === "part-2") as any;
  const part2Questions: string[] = (part2Obj?.questions || []).map((q: any) => q.id);

  // Countdown timer
  useEffect(() => {
    if (loading || loadError || !parts.length || isFinished || isReviewMode || isTimerPaused) return;

    let endTimeStr = sessionStorage.getItem("cefr_reading_timer");
    let endTime = endTimeStr ? parseInt(endTimeStr, 10) : 0;

    if (!endTime || endTime < Date.now()) {
      endTime = Date.now() + timeLeft * 1000;
      sessionStorage.setItem("cefr_reading_timer", endTime.toString());
    }

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        handleFinish();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, loadError, parts.length, isFinished, isReviewMode, isTimerPaused]);

  const overallProgressPercentage =
    totalQuestionsCount > 0 ? Math.round((answeredCount / totalQuestionsCount) * 100) : 0;

  const handleFinish = () => {
    setIsFinished(true);
    sessionStorage.removeItem("cefr_reading_timer");
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    if (!isReviewMode) {
      setAnswers((prev) => ({ ...prev, [questionId]: answer }));
    }
  };

  const handleTabChange = (newTabId: string) => {
    if (newTabId === activeTab || isTransitioning) return;

    const oldPart = parts.find((p) => p.id === activeTab);
    const newPart = parts.find((p) => p.id === newTabId);

    if (oldPart && newPart) {
      setTransitionLabels({ old: `Part ${oldPart.partNumber}`, new: `Part ${newPart.partNumber}` });
      setPendingTab(newTabId);
      setIsTransitioning(true);
    } else {
      setActiveTab(newTabId);
    }
  };

  const handleTransitionCovered = () => {
    if (pendingTab) {
      setActiveTab(pendingTab);
      // set active question id to first question in new part
      const newPart = parts.find((p) => p.id === pendingTab);
      if (newPart && (newPart as any).questions?.[0]) {
        setActiveQuestionId((newPart as any).questions[0].id);
      }
    }
  };

  const handleTransitionComplete = () => {
    setIsTransitioning(false);
    setPendingTab(null);
  };

  const handleNext = () => {
    if (currentIndex < parts.length - 1) {
      handleTabChange(parts[currentIndex + 1].id);
    } else {
      handleFinish();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      handleTabChange(parts[currentIndex - 1].id);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeString = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

  if (loading || loadError || !currentPart) {
    return (
      <div className="reading-paper-container min-h-screen flex flex-col bg-[var(--paper)] text-[var(--paper-ink)]">
        <header className="exam-header">
          <div onClick={() => onNavigate("dashboard")} className="logo cursor-pointer">
            <MockAiLogo size={36} withText={true} textSize="md" />
          </div>
          <button type="button" onClick={() => onNavigate("dashboard")} className="btn out sm font-black">
            Orqaga
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="paper-box p-8 max-w-lg w-full text-center space-y-4 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)]">
            <div className="flex justify-center">
              <MockAiLogo size={56} withText={false} />
            </div>
            <h2 className="text-2xl font-black m-0">
              {loading ? "Yangi CEFR Reading materiallari yuklanmoqda..." : "Materiallarni yuklab bo‘lmadi"}
            </h2>
            <p className="text-sm font-bold text-[var(--paper-mut)] m-0">
              {loading
                ? "Ochiq RACE matnlari va 5 bo‘limli yangi test tayyorlanmoqda."
                : loadError || "Iltimos, qayta urinib ko‘ring."}
            </p>
            {!loading && (
              <button type="button" onClick={() => void fetchNewReadingTest()} className="btn gold font-black">
                Qayta yuklash
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  // If test finished and not reviewing, show ResultsSummary
  if (isFinished && !isReviewMode) {
    return (
      <ResultsSummary
        attemptId={attemptId}
        parts={parts}
        answers={answers}
        onNavigate={onNavigate}
        timeSpentSeconds={Math.max(1, Math.floor((TEST_DURATION_MS / 1000) - timeLeft))}
        totalDurationSeconds={Math.floor(TEST_DURATION_MS / 1000)}
        onReview={() => {
          setIsReviewMode(true);
          setActiveTab(parts[0].id);
        }}
      />
    );
  }

  // Render inline cloze input slot for Part 1 matching reading.html
  const renderClozeSlot = (qId: string, slotNum: number) => {
    const val = answers[qId] || "";
    const isFilled = val.trim() !== "";
    const isFocused = activeQuestionId === qId;

    if (isReviewMode) {
      const qObj = part1Questions.find((q) => q.id === qId);
      const cleanU = val.trim().toLowerCase();
      const cleanC = String(qObj?.correctAnswer || "").trim().toLowerCase();
      const isCorrect = cleanU !== "" && cleanU === cleanC;
      const isEmpty = cleanU === "";

      return (
        <span
          key={qId}
          className={cn(
            "cloze-slot is-review-mode",
            isCorrect && "is-review-correct",
            !isCorrect && !isEmpty && "is-review-wrong",
            isEmpty && "is-review-empty",
            isFocused && "is-review-active"
          )}
          onClick={() => {
            setActiveQuestionId(qId);
            const el = document.getElementById(`ai-card-${qId}`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          }}
          title={`Savol #${slotNum} AI tahlilini ko'rish uchun bosing`}
        >
          <span className="cloze-badge">{slotNum}</span>
          <span className="cloze-inp-wrap">
            <input
              type="text"
              readOnly
              className="cloze-input cursor-pointer"
              value={val || "so'z yozilmadi"}
              aria-label={`Bo'sh joy ${slotNum} tekshiruvi`}
            />
            <span className="cloze-icon-end">
              {isCorrect ? (
                <span className="badge bg !w-5 !h-5 !p-0 !min-h-0 flex items-center justify-center text-[11px] font-black rounded-full shadow-[1px_1px_0_#1a1a1a]">
                  ✓
                </span>
              ) : isEmpty ? (
                <span className="badge by !w-5 !h-5 !p-0 !min-h-0 flex items-center justify-center text-[11px] font-black rounded-full shadow-[1px_1px_0_#1a1a1a]">
                  ?
                </span>
              ) : (
                <span className="badge br !w-5 !h-5 !p-0 !min-h-0 flex items-center justify-center text-[11px] font-black rounded-full shadow-[1px_1px_0_#1a1a1a]">
                  ✕
                </span>
              )}
            </span>
          </span>
        </span>
      );
    }

    return (
      <span
        key={qId}
        className={cn("cloze-slot", isFilled && "is-filled", isFocused && "is-focused")}
        onClick={() => setActiveQuestionId(qId)}
      >
        <span className="cloze-badge">{slotNum}</span>
        <span className="cloze-inp-wrap">
          <input
            type="text"
            className="cloze-input"
            value={val}
            onFocus={() => setActiveQuestionId(qId)}
            onChange={(e) => handleAnswerChange(qId, e.target.value)}
            placeholder="so'z yozing..."
            aria-label={`Bo'sh joy ${slotNum}`}
            autoComplete="off"
          />
          <span className="cloze-icon-end">
            <BilimIcon name="pencil" size={15} />
          </span>
          <button
            type="button"
            className="cloze-clear"
            title="Tozalash"
            onClick={(e) => {
              e.stopPropagation();
              handleAnswerChange(qId, "");
            }}
          >
            ×
          </button>
        </span>
      </span>
    );
  };

  // Part 2 Used Course Mapping
  const part2UsedMap: Record<string, { qNum: number; qId: string; personName: string }> = {};
  if (currentPart.id === "part-2" && (currentPart as any).questions) {
    (currentPart as any).questions.forEach((q: any, idx: number) => {
      const val = (answers[q.id] || "").trim().toUpperCase();
      if (val) {
        const person = (currentPart as any).people?.find((p: any) => p.id === q.personId);
        part2UsedMap[val] = {
          qNum: idx + 1,
          qId: q.id,
          personName: person?.name || `Talaba #${idx + 1}`
        };
      }
    });
  }

  // Part 3 Used Heading Mapping
  const part3UsedMap: Record<string, number> = {};
  if (currentPart.id === "part-3" && (currentPart as any).questions) {
    (currentPart as any).questions.forEach((q: any, idx: number) => {
      const val = answers[q.id];
      if (val) part3UsedMap[val] = idx + 1;
    });
  }

  return (
    <div className="exam-app select-none">
      {/* 0. PART TRANSITION OVERLAY (ANIMATION KEPT AS REQUESTED) */}
      <PartTransitionOverlay
        isActive={isTransitioning}
        oldLabel={transitionLabels.old}
        newLabel={transitionLabels.new}
        onCovered={handleTransitionCovered}
        onComplete={handleTransitionComplete}
      />

      {/* 1. YUQORI HEADER */}
      <header className="exam-header">
        <div className="hdr-brand">
          <div
            onClick={() => onNavigate("dashboard")}
            className="logo cursor-pointer"
            title="Bosh sahifaga qaytish"
          >
            <MockAiLogo size={36} withText={true} textSize="md" />
          </div>
        </div>

        {/* Part 1 .. Part 5 Tabs with task icons */}
        <nav className="part-tabs" role="tablist" aria-label="Reading bo'limlari">
          {parts.map((p) => {
            const qList = (p as any).questions || [];
            const doneCnt = qList.filter((q: any) => answers[q.id]?.trim()).length;
            const totalCnt = qList.length;
            const isAllDone = totalCnt > 0 && doneCnt === totalCnt;
            const isActive = p.id === activeTab;
            const partIcon = p.icon || PART_ICON_MAP[p.partNumber] || "book";

            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={isTransitioning}
                onClick={() => handleTabChange(p.id)}
                className={cn("part-tab flex items-center gap-1.5", isAllDone && "done-part")}
                title={p.title}
              >
                <BilimIcon name={partIcon} size={15} />
                <span>Part {p.partNumber}</span>
                <span className="pt-cnt">{doneCnt}/{totalCnt}</span>
              </button>
            );
          })}
        </nav>

        {/* O'ng tarafdagi asboblar */}
        <div className="hdr-tools">
          <div className="score-pill" title={isReviewMode ? "To'g'ri javoblar soni" : "Belgilangan savollar soni"}>
            <BilimIcon name="check" size={17} />
            <span>
              {isReviewMode ? `${totalCorrectCount} / ${totalQuestionsCount}` : `${answeredCount} / ${totalQuestionsCount}`}
            </span>
          </div>

          {!isReviewMode ? (
            <button
              type="button"
              className={cn("timer-pill", isTimerPaused && "paused")}
              onClick={() => {
                const next = !isTimerPaused;
                setIsTimerPaused(next);
                showToast(next ? "⏸️ Taymer vaqtincha to'xtatildi" : "▶️ Taymer davom etmoqda");
              }}
              title="Vaqtni to'xtatish / davom ettirish"
            >
              <BilimIcon name="clock" size={18} />
              <span>{timeString}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsReviewMode(false)}
              className="btn gold sm"
            >
              Natijalarga qaytish
            </button>
          )}
        </div>
      </header>

      {/* 2. SUB-BAR (BO'LIMNING RASMIY NOM VA ICONI) */}
      <div className="sub-bar">
        <div className="sub-info">
          <span className="badge by font-black flex items-center gap-1.5 shadow-[1.5px_1.5px_0_#1a1a1a]">
            <BilimIcon name={currentPart.icon || PART_ICON_MAP[currentPart.partNumber] || "book"} size={16} />
            <span>Part {currentPart.partNumber}</span>
          </span>
          <span className="sub-part-title font-black text-sm sm:text-base">{currentPart.title}</span>
          <span className="sub-instr hidden md:inline">
            ({currentPart.instructions.split("\n")[0].replace("Exercise 1: ", "")})
          </span>
        </div>

        {isReviewMode && (
          <span className="badge bp font-black text-xs">
            Tekshirish rejimi (Review Mode)
          </span>
        )}
      </div>

      {/* 3. ASOSIY ISHCHI MAYDON (WORKSPACE) */}
      <main className="workspace">
        {/* ==================== PART 1: GAP FILLING ==================== */}
        {currentPart.id === "part-1" && (
          isReviewMode ? (
            <div className="split-view pt-0">
              {/* Left Pane: Mars passage on the left */}
              <div className="pane">
                <div className="paper-box mt-0 p-5 sm:p-7 rounded-[24px] shadow-[6px_6px_0_var(--paper-ink)] border-[3.5px] border-[var(--paper-ink)]">
                  {/* Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b-2.5 border-dashed border-[var(--paper-line)]">
                    <div className="flex items-center gap-3">
                      <span className="badge bg font-black text-xs px-3 py-1 flex items-center gap-1.5">
                        <BilimIcon name="book" size={16} />
                        <span>Asosiy Matn</span>
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black text-[#1a1a1a]">
                        {currentPart.title}
                      </h2>
                    </div>
                    <span className="badge by font-black text-xs px-3 py-1 flex items-center gap-1.5">
                      <BilimIcon name="pencil" size={14} />
                      <span>Bo'sh joylar (1-{part1Questions.length})</span>
                    </span>
                  </div>

                  {/* Passage Text */}
                  <div className="passage-text text-base sm:text-[17px] leading-[2.6] px-1 sm:px-3">
                    <p>
                      {((currentPart as InlineGapFill).textWithGaps || "")
                        .split(/(\[GAP-\d+\])/g)
                        .map((chunk, cIdx) => {
                          const match = /^\[GAP-(\d+)\]$/.exec(chunk);
                          if (!match) return <span key={cIdx}>{chunk}</span>;
                          const gapNum = Number(match[1]);
                          const q = part1Questions.find((item) => item.gapNumber === gapNum) || part1Questions[gapNum - 1];
                          return q ? renderClozeSlot(q.id, gapNum) : <span key={cIdx}>{chunk}</span>;
                        })}
                    </p>
                  </div>

                  {/* Quick question jump bar */}
                  <div className="mt-8 pt-4 border-t-2 border-dashed border-[var(--paper-line)]">
                    <div className="text-xs font-black uppercase text-[var(--paper-mut)] mb-2.5 flex items-center gap-1.5">
                      <BilimIcon name="target" size={15} />
                      <span>Savollar bo'yicha tahlilga o'tish:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {part1Questions.map((q, idx) => {
                        const qId = q.id;
                        const num = q.gapNumber || idx + 1;
                        const uAns = (answers[qId] || "").trim().toLowerCase();
                        const isCor = uAns !== "" && uAns === String(q.correctAnswer || "").trim().toLowerCase();
                        const isEmp = uAns === "";
                        const isAct = activeQuestionId === qId;

                        return (
                          <button
                            key={qId}
                            type="button"
                            onClick={() => {
                              setActiveQuestionId(qId);
                              const el = document.getElementById(`ai-card-${qId}`);
                              if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
                            }}
                            className={cn(
                              "badge font-black text-xs sm:text-sm px-3.5 py-1.5 cursor-pointer flex items-center gap-1.5 transition-all shadow-[2px_2px_0_#1a1a1a]",
                              isCor ? "bg" : isEmp ? "by" : "br",
                              isAct && "ring-3 ring-[#1a1a1a] scale-105"
                            )}
                          >
                            <span>#{num}</span>
                            <span>{isCor ? "✓" : isEmp ? "?" : "✕"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Pane: AI Review section */}
              <div className="pane">
                {/* AI Review Header Card */}
                <div className="paper-box p-4 sm:p-5 rounded-[22px] border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] bg-[#fffbf0]">
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                    <div className="flex items-center gap-2">
                      <span className="badge bp font-black text-xs px-3 py-1 flex items-center gap-1.5 shadow-[2px_2px_0_#1a1a1a]">
                        <BilimIcon name="sparkles" size={15} />
                        <span>MockSI Tahlilchi</span>
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-[#1a1a1a]">
                        Part 1: AI Review & Chuqur Tahlil
                      </h3>
                    </div>
                    <span className="badge bg font-black text-xs px-3 py-1 shadow-[2px_2px_0_#1a1a1a]">
                      {part1Score} / {part1Questions.length} To'g'ri
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-[#444] leading-relaxed">
                    Quyida har bir bo'sh joy uchun to'g'ri javob, uning mantiqiy sababi va CEFR qoidasi berilgan. Chapdagi bo'sh joyni yoki quyidagi kartani bosib tahlil bilan tanishing.
                  </p>
                </div>

                {/* AI Review Cards */}
                <div className="flex flex-col gap-3.5">
                  {part1Questions.map((q, qIdx) => (
                    <AiQuestionReviewCard
                      key={q.id}
                      explanation={toQuestionAiExplanation(currentPart, q, qIdx)}
                      userAnswer={answers[q.id] || ""}
                      isActive={activeQuestionId === q.id}
                      onClick={() => setActiveQuestionId(q.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-6xl mx-auto overflow-y-auto pt-0 pb-3 px-2 sm:px-6 flex flex-col items-center">
              <div className="paper-box mt-0 w-full p-6 sm:p-10 lg:p-12 rounded-[28px] sm:rounded-[36px] shadow-[8px_8px_0_var(--paper-ink)] border-[3.5px] border-[var(--paper-ink)]">
                {/* Header row: Asosiy Matn + Title on left, Instruction badge on right */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b-2.5 border-dashed border-[var(--paper-line)]">
                  <div className="flex items-center gap-3.5 flex-wrap">
                    <span className="badge bg font-black text-xs sm:text-sm px-3.5 py-1.5 flex items-center gap-2">
                      <BilimIcon name="book" size={16} />
                      <span>Asosiy Matn</span>
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-black text-[#1a1a1a] tracking-tight">
                      {currentPart.title}
                    </h2>
                  </div>
                  <span className="badge by font-black text-xs sm:text-sm px-4 py-1.5 flex items-center gap-2 shrink-0">
                    <BilimIcon name="pencil" size={15} />
                    <span>Bo'sh joylarni to'ldiring (1-{part1Questions.length})</span>
                  </span>
                </div>

                {/* Text with inline cloze slots */}
                <div className="passage-text px-2 sm:px-6">
                  <p>
                    {((currentPart as InlineGapFill).textWithGaps || "")
                      .split(/(\[GAP-\d+\])/g)
                      .map((chunk, cIdx) => {
                        const match = /^\[GAP-(\d+)\]$/.exec(chunk);
                        if (!match) return <span key={cIdx}>{chunk}</span>;
                        const gapNum = Number(match[1]);
                        const q = part1Questions.find((item) => item.gapNumber === gapNum) || part1Questions[gapNum - 1];
                        return q ? renderClozeSlot(q.id, gapNum) : <span key={cIdx}>{chunk}</span>;
                      })}
                  </p>
                </div>
              </div>
            </div>
          )
        )}

        {/* ==================== PART 2: MATCHING COURSES (A–H) & PEOPLE (#1–#5) ==================== */}
        {currentPart.id === "part-2" && (
          <div className="split-view ratio-courses pt-0">
            {/* LEFT PANE: 8 COURSES (A–H) */}
            <div className="pane">


              {/* Grid of 8 Courses */}
              <div className="courses-grid">
                {(currentPart as any).texts.map((c: any) => {
                  const usedInfo = part2UsedMap[c.letter];
                  const currentActiveAnswer = answers[activeQuestionId] || "";
                  const isCurrentActiveMatch = currentActiveAnswer === c.letter;

                  // Review Mode states
                  const correctQ = (currentPart as any).questions.find(
                    (q: any) => q.correctAnswer?.toUpperCase() === c.letter
                  );
                  const isCorrectMatch = isReviewMode && !!correctQ;
                  const isUserWrongPick =
                    isReviewMode &&
                    usedInfo &&
                    !isCorrectMatch;
                  const isDistractor = isReviewMode && !correctQ;

                  return (
                    <article
                      key={c.id}
                      onClick={() => {
                        if (isReviewMode) return;
                        if (activeQuestionId) {
                          if (answers[activeQuestionId] === c.letter) {
                            handleAnswerChange(activeQuestionId, "");
                            showToast(`🗑️ "${c.letter}" varianti olib tashlandi`);
                          } else {
                            handleAnswerChange(activeQuestionId, c.letter);
                            const qIdx = part2Questions.indexOf(activeQuestionId);
                            const person = (currentPart as any).people[qIdx];
                            showToast(`📌 "${c.letter}" kursi ${person?.name || `#${qIdx + 1}`} ga biriktirildi`);
                            // Auto-advance to next unanswered question
                            const nextUnanswered = (currentPart as any).questions.find(
                              (q: any) => q.id !== activeQuestionId && !answers[q.id]
                            );
                            if (nextUnanswered) {
                              setActiveQuestionId(nextUnanswered.id);
                            }
                          }
                        } else {
                          const firstUnanswered = (currentPart as any).questions.find(
                            (q: any) => !answers[q.id]
                          ) || (currentPart as any).questions[0];
                          if (firstUnanswered) {
                            setActiveQuestionId(firstUnanswered.id);
                            handleAnswerChange(firstUnanswered.id, c.letter);
                            showToast(`📌 "${c.letter}" varianti tanlandi`);
                          }
                        }
                      }}
                      className={cn(
                        "course-card",
                        usedInfo && "used-course",
                        isCurrentActiveMatch && "active-match",
                        isReviewMode && isCorrectMatch && "review-correct",
                        isReviewMode && isUserWrongPick && "review-wrong",
                        isReviewMode && isDistractor && "review-distractor"
                      )}
                      title={
                        isReviewMode
                          ? undefined
                          : `Bosib ${activeQuestionId ? `#${part2Questions.indexOf(activeQuestionId) + 1}-savolga` : "savolga"} biriktiring`
                      }
                    >
                      {/* Course Card Header */}
                      <div className="course-head">
                        <span
                          className={cn(
                            "letter-blob",
                            isReviewMode && isCorrectMatch && "bg-[#b6ef88]",
                            isReviewMode && isUserWrongPick && "bg-[#ff9a90]",
                            isReviewMode && isDistractor && "bg-[#e5e0d0]"
                          )}
                        >
                          {c.letter}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h3 className="course-title truncate text-[14px] sm:text-[15px] font-black">
                            {c.title}
                          </h3>
                          <div className="text-[11px] font-black text-[var(--paper-o)] tracking-wider mt-0.5">
                            {c.tag || "$100 · 6 WEEKS · SATURDAYS"}
                          </div>
                        </div>

                        {/* Used / Review Badges */}
                        {isReviewMode ? (
                          isCorrectMatch ? (
                            <span className="badge bg font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
                              <span>✓ To'g'ri</span>
                              {usedInfo && <span>(#{usedInfo.qNum})</span>}
                            </span>
                          ) : isUserWrongPick ? (
                            <span className="badge br font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
                              <span>✕ Xato tanlov</span>
                            </span>
                          ) : (
                            <span className="badge font-black text-xs px-2 py-0.5 bg-[#f0ede1] text-[#777] border-[#888]">
                              Ortiqcha
                            </span>
                          )
                        ) : usedInfo ? (
                          <div className="flex items-center gap-1">
                            <span className="badge bg font-black text-xs px-2.5 py-1 shadow-[2px_2px_0_#1a1a1a]">
                              ✓ #{usedInfo.qNum} {usedInfo.personName}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAnswerChange(usedInfo.qId, "");
                                showToast(`🗑️ "${c.letter}" varianti olib tashlandi`);
                              }}
                              className="w-5 h-5 rounded-full bg-[#ff8f85] border-2 border-[#1a1a1a] text-[#1a1a1a] font-black text-xs flex items-center justify-center hover:scale-110 shadow-[1px_1px_0_#1a1a1a]"
                              title="Biriktirishni bekor qilish"
                            >
                              ×
                            </button>
                          </div>
                        ) : null}
                      </div>

                      {/* Course Body (Structured bullets & text) */}
                      <div className="course-body flex-1 text-xs sm:text-[13px] leading-relaxed font-bold text-[#2a2a2a] whitespace-pre-line">
                        {c.text}
                      </div>


                    </article>
                  );
                })}
              </div>
            </div>

            {/* RIGHT PANE: 5 PEOPLE QUESTIONS (#1–#5) OR AI REVIEW */}
            <div className="pane">


              {/* In Review Mode: Show AI Review Cards */}
              {isReviewMode ? (
                <div className="flex flex-col gap-3.5">
                  {(currentPart as any).questions.map((q: any, qIdx: number) => (
                    <AiQuestionReviewCard
                      key={q.id}
                      explanation={toQuestionAiExplanation(currentPart, q, qIdx)}
                      userAnswer={answers[q.id] || ""}
                      isActive={activeQuestionId === q.id}
                      onClick={() => setActiveQuestionId(q.id)}
                    />
                  ))}
                </div>
              ) : (
                /* In Exam Mode: 5 Interactive Person Questions */
                (currentPart as any).questions.map((q: any, qIdx: number) => {
                  const person = (currentPart as any).people.find((p: any) => p.id === q.personId);
                  const cur = answers[q.id] || "";
                  const isActive = activeQuestionId === q.id;
                  const matchedCourse = cur
                    ? (currentPart as any).texts.find((t: any) => t.letter === cur)
                    : null;

                  return (
                    <div
                      key={q.id}
                      id={`q2-card-${q.id}`}
                      onClick={() => setActiveQuestionId(q.id)}
                      className={cn("q-card cursor-pointer", isActive && "active-q")}
                    >
                      {/* Person Question Card Header */}
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <span className="q-num-pill">#{qIdx + 1}</span>

                        {cur && (
                          <div className="flex items-center gap-1.5">
                            <span className="badge bg font-black text-xs px-2.5 py-1 shadow-[2px_2px_0_#1a1a1a]">
                              ✓ Kurs {cur}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAnswerChange(q.id, "");
                                showToast(`🗑️ #${qIdx + 1}-savol javobi tozalandi`);
                              }}
                              className="badge br text-xs font-black px-2 py-1 shadow-[1.5px_1.5px_0_#1a1a1a]"
                              title="Javobni tozalash"
                            >
                              Tozalash ×
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Full Person Task Description */}
                      <div className="q-text text-sm sm:text-[15px] font-black text-[#1a1a1a] leading-relaxed">
                        {person?.description}
                      </div>

                      {/* Selected Course Preview (Tactile feedback) */}
                      {matchedCourse && (
                        <div className="p-3 rounded-[16px] bg-[#eefae6] border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a] flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="letter-blob w-7 h-7 text-xs bg-[#b6ef88]">
                              {matchedCourse.letter}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-[13px] font-black text-[#1a1a1a] truncate">
                                {matchedCourse.title}
                              </div>
                              <div className="text-[10.5px] font-bold text-[#555]">
                                {matchedCourse.tag || ""}
                              </div>
                            </div>
                          </div>
                          <span className="badge bg text-[11px] font-black px-2 py-0.5 shrink-0">
                            Mos keldi ✓
                          </span>
                        </div>
                      )}

                      {/* Letter Selector Strip (A–H) & Dropdown */}
                      <div className="pick-well">
                        <div className="flex justify-between items-center flex-wrap gap-2.5">
                          <label className="text-sm sm:text-[15px] font-black text-[#1a1a1a] flex items-center gap-2">
                            <BilimIcon name="pencil" size={18} />
                            <span>Mos keluvchi kurs harfini bosing:</span>
                          </label>

                          {/* Quick letters strip A-H */}
                          <div className="ltr-strip">
                            {["A", "B", "C", "D", "E", "F", "G", "H"].map((ltr) => {
                              const isSelected = cur === ltr;
                              const usedByOther =
                                !isSelected &&
                                Object.entries(part2UsedMap).some(
                                  ([letter, info]) => letter === ltr && info.qId !== q.id
                                );

                              return (
                                <button
                                  key={ltr}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveQuestionId(q.id);
                                    if (cur === ltr) {
                                      handleAnswerChange(q.id, "");
                                    } else {
                                      handleAnswerChange(q.id, ltr);
                                      showToast(
                                        `📌 "${ltr}" kursi #${qIdx + 1} (${person?.name || "Talaba"}) ga biriktirildi`
                                      );
                                    }
                                  }}
                                  className={cn(
                                    "ltr-btn",
                                    isSelected && "on",
                                    usedByOther && "used-other"
                                  )}
                                  title={
                                    usedByOther
                                      ? `"${ltr}" boshqa talabaga biriktirilgan`
                                      : `"${ltr}" variantini tanlash`
                                  }
                                >
                                  {ltr}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================== PART 3: MATCHING HEADINGS ==================== */}
        {currentPart.id === "part-3" && (
          <div className="split-view ratio-42-58 pt-0">
            {/* Left Pane: Available Headings A–H (Pure Reading View - Selection on Right Menu) */}
            <div className="pane">
              <div
                className="paper-box p-4 sm:p-5 border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_#1a1a1a] bg-[#fffef8]"
                style={{ borderRadius: "var(--b1)" }}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 pb-3 mb-3.5 border-b-2 border-dashed border-[var(--paper-line)]">
                  <div className="flex items-center gap-2">
                    <BilimIcon name="target" size={18} />
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[#1a1a1a]">
                      Mavjud Sarlavhalar (Headings A–H)
                    </h3>
                  </div>
                  <span className="badge bp font-black text-xs px-2.5 py-1 shadow-[1.5px_1.5px_0_#1a1a1a]">
                    {(currentPart as any).headings.length} ta variant
                  </span>
                </div>

                {/* Headings List - Non-straight, organic second.html paper-cut blocks + blob letter marks */}
                <div className="flex flex-col gap-3">
                  {(currentPart as any).headings.map((h: any) => {
                    const usedBy = part3UsedMap[h.letter];

                    // Review Mode states
                    const correctQ = (currentPart as any).questions?.find(
                      (q: any) => q.correctAnswer?.toUpperCase() === h.letter
                    );
                    const isCorrectMatch = isReviewMode && !!correctQ;
                    const isUserWrongPick = isReviewMode && usedBy && !isCorrectMatch;
                    const isDistractor = isReviewMode && !correctQ;

                    return (
                      <div
                        key={h.letter}
                        className={cn(
                          "heading-blob-card",
                          usedBy && "bg-[#fff9db]",
                          isReviewMode && isCorrectMatch && "!border-[#2e7d32] !bg-[#eefae6] !shadow-[4px_4px_0_#2e7d32]",
                          isReviewMode && isUserWrongPick && "!border-[#c62828] !bg-[#fde8e8] !shadow-[4px_4px_0_#c62828]",
                          isReviewMode && isDistractor && "opacity-55 !bg-[#f4f1e4] !border-dashed"
                        )}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={cn(
                              "variant-blob",
                              isReviewMode && isCorrectMatch
                                ? "!bg-[#b6ef88] text-[#1a1a1a]"
                                : isReviewMode && isUserWrongPick
                                ? "!bg-[#ff8f85] text-white"
                                : usedBy
                                ? "!bg-[#ff5722] text-white"
                                : "!bg-[#ffd84d] text-[#1a1a1a]"
                            )}
                          >
                            {h.letter}
                          </span>
                          <span className="text-[14px] sm:text-[14.5px] font-black text-[#1a1a1a] leading-snug">
                            {h.text}
                          </span>
                        </div>

                        {usedBy ? (
                          <span className="badge by font-black text-xs px-2.5 py-1 shrink-0 border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a] flex items-center gap-1.5 bg-[#ffd84d] text-[#1a1a1a]">
                            <BilimIcon name="target" size={13} />
                            <span>Paragraf {usedBy}</span>
                          </span>
                        ) : (
                          <span className="badge bp font-black text-[11.5px] px-2.5 py-1 bg-[#f5f2e4] text-[#706f64] border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] shrink-0">
                            Tanlanmagan
                          </span>
                        )}

                        {isReviewMode && isDistractor && (
                          <span className="badge font-black text-[11px] px-2 py-0.5 bg-[#f0ede0] text-[#666] border-2 border-[#1a1a1a]/40 shrink-0">
                            Ortiqcha
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Pane: 6 Paragraph Questions */}
            <div className="pane">
              {(currentPart as any).questions.map((q: any, qIdx: number) => {
                const para = (currentPart as any).paragraphs.find((p: any) => p.id === q.paragraphId);
                const cur = answers[q.id] || "";
                const isActive = activeQuestionId === q.id;
                const matchedHeading = cur
                  ? (currentPart as any).headings?.find((h: any) => h.letter === cur)
                  : null;

                return (
                  <div
                    key={q.id}
                    id={`q3-card-${q.id}`}
                    onClick={() => setActiveQuestionId(q.id)}
                    className={cn(
                      "q-card cursor-pointer p-4 sm:p-5 border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] bg-[#fffef8] transition-all flex flex-col gap-3.5",
                      isActive && "active-q"
                    )}
                  >
                    {/* Paragraph Question Card Header */}
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="q-num-pill">#{qIdx + 1}</span>
                        <span className="badge bp font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
                          <BilimIcon name="quiz" size={14} />
                          <span>Paragraf {para?.paragraphNumber || qIdx + 1}</span>
                        </span>
                      </div>

                      {cur && (
                        <div className="flex items-center gap-1.5">
                          <span className="badge bg font-black text-xs px-2.5 py-1 shadow-[2px_2px_0_#1a1a1a]">
                            ✓ Sarlavha {cur}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAnswerChange(q.id, "");
                              showToast(`🗑️ Paragraf ${qIdx + 1} javobi tozalandi`);
                            }}
                            className="badge br text-xs font-black px-2 py-1 shadow-[1.5px_1.5px_0_#1a1a1a]"
                            title="Javobni tozalash"
                          >
                            Tozalash ×
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Paragraph Full Text */}
                    <p className="text-[15px] sm:text-base leading-relaxed font-bold text-[#1a1a1a]">
                      {para?.text}
                    </p>

                    {/* Selected Heading Preview (Tactile Feedback) */}
                    {matchedHeading && (
                      <div
                        className="p-3 bg-[#eefae6] border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-between gap-3"
                        style={{ borderRadius: "var(--w1)" }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="variant-blob w-7 h-7 min-w-7 text-xs !bg-[#b6ef88] shadow-[1.5px_1.5px_0_#1a1a1a]"
                            style={{ borderRadius: "47% 53% 40% 60% / 56% 40% 60% 44%" }}
                          >
                            {matchedHeading.letter}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-[13.5px] font-black text-[#1a1a1a] truncate">
                              {matchedHeading.text}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAnswerChange(q.id, "");
                            showToast(`🗑️ Paragraf ${qIdx + 1} javobi tozalandi`);
                          }}
                          className="badge br text-xs font-black px-2 py-1 shadow-[1.5px_1.5px_0_#1a1a1a] shrink-0"
                        >
                          Tozalash ×
                        </button>
                      </div>
                    )}

                    {/* Letter Selector Strip (A–H) */}
                    <div className="pick-well">
                      <div className="flex justify-between items-center flex-wrap gap-2.5">
                        <label className="text-sm sm:text-[15px] font-black text-[#1a1a1a] flex items-center gap-2">
                          <BilimIcon name="pencil" size={18} />
                          <span>Mos keluvchi sarlavha harfini bosing:</span>
                        </label>

                        {/* Quick letters strip A-H */}
                        <div className="ltr-strip">
                          {["A", "B", "C", "D", "E", "F", "G", "H"].map((ltr) => {
                            const isSelected = cur === ltr;
                            const usedByOther =
                              !isSelected &&
                              Object.entries(part3UsedMap).some(
                                ([letter, pNum]) => letter === ltr && pNum !== (qIdx + 1)
                              );

                            return (
                              <button
                                key={ltr}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveQuestionId(q.id);
                                  if (cur === ltr) {
                                    handleAnswerChange(q.id, "");
                                  } else {
                                    handleAnswerChange(q.id, ltr);
                                    showToast(
                                      `📌 "${ltr}" sarlavhasi Paragraf ${qIdx + 1} ga biriktirildi`
                                    );
                                  }
                                }}
                                className={cn(
                                  "ltr-btn",
                                  isSelected && "on",
                                  usedByOther && "used-other"
                                )}
                                title={
                                  usedByOther
                                    ? `"${ltr}" Paragraf ${part3UsedMap[ltr]} ga biriktirilgan`
                                    : `"${ltr}" variantini tanlash`
                                }
                              >
                                {ltr}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {isReviewMode && (
                      <div className="mt-2 pt-3 border-t-2 border-dashed border-[var(--paper-line)]">
                        <AiQuestionReviewCard explanation={toQuestionAiExplanation(currentPart, q, qIdx)} userAnswer={cur} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== PART 4: THE MYSTERIES OF THE DEEP OCEAN ==================== */}
        {currentPart.id === "part-4" && (
          <div className="split-view ratio-42-58 pt-0">
            {/* Left Pane: Comprehension Passage */}
            <div className="pane">
              <div
                className="paper-box p-5 sm:p-7 border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_#1a1a1a] bg-[#fffef8]"
                style={{ borderRadius: "var(--b1)" }}
              >
                {/* Passage Title - Short and direct */}
                <h2 className="text-xl sm:text-2xl font-black text-[#1a1a1a] tracking-tight pb-3 mb-4 border-b-2.5 border-dashed border-[var(--paper-line)]">
                  {currentPart.title}
                </h2>

                {/* Paragraphs - Clean authentic UI kit text with paragraph pills */}
                <div className="passage-text text-[15.5px] sm:text-[16.5px] leading-[1.85] font-bold text-[#1a1a1a] space-y-4">
                  {(currentPart as any).passage.split("\n\n").map((para: string, idx: number) => (
                    <p key={idx} className="m-0">
                      <span className="badge bp font-black text-xs px-2.5 py-0.5 border-2 border-[#1a1a1a] rounded-full shadow-[1.5px_1.5px_0_#1a1a1a] mr-2.5 align-baseline select-none">
                        ¶{idx + 1}
                      </span>
                      {para}
                    </p>
                  ))}
                </div>

                {/* Quick Question Jump Strip at Bottom of Passage */}
                <div className="mt-6 pt-3.5 border-t-2 border-dashed border-[var(--paper-line)]">
                  <div className="text-xs font-black uppercase text-[var(--paper-mut)] mb-2.5 flex items-center gap-1.5">
                    <BilimIcon name="target" size={15} />
                    <span>Savollarga tezkor o'tish (1–{(currentPart as any).questions.length}):</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(currentPart as any).questions.map((q: any, qIdx: number) => {
                      const cur = (answers[q.id] || "").trim();
                      const isAnswered = cur !== "";
                      const isAct = activeQuestionId === q.id;

                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setActiveQuestionId(q.id);
                            const el = document.getElementById(`q4-card-${q.id}`);
                            if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
                          }}
                          className={cn(
                            "badge font-black text-xs px-2.5 py-1 border-2 border-[#1a1a1a] transition-all cursor-pointer shadow-[1.5px_1.5px_0_#1a1a1a]",
                            isAct && "!bg-[#ff5722] !text-white !shadow-[2.5px_2.5px_0_#1a1a1a] scale-105",
                            !isAct && isAnswered && "!bg-[#b6ef88] !text-[#1a1a1a]",
                            !isAct && !isAnswered && "!bg-[#f5f2e4] !text-[#706f64]"
                          )}
                          style={{ borderRadius: "var(--w1)" }}
                          title={`Savol #${qIdx + 1}`}
                        >
                          #{qIdx + 1} {isAnswered && "✓"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Pane: 9 Questions (4 MCQ & 5 TFN) */}
            <div className="pane">
              {(currentPart as any).questions.map((q: any, qIdx: number) => {
                const cur = answers[q.id] || "";
                const isTFN = q.options?.includes("True") && q.options?.includes("False");
                const isActive = activeQuestionId === q.id;

                return (
                  <div
                    key={q.id}
                    id={`q4-card-${q.id}`}
                    onClick={() => setActiveQuestionId(q.id)}
                    className={cn(
                      "q-card cursor-pointer p-4 sm:p-5 border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] bg-[#fffef8] transition-all flex flex-col gap-3.5",
                      isActive && "active-q"
                    )}
                  >
                    {/* Question Card Header - Clean without redundant clear badge */}
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="q-num-pill">#{qIdx + 1}</span>
                        <span className="badge bp font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
                          <BilimIcon name={isTFN ? "target" : "quiz"} size={13} />
                          <span>{isTFN ? "True / False / Not Given" : "Variantlardan tanlang (A–D)"}</span>
                        </span>
                      </div>
                    </div>

                    {/* Question Prompt */}
                    <div className="q-text text-sm sm:text-[15.5px] font-black text-[#1a1a1a] leading-snug">
                      {q.prompt}
                    </div>

                    {/* Controls: TFN buttons or MCQ options */}
                    {isTFN ? (
                      <div className="tfn-row">
                        {["True", "False", "Not Given"].map((val) => {
                          const isSelected = cur === val;
                          const isCorrectVal = isReviewMode && q.correctAnswer === val;
                          const isUserWrongVal = isReviewMode && isSelected && !isCorrectVal;

                          return (
                            <button
                              key={val}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveQuestionId(q.id);
                                if (isSelected) {
                                  handleAnswerChange(q.id, "");
                                } else {
                                  handleAnswerChange(q.id, val);
                                  showToast(`📌 #${qIdx + 1}-savolga "${val}" tanlandi`);
                                }
                              }}
                              className={cn(
                                "tfn-btn",
                                val === "True" && isSelected && "on-true",
                                val === "False" && isSelected && "on-false",
                                val === "Not Given" && isSelected && "on-notgiven",
                                isReviewMode && isCorrectVal && "!bg-[#b6ef88] !border-[#2e7d32] !shadow-[4px_4px_0_#2e7d32]",
                                isReviewMode && isUserWrongVal && "!bg-[#ff8f85] !border-[#c62828] !shadow-[4px_4px_0_#c62828]"
                              )}
                            >
                              <span className="shrink-0">
                                {val === "True" ? (
                                  <BilimIcon name="sparkles" size={14} />
                                ) : val === "False" ? (
                                  <BilimIcon name="target" size={14} />
                                ) : (
                                  <BilimIcon name="search" size={14} />
                                )}
                              </span>
                              <span>{val}</span>
                              {isSelected && <span className="text-[11px] font-black">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5">
                        {q.options?.map((optTxt: string, oIdx: number) => {
                          const ltr = ["A", "B", "C", "D"][oIdx];
                          const isSelected = cur === optTxt;
                          const isCorrectOption = isReviewMode && q.correctAnswer === optTxt;
                          const isUserWrongSelected = isReviewMode && isSelected && !isCorrectOption;

                          return (
                            <button
                              key={optTxt}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveQuestionId(q.id);
                                if (isSelected) {
                                  handleAnswerChange(q.id, "");
                                } else {
                                  handleAnswerChange(q.id, optTxt);
                                  showToast(`📌 #${qIdx + 1}-savolga "${ltr}" varianti tanlandi`);
                                }
                              }}
                              className={cn(
                                "heading-blob-card py-2.5 px-3.5 border-[2.5px] border-[#1a1a1a] transition-all flex items-center justify-between gap-3 text-left cursor-pointer",
                                isSelected
                                  ? "!bg-[#ffd84d] !shadow-[4px_4px_0_#1a1a1a]"
                                  : "bg-[#fffef8] hover:bg-[#fffdf2]",
                                isReviewMode && isCorrectOption && "!bg-[#eefae6] !border-[#2e7d32] !shadow-[4px_4px_0_#2e7d32]",
                                isReviewMode && isUserWrongSelected && "!bg-[#fde8e8] !border-[#c62828] !shadow-[4px_4px_0_#c62828]"
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={cn(
                                    "variant-blob w-8 h-8 min-w-8 text-xs font-black",
                                    isSelected ? "!bg-[#ff5722] text-white" : "!bg-[#ffd84d] text-[#1a1a1a]",
                                    isReviewMode && isCorrectOption && "!bg-[#b6ef88] text-[#1a1a1a]",
                                    isReviewMode && isUserWrongSelected && "!bg-[#ff8f85] text-white"
                                  )}
                                >
                                  {ltr}
                                </span>
                                <span className="text-[13.5px] sm:text-[14px] font-black text-[#1a1a1a] leading-snug">
                                  {optTxt}
                                </span>
                              </div>

                              {/* Replaced Tanlandi badge with Tozalash button as requested */}
                              {isSelected && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAnswerChange(q.id, "");
                                    showToast(`🗑️ #${qIdx + 1}-savol javobi tozalandi`);
                                  }}
                                  className="badge br text-xs font-black px-2.5 py-1 border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] hover:bg-[#ff7b70] transition-all shrink-0 cursor-pointer"
                                  title="Javobni tozalash"
                                >
                                  Tozalash ×
                                </button>
                              )}
                              {isReviewMode && isCorrectOption && (
                                <span className="badge bg text-[11px] font-black px-2 py-0.5 border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] shrink-0">
                                  To'g'ri ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {isReviewMode && (
                      <div className="mt-2 pt-3 border-t-2 border-dashed border-[var(--paper-line)]">
                        <AiQuestionReviewCard explanation={toQuestionAiExplanation(currentPart, q, qIdx)} userAnswer={cur} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== PART 5: WHITE STORKS IN BRITAIN ==================== */}
        {currentPart.id === "part-5" && (
          <div className="split-view">
            {/* Left Pane: Passage */}
            <div className="pane">
              <div className="paper-box p-4 sm:p-6">
                <div className="passage-hero">
                  <span className="badge bg font-black text-xs px-3 py-1 flex items-center gap-1.5">
                    <BilimIcon name="book" size={16} />
                    <span>Asosiy Matn</span>
                  </span>
                  <span className="text-xs font-black tracking-widest text-[var(--paper-mut)] uppercase">
                    COMPREHENSION PASSAGE
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black mb-3">
                  {currentPart.title}
                </h2>

                <div className="passage-text text-sm sm:text-base leading-relaxed space-y-3.5">
                  {(currentPart as any).passage.split("\n\n").map((para: string, idx: number) => (
                    <p key={idx}>
                      <span className="badge b-paper font-black text-[11px] px-2 py-0.5 mr-2">
                        ¶{idx + 1}
                      </span>
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Pane: Questions (Q30..33 Short text, Q34..35 MCQ) */}
            <div className="pane">
              {(currentPart as any).questions.map((q: any, qIdx: number) => {
                const cur = answers[q.id] || "";
                const isMCQ = !!q.options;
                const isActive = activeQuestionId === q.id;

                return (
                  <div
                    key={q.id}
                    onClick={() => setActiveQuestionId(q.id)}
                    className={cn("q-card cursor-pointer", isActive && "active-q")}
                  >
                    <div className="q-head">
                      <span className="q-num-pill">#{qIdx + 1}</span>
                      <div className="q-text flex-1 font-black text-sm sm:text-base">{q.prompt}</div>
                    </div>

                    {isMCQ ? (
                      <div className="flex flex-col gap-2">
                        {q.options.map((optTxt: string, oIdx: number) => {
                          const ltr = ["A", "B", "C", "D"][oIdx];
                          return (
                            <button
                              key={optTxt}
                              type="button"
                              role="radio"
                              aria-checked={cur === optTxt}
                              onClick={() => {
                                setActiveQuestionId(q.id);
                                handleAnswerChange(q.id, optTxt);
                              }}
                              className="opt font-bold text-xs sm:text-sm"
                            >
                              <span className="opt-ltr font-black">{ltr}</span>
                              <span>{optTxt}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={cn("ig-card", cur.trim() && "filled-q")}>
                        <div className="ig-num">{qIdx + 1}</div>
                        <div className="ig-body">
                          <div className="ig-input-row py-1">
                            <BilimIcon name="pencil" size={18} />
                            <input
                              type="text"
                              className="ig-input"
                              value={cur}
                              placeholder="Bitta so'z yoki raqam yozing..."
                              onFocus={() => setActiveQuestionId(q.id)}
                              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {isReviewMode && (
                      <div className="mt-3 pt-3 border-t-2 border-dashed border-[var(--paper-line)]">
                        <AiQuestionReviewCard explanation={toQuestionAiExplanation(currentPart, q, qIdx)} userAnswer={cur} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* 4. PASTKI FOOTER PANEL */}
      <footer className="exam-footer">
        <div>
          {currentIndex > 0 ? (
            <button
              type="button"
              onClick={handlePrev}
              disabled={isTransitioning}
              className="btn out flex items-center gap-2"
            >
              <BilimIcon name="back" size={18} />
              <span>Oldingi</span>
            </button>
          ) : (
            <div className="w-20"></div>
          )}
        </div>

        {!isReviewMode ? (
          <div className="foot-prog-wrap flex flex-row items-center justify-center gap-3.5 w-full max-w-2xl mx-auto">
            <div className="bar flex-1 h-[26px]" title="Umumiy bajarilish ko'rsatkichi">
              <i style={{ width: `${overallProgressPercentage}%` }}></i>
            </div>
            <span className="badge by font-black text-xs sm:text-sm min-w-[56px] px-3.5 py-1 justify-center shrink-0 shadow-[2px_2px_0_#1a1a1a]">
              {overallProgressPercentage}%
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="badge bp font-black text-xs sm:text-sm px-4 py-1.5 flex items-center gap-2 shadow-[2px_2px_0_#1a1a1a]">
              <BilimIcon name="sparkles" size={16} />
              <span>Tekshirish rejimi (Review Mode) · AI Tahlil</span>
            </span>
          </div>
        )}

        <div>
          {currentIndex < parts.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={isTransitioning}
              className="btn gold flex items-center gap-2"
            >
              <span>Keyingi</span>
              <BilimIcon name="next" size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="btn green flex items-center gap-2"
            >
              <span>Yakunlash</span>
              <BilimIcon name="check" size={18} />
            </button>
          )}
        </div>
      </footer>

      {/* Toast Alert */}
      {toastMessage && (
        <div id="toasts" aria-live="polite">
          <div className="toast">{toastMessage}</div>
        </div>
      )}
    </div>
  );
}
