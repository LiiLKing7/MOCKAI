import { useCallback, useEffect, useRef, useState } from "react";
import { PageProps } from "../App";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { MockAiLogo } from "@/components/MockAiLogo";
import { assess, Assessment, WritingTask } from "@/lib/assessment";
import { loadWritingExam } from "@/lib/exam-loader";
import { getActiveUser, isNewPersonalRecord, saveTestResult } from "@/lib/storage";
import { PersonalRecordModal } from "@/components/PersonalRecordModal";

const WRITING_DURATION_SEC = 45 * 60;

function targetWordMin(lengthText: string): number {
  const match = /(\d+)/.exec(lengthText);
  return match ? Number(match[1]) : 120;
}

export default function WritingTest({ onNavigate }: PageProps) {
  const draftKey = "writing-draft-v2:" + getActiveUser()?.id;
  const [tasks, setTasks] = useState<WritingTask[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [answers, setAnswers] = useState<string[]>(["", ""]);
  const [timeLeft, setTimeLeft] = useState(WRITING_DURATION_SEC);
  const [result, setResult] = useState<Assessment>();
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  const fetchFreshTasks = useCallback(async () => {
    setLoadingTasks(true);
    setLoadError("");
    setResult(undefined);
    setError("");
    try {
      const fresh = await loadWritingExam();
      setTasks(fresh);
      setAnswers(fresh.map(() => ""));
      setActiveIndex(0);
      setTimeLeft(WRITING_DURATION_SEC);
      sessionStorage.setItem(draftKey, JSON.stringify({ tasks: fresh, answers: fresh.map(() => "") }));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Yangi writing topshiriqlarini yuklab bo‘lmadi.");
    } finally {
      setLoadingTasks(false);
    }
  }, [draftKey]);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (
        saved &&
        Array.isArray(saved.tasks) &&
        saved.tasks.length === 2 &&
        Array.isArray(saved.answers) &&
        saved.answers.length === 2
      ) {
        setTasks(saved.tasks);
        setAnswers(saved.answers);
        setLoadingTasks(false);
        return;
      }
    } catch {}
    void fetchFreshTasks();
  }, [draftKey, fetchFreshTasks]);

  useEffect(() => {
    if (loadingTasks || loadError || result || tasks.length === 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [loadingTasks, loadError, result, tasks.length]);

  function edit(index: number, value: string) {
    const next = answers.map((a, i) => (i === index ? value : a));
    setAnswers(next);
    sessionStorage.setItem(draftKey, JSON.stringify({ tasks, answers: next }));
  }

  async function submit() {
    if (pending.current || result || tasks.length === 0) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const evidence = tasks.map((t, i) => ({ task: t.prompt, targetWords: t.length, response: answers[i] }));
      const grade = await assess("writing", JSON.stringify(evidence));
      const isRecord = isNewPersonalRecord("writing", grade.score);
      saveTestResult({
        rating75: grade.score,
        testType: "writing",
        title: "Writing · Xat va insho",
        score: grade.score,
        total: 75,
        percentage: Math.round((grade.score / 75) * 100),
        cefrLevel: grade.level,
        details: { feedback: grade.parts.map((p) => p.feedback).join("\n") },
      });
      setResult(grade);
      if (isRecord) setShowRecordModal(true);
      sessionStorage.removeItem(draftKey);
    } catch {
      setError("Baholash yakunlanmadi. Javoblaringiz saqlandi. Qayta urinib ko‘ring.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const activeTask = tasks[activeIndex];
  const activeAnswer = answers[activeIndex] || "";
  const activeWords = activeAnswer.trim().split(/\s+/).filter(Boolean).length;
  const activeTargetMin = activeTask ? targetWordMin(activeTask.length) : 100;
  const activeProgress = Math.min(100, Math.round((activeWords / activeTargetMin) * 100));

  return (
    <div className="reading-paper-container h-screen overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--paper-ink)] select-none">
      {/* TOP NAVBAR */}
      <header className="anim-paper-header shrink-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-3 sm:px-6 py-2 flex items-center justify-between gap-4">
        <div
          onClick={() => !busy && onNavigate("dashboard")}
          className="cursor-pointer transition-opacity duration-150"
          title="Bosh sahifaga qaytish"
        >
          <MockAiLogo size={42} withText={true} textSize="md" />
        </div>

        <div className="flex items-center gap-3">
          <div
            className="px-3.5 py-1.5 bg-[var(--paper-card)] border-2 border-[var(--paper-ink)] shadow-[2px_2px_0_var(--paper-ink)] flex items-center gap-2 font-black"
            style={{ borderRadius: "var(--w1)" }}
          >
            <BilimIcon name="clock" size={20} />
            <span className="font-mono text-base sm:text-lg tabular-nums">{formatTime(timeLeft)}</span>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => onNavigate("dashboard")}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "14px", padding: "7px 14px" }}
          >
            <BilimIcon name="back" size={18} />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        </div>
      </header>

      {loadingTasks ? (
        <main className="flex-1 min-h-0 p-[6px] flex items-center justify-center">
          <div
            className="paper-box p-8 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] max-w-lg w-full text-center space-y-4"
            style={{ borderRadius: "var(--w1)" }}
          >
            <div className="flex justify-center">
              <div
                className="paper-icon-blob"
                style={{ width: "64px", height: "64px", background: "var(--paper-y)", borderWidth: "3px" }}
              >
                <BilimIcon name="pencil" size={36} />
              </div>
            </div>
            <h2 className="text-2xl sm:text-[28px] font-black text-[var(--paper-ink)] m-0">
              Writing topshiriqlari tayyorlanmoqda...
            </h2>
            <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] m-0">
              Rasmiy xat va dalilli insho shartlari yuklanmoqda.
            </p>
          </div>
        </main>
      ) : loadError || tasks.length === 0 || !activeTask ? (
        <main className="flex-1 min-h-0 p-[6px] flex items-center justify-center">
          <div
            className="paper-box p-8 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] max-w-lg w-full text-center space-y-4"
            style={{ borderRadius: "var(--w2)" }}
          >
            <p role="alert" className="text-base font-black text-[#c62828] m-0">
              {loadError || "Topshiriqlarni yuklab bo‘lmadi."}
            </p>
            <button
              type="button"
              onClick={() => void fetchFreshTasks()}
              className="btn gold font-black cursor-pointer"
              style={{ fontSize: "16px", padding: "10px 18px" }}
            >
              Qayta yuklash
            </button>
          </div>
        </main>
      ) : result ? (
        <main className="w-full flex-1 min-h-0 overflow-hidden p-[6px] flex flex-col">
          <div
            className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
            style={{ borderRadius: "var(--w2)" }}
          >
            {/* Result Hero Card */}
            <div
              className="shrink-0 p-4 sm:p-5 bg-[var(--paper-y)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] flex items-center gap-4"
              style={{ borderRadius: "var(--w1)" }}
            >
              <div
                className="paper-icon-blob shrink-0 flex flex-col items-center justify-center"
                style={{ width: "76px", height: "76px", background: "#fffef8", borderWidth: "3px" }}
              >
                <span className="text-2xl font-black text-[var(--paper-ink)] leading-none">
                  {result.level}
                </span>
                <span className="text-xs font-black text-[var(--paper-mut)] mt-0.5">
                  {result.score}/75
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-black text-[var(--paper-ink)] m-0 leading-tight">
                  AI Writing Natijasi
                </h2>
                <p className="text-sm sm:text-base font-bold text-[var(--paper-ink)]/80 m-0 mt-1">
                  Har ikkala topshiriq CEFR mezonlari bo‘yicha baholandi.
                </p>
              </div>
            </div>

            {/* Per-Part Feedback Grid */}
            <div role="status" className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {result.parts.map((p, idx) => (
                <article
                  key={p.label}
                  className="p-5 bg-[var(--paper-soft)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] space-y-2"
                  style={{ borderRadius: idx === 0 ? "var(--w1)" : "var(--w2)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-lg sm:text-xl font-black text-[var(--paper-o)]">{p.label}</b>
                    <span className="text-lg font-black text-[var(--paper-ink)] tabular-nums">
                      {p.score}/{p.max}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base font-bold text-[var(--paper-ink)] m-0 leading-relaxed select-text">
                    {p.feedback}
                  </p>
                </article>
              ))}
            </div>

            {/* Return to Dashboard Button */}
            <div className="shrink-0 pt-3 flex items-center justify-end border-t-2 border-dashed border-[var(--paper-ink)]/20">
              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="btn purple font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
                style={{
                  borderRadius: "var(--w1)",
                  fontSize: "16px",
                  padding: "10px 18px",
                  gap: "8px",
                }}
              >
                <BilimIcon name="home" size={21} />
                <span>Dashboardga qaytish</span>
              </button>
            </div>
          </div>

          <PersonalRecordModal
            open={showRecordModal}
            score={result.score}
            maxScore={75}
            level={result.level}
            userName={getActiveUser()?.fullName || "O'quvchi"}
            skillLabel="Writing"
            onClose={() => setShowRecordModal(false)}
          />
        </main>
      ) : (
        <main className="w-full flex-1 min-h-0 overflow-hidden p-[6px] flex flex-col">
          <div
            className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 w-full h-full min-h-0 overflow-hidden anim-paper-passage"
            style={{ borderRadius: "var(--w1)" }}
          >
            {/* Hero Header + Task Switcher */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="paper-icon-blob shrink-0"
                  style={{
                    width: "64px",
                    height: "64px",
                    background: activeIndex === 0 ? "var(--paper-y)" : "var(--paper-p)",
                    borderWidth: "3px",
                    boxShadow: "3px 3px 0 var(--paper-ink)",
                  }}
                >
                  <BilimIcon name="pencil" size={36} />
                </div>
                <div className="space-y-1 min-w-0">
                  <h1 className="text-2xl sm:text-[32px] font-black text-[var(--paper-ink)] tracking-tight leading-none m-0">
                    Task {activeIndex + 1} · {activeTask.title}
                  </h1>
                  <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] leading-snug m-0">
                    Tavsiya etilgan hajm: {activeTask.length} so‘z
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {tasks.map((t, idx) => (
                  <button
                    key={`${t.title}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`btn font-black cursor-pointer ${
                      activeIndex === idx ? (idx === 0 ? "yellow" : "purple") : "out"
                    }`}
                    style={{
                      borderRadius: idx === 0 ? "var(--w1)" : "var(--w2)",
                      fontSize: "15px",
                      padding: "9px 14px",
                    }}
                  >
                    Task {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Box */}
            <div
              className="shrink-0 p-4 bg-[var(--paper-soft)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] space-y-1.5"
              style={{ borderRadius: "var(--w2)" }}
            >
              <h3 className="font-black text-base sm:text-lg text-[var(--paper-o)] m-0">
                Topshiriq sharti:
              </h3>
              <p lang="en" className="text-sm sm:text-base font-bold text-[var(--paper-ink)] m-0 leading-snug select-text">
                {activeTask.prompt}
              </p>
            </div>

            {/* Writing Textarea */}
            <textarea
              id={"task-" + activeIndex}
              aria-label={activeTask.title}
              lang="en"
              maxLength={14000}
              readOnly={busy}
              value={activeAnswer}
              onChange={(e) => edit(activeIndex, e.target.value)}
              placeholder="Javobingizni ingliz tilida shu yerga yozing..."
              className="flex-1 min-h-0 w-full p-4 border-[3px] border-[var(--paper-ink)] bg-[#fffef8] text-base font-bold text-[var(--paper-ink)] leading-relaxed resize-none select-text focus:outline-none focus:shadow-[4px_4px_0_#ff5722]"
              style={{ borderRadius: "var(--w1)" }}
            />

            {error && (
              <p role="alert" className="shrink-0 text-sm font-black text-[#c62828] m-0">
                {error}
              </p>
            )}

            {/* Footer Word Count, Progress & Actions */}
            <div className="shrink-0 pt-3 border-t-2 border-dashed border-[var(--paper-ink)]/20 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-[220px]">
                <span className="text-sm sm:text-base font-black text-[var(--paper-ink)] tabular-nums shrink-0">
                  {activeWords} so‘z · {activeTask.length}
                </span>
                <div className="paper-progress-bar flex-1 h-3.5 max-w-xs">
                  <div className="paper-progress-fill" style={{ width: `${activeProgress}%` }} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveIndex(activeIndex === 0 ? 1 : 0)}
                  className="btn out font-black flex items-center justify-center cursor-pointer"
                  style={{
                    borderRadius: "var(--w2)",
                    fontSize: "16px",
                    padding: "10px 15px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name={activeIndex === 0 ? "next" : "back"} size={21} />
                  <span>{activeIndex === 0 ? "Keyingi topshiriq" : "1-topshiriqqa qaytish"}</span>
                </button>

                <button
                  type="button"
                  disabled={busy || !answers.every((a) => a.trim())}
                  onClick={submit}
                  className="btn yellow font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer disabled:opacity-50"
                  style={{
                    borderRadius: "var(--w1)",
                    fontSize: "16px",
                    padding: "10px 16px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="check" size={21} />
                  <span>{busy ? "Tekshirilmoqda…" : "AI bilan tekshirish"}</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
