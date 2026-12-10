import { useState, useEffect, useRef } from "react";
import { ListeningPart } from "@/data/listening-test-1";
import { loadListeningExam, prefetchExam, synthesizeListeningAudio } from "@/lib/exam-loader";
import { AudioPlayer } from "@/components/listening/audio-player";
import { ResultsSummary } from "@/components/reading/results-summary";
import { PageProps } from "../App";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { PaperFlame } from "@/components/PaperFlame";
import { MockAiLogo } from "@/components/MockAiLogo";
import { getTestHistory, getActiveUser, UserProfileData } from "@/lib/storage";
import { cn } from "@/lib/utils";

const TEST_DURATION_MS = 40 * 60 * 1000; // 40 minutes for listening

interface ListeningHistoryItem {
  title: string; date: string; score: number; total: number; pct: number; level: string; time: string; isTop: boolean;
}

export default function ListeningTestPage({ onNavigate, theme, toggleTheme }: PageProps) {
  const draftKey = "listening-test-dynamic:" + getActiveUser()?.id;
  const [resume] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (
        saved &&
        typeof saved.id === "string" &&
        Number.isFinite(saved.end) &&
        Array.isArray(saved.parts) &&
        saved.parts.length > 0 &&
        saved.answers &&
        typeof saved.answers === "object"
      ) {
        return saved;
      }
    } catch {}
    return null;
  });
  const [parts, setParts] = useState<ListeningPart[]>(resume?.parts || []);
  const [loadingExam, setLoadingExam] = useState(false);
  const [loadError, setLoadError] = useState("");
  const blobUrlsRef = useRef<string[]>([]);
  const hydratedResumeRef = useRef(false);
  const runIdRef = useRef(0);
  const [end, setEnd] = useState<number>(resume?.end || 0);
  const [attemptId, setAttemptId] = useState(() => resume?.id || crypto.randomUUID());
  const [activeTab, setActiveTab] = useState(resume?.parts?.[0]?.id || "part-1");
  const [answers, setAnswers] = useState<Record<string, string>>(resume?.answers || {});
  const [isFinished, setIsFinished] = useState(false);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [isStarted, setIsStarted] = useState(!!resume);
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [recentListeningTests, setRecentListeningTests] = useState<ListeningHistoryItem[]>([]);
  const [listeningStats, setListeningStats] = useState({ avgPct: 0, bestScore: 0, count: 0, avgLevel: "—" });

  const revokeBlobUrls = () => {
    blobUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    blobUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeBlobUrls();
  }, []);

  useEffect(() => {
    if (!isStarted) prefetchExam("listening");
    const activeUser = getActiveUser();
    setUser(activeUser);
    try {
      const history = getTestHistory();
      const userListening = history.filter(
        (item) => item.testType === "listening" && item.userId === activeUser?.id
      );
      const avgPct = userListening.length
        ? Math.round(userListening.reduce((acc, i) => acc + i.percentage, 0) / userListening.length)
        : 0;
      const bestScore = userListening.length
        ? Math.max(...userListening.map((i) => i.rating75 ?? i.score))
        : 0;
      setListeningStats({
        avgPct,
        bestScore,
        count: userListening.length,
        avgLevel: userListening[0]?.cefrLevel || "—",
      });

      const savedListening = userListening.map((item) => {
        const d = new Date(item.date);
        const isToday = new Date().toDateString() === d.toDateString();
        const dateStr = isToday
          ? `Bugun, ${d.toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" })}`
          : d.toLocaleDateString("uz-UZ", { day: "numeric", month: "long" });
        const timeSpent = item.timeSpentSeconds
          ? `${Math.floor(item.timeSpentSeconds / 60)}:${(item.timeSpentSeconds % 60)
              .toString()
              .padStart(2, "0")} daqiqa`
          : "—";
        return {
          title: item.title || "CEFR Listening Practice Test",
          date: dateStr,
          score: item.score,
          total: item.total,
          pct: item.percentage,
          level: item.cefrLevel || "B2",
          time: timeSpent,
          isTop: item.percentage >= 83,
        };
      });

      setRecentListeningTests(savedListening.slice(0, 3));
    } catch {
      setRecentListeningTests([]);
    }
  }, []);

  // Re-synthesize audio if resumed from sessionStorage without active blob URLs
  useEffect(() => {
    if (!resume || hydratedResumeRef.current || !isStarted || !parts.length) return;
    hydratedResumeRef.current = true;
    if (parts.some((p) => !p.audioSrc && p.script)) {
      void (async () => {
        const hydrated = await Promise.all(
          parts.map(async (p) => {
            if (p.audioSrc || !p.script) return p;
            const url = await synthesizeListeningAudio(p.script);
            if (url) blobUrlsRef.current.push(url);
            return { ...p, audioSrc: url };
          })
        );
        setParts(hydrated);
      })();
    }
  }, [isStarted]);

  // Timer state
  const [timeLeft, setTimeLeft] = useState<number>(() => TEST_DURATION_MS / 1000);

  const currentPartIndex = parts.findIndex((p) => p.id === activeTab);
  const currentPart = parts[currentPartIndex] || parts[0];

  const totalQuestions = parts.reduce((acc, p) => acc + p.questions.length, 0);
  const answeredCount = Object.keys(answers).length;
  const progressPercentage = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  async function startFreshListeningTest() {
    if (loadingExam) return;
    const runId = ++runIdRef.current;
    setLoadingExam(true);
    setLoadError("");
    revokeBlobUrls();
    try {
      const generated = await loadListeningExam();
      if (runId !== runIdRef.current) return;
      const first = generated[0];
      const firstAudio = first?.script ? await synthesizeListeningAudio(first.script) : "";
      if (runId !== runIdRef.current) {
        if (firstAudio) URL.revokeObjectURL(firstAudio);
        return;
      }
      if (firstAudio) blobUrlsRef.current.push(firstAudio);

      const initialParts = generated.map((p, idx) =>
        idx === 0 ? { ...p, audioSrc: firstAudio } : { ...p, audioSrc: "" }
      );
      setParts(initialParts);
      setAttemptId(crypto.randomUUID());
      setAnswers({});
      setIsFinished(false);
      setIsReviewMode(false);
      setActiveTab(initialParts[0]?.id || "part-1");
      setEnd(Date.now() + TEST_DURATION_MS);
      setTimeLeft(TEST_DURATION_MS / 1000);
      setIsStarted(true);
      setLoadingExam(false);

      // Synthesize remaining parts in background without blocking entry
      generated.slice(1).forEach((part, offset) => {
        if (!part.script) return;
        const targetIndex = offset + 1;
        void synthesizeListeningAudio(part.script).then((url) => {
          if (!url) return;
          if (runId !== runIdRef.current) {
            URL.revokeObjectURL(url);
            return;
          }
          blobUrlsRef.current.push(url);
          setParts((prev) =>
            prev.map((item, idx) => (idx === targetIndex ? { ...item, audioSrc: url } : item))
          );
        });
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Yangi listening testini yuklab bo‘lmadi.");
      setLoadingExam(false);
    }
  }

  useEffect(() => {
    if (isFinished || !isStarted) return;

    const tick = () => {
      const remaining = Math.max(0, Math.floor((end - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        handleFinish();
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isFinished, isStarted, end]);

  useEffect(() => {
    if (isStarted && !isFinished && end > Date.now() && parts.length > 0) {
      const persistParts = parts.map(({ audioSrc: _drop, ...rest }) => ({ ...rest, audioSrc: "" }));
      sessionStorage.setItem(draftKey, JSON.stringify({ id: attemptId, end, answers, parts: persistParts }));
    }
  }, [draftKey, attemptId, end, answers, parts, isStarted, isFinished]);

  const handleFinish = () => {
    setIsFinished(true);
    sessionStorage.removeItem(draftKey);
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Start Screen: Persistent Navbar + Screen-Filling 2-Column Layout (No Scroll)
  if (!isStarted) {
    return (
      <div className="reading-paper-container h-screen overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--paper-ink)] select-none">
        {/* PERSISTENT TOP NAVBAR */}
        <header className="shrink-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-3 sm:px-6 py-2 flex items-center justify-between">
          <div
            onClick={() => onNavigate("dashboard")}
            className="cursor-pointer transition-opacity duration-150"
            title="Bosh sahifaga qaytish"
          >
            <MockAiLogo size={42} withText={true} textSize="md" />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="btn out sm font-black gap-2 cursor-pointer"
              style={{ fontSize: "14px", padding: "7px 14px" }}
              title="Bosh sahifaga qaytish"
            >
              <BilimIcon name="back" size={17} />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
          </div>
        </header>

        {/* 2-COLUMN WORKSPACE: 6px from edges, locked to viewport height */}
        <main className="w-full flex-1 min-h-0 overflow-hidden p-[6px] grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* LEFT COLUMN: INTRODUCTION COMPONENT */}
          <div className="lg:col-span-5 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w1)" }}
            >
              <div className="space-y-4">
                {/* Header Icon + Title */}
                <div className="flex items-center gap-4">
                  <div
                    className="paper-icon-blob shrink-0"
                    style={{
                      width: "64px",
                      height: "64px",
                      background: "var(--paper-p)",
                      borderWidth: "3px",
                      boxShadow: "3px 3px 0 var(--paper-ink)",
                    }}
                  >
                    <BilimIcon name="headphones" size={36} />
                  </div>
                  <div className="space-y-1">
                    <h1 className="text-3xl sm:text-[34px] font-black text-[var(--paper-ink)] tracking-tight leading-none m-0">
                      Listening Test
                    </h1>
                    <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] leading-snug m-0">
                      Ushbu test 40 daqiqa davom etadi. Har bir audio yozuv faqat bir marta ijro etiladi.
                    </p>
                  </div>
                </div>

                {/* Instructions Box (Ko'rsatmalar) */}
                <div
                  className="p-4 sm:p-5 bg-[var(--paper-soft)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] space-y-3"
                  style={{ borderRadius: "var(--w1)" }}
                >
                  <h3 className="font-black text-base sm:text-lg uppercase tracking-wide text-[var(--paper-o)] m-0">
                    Ko'rsatmalar:
                  </h3>
                  <ul className="space-y-2.5 text-sm sm:text-[15px] font-bold text-[var(--paper-ink)] pl-1 m-0">
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[-8deg]"
                        style={{ borderRadius: "58% 42% 46% 54% / 44% 58% 42% 56%" }}
                      />
                      <span>Audioni diqqat bilan eshiting va savollarni o'qing.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[10deg]"
                        style={{ borderRadius: "43% 57% 55% 45% / 56% 42% 58% 44%" }}
                      />
                      <span>Har bir savol uchun to'g'ri deb bilgan variantni belgilang.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[-5deg]"
                        style={{ borderRadius: "52% 48% 40% 60% / 48% 55% 45% 52%" }}
                      />
                      <span>Tayyor bo'lganingizda <b>"Testni Boshlash"</b> tugmasini bosing.</span>
                    </li>
                  </ul>
                </div>

                {/* Hardware Tip Card */}
                <div
                  className="p-4 bg-[#fffdf0] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center gap-4 text-sm font-bold text-[var(--paper-ink)]"
                  style={{ borderRadius: "var(--w2)" }}
                >
                  <div
                    className="paper-icon-blob shrink-0"
                    style={{
                      width: "46px",
                      height: "46px",
                      background: "var(--paper-y)",
                      borderWidth: "2px",
                      borderRadius: "55% 45% 58% 42% / 42% 56% 44% 58%",
                    }}
                  >
                    <BilimIcon name="volume" size={24} />
                  </div>
                  <div className="leading-snug">
                    <b className="block font-black text-base sm:text-[17px] text-[var(--paper-o)] mb-1">
                      Quloqchin tavsiyasi:
                    </b>
                    Audio tiniqligini eng yuqori darajada eshitish va chalg'imaslik uchun quloqchin taqish tavsiya etiladi.
                  </div>
                </div>
                {loadError && (
                  <p role="alert" className="text-sm font-black text-[#c62828] m-0">
                    {loadError}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-[var(--paper-ink)]/20">
                <button
                  type="button"
                  disabled={loadingExam}
                  onClick={() => onNavigate("dashboard")}
                  className="btn out font-black flex items-center justify-center cursor-pointer"
                  style={{
                    borderRadius: "var(--w1)",
                    fontSize: "16px",
                    padding: "10px 15px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="back" size={21} />
                  <span>Orqaga</span>
                </button>
                <button
                  type="button"
                  disabled={loadingExam}
                  onClick={() => void startFreshListeningTest()}
                  className="btn purple font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer disabled:opacity-60"
                  style={{
                    borderRadius: "var(--w2)",
                    fontSize: "16px",
                    padding: "10px 15px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="play" size={21} />
                  <span>{loadingExam ? "Yangi audio tayyorlanmoqda..." : "Testni Boshlash"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: O'ZLASHTIRISH VA NATIJALAR TARIXI */}
          <div className="lg:col-span-7 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w2)" }}
            >
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b-[2.5px] border-dashed border-[var(--paper-ink)]/20 pb-3">
                  <div>
                    <h2 className="text-2xl sm:text-[28px] font-black text-[var(--paper-ink)] m-0 tracking-tight flex items-center gap-2.5 leading-tight">
                      <BilimIcon name="bar" size={28} />
                      <span>Listening O'zlashtirish & Natijalar</span>
                    </h2>
                    <p className="text-sm font-bold text-[var(--paper-mut)] m-0 mt-1">
                      Oldingi sinovlar statistikasi va ko'nikmalar tahlili
                    </p>
                  </div>
                </div>

                {/* Quick Metrics Row */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      label: "ANIQLIK",
                      value: <>{listeningStats.avgPct}%</>,
                      desc: listeningStats.count ? `O'rtacha ${listeningStats.avgLevel}` : "Hali urinish yo'q",
                      descColor: "text-purple-700",
                      iconEl: <BilimIcon name="target" size={34} />,
                      bg: "bg-[#f5eeff]",
                      radius: "var(--w1)",
                    },
                    {
                      label: "TOP BALL",
                      value: (
                        <>
                          {listeningStats.bestScore} <span className="text-sm font-bold text-[var(--paper-mut)]">/ 75</span>
                        </>
                      ),
                      desc: "Shaxsiy Rekord",
                      descColor: "text-amber-700",
                      iconEl: <PaperFlame size={34} isRecord={listeningStats.bestScore > 0} />,
                      bg: "bg-[#fffbe8]",
                      radius: "var(--w2)",
                    },
                    {
                      label: "TOPSHIRILDI",
                      value: <>{listeningStats.count} ta</>,
                      desc: "Mock sinovlar",
                      descColor: "text-blue-700",
                      iconEl: <BilimIcon name="book" size={34} />,
                      bg: "bg-[#eaf4ff]",
                      radius: "var(--w1)",
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`p-3.5 sm:p-4 ${m.bg} border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex flex-col justify-between gap-2`}
                      style={{ borderRadius: m.radius }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] leading-none">
                            {m.value}
                          </div>
                          <span className={`block text-xs sm:text-[13px] font-bold ${m.descColor} mt-1.5`}>
                            {m.desc}
                          </span>
                        </div>
                        <div className="shrink-0">{m.iconEl}</div>
                      </div>

                      <div className="text-xs sm:text-sm font-black text-[var(--paper-ink)] uppercase tracking-wider leading-none">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* History List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black uppercase text-[var(--paper-ink)] flex items-center gap-2">
                      <BilimIcon name="clock" size={18} />
                      <span>Oldingi Sinovlar Tarixi</span>
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[var(--paper-mut)]">
                      {recentListeningTests.length ? `Oxirgi ${recentListeningTests.length} ta test` : "Hali natija yo‘q"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {recentListeningTests.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 sm:p-4 bg-[var(--paper-soft)] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center justify-between gap-3"
                        style={{ borderRadius: "var(--w2)" }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm sm:text-base font-black text-[var(--paper-ink)] truncate">
                              {item.title}
                            </span>
                            {item.isTop && (
                              <span className="badge by font-black text-[11px] px-2 py-0.5 shadow-[1.5px_1.5px_0_#1a1a1a]">
                                Rekord
                              </span>
                            )}
                          </div>
                          <div className="text-xs sm:text-[13px] font-bold text-[var(--paper-mut)] flex items-center gap-2 mt-1">
                            <span>{item.date}</span>
                            <span>•</span>
                            <span>{item.time.includes("daqiqa") ? item.time : `${item.time} daqiqa`}</span>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0">
                          <div className="text-right">
                            <div className="text-base sm:text-lg font-black text-[var(--paper-ink)] leading-tight">
                              {item.score}/{item.total}
                            </div>
                            <div className="text-xs font-bold text-[var(--paper-mut)]">
                              {item.pct}%
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Motivational Note */}
              <div
                className="p-3.5 sm:p-4 bg-[var(--paper-y)] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center gap-2.5 text-sm sm:text-[15px] font-black text-[var(--paper-ink)]"
                style={{ borderRadius: "var(--w1)" }}
              >
                <BilimIcon name="flame" size={22} />
                <span>
                  {listeningStats.bestScore > 0
                    ? `Har safar yangi audio test yuklanadi — ${listeningStats.bestScore} ballik rekordingizni yangilang!`
                    : "Har safar yangi audio va savollar yuklanadi — birinchi sinovni boshlang!"}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Finished Screen (Same ResultsSummary UI as ReadingTest)
  if (isFinished && !isReviewMode) {
    return (
      <ResultsSummary
        attemptId={attemptId}
        parts={parts}
        answers={answers}
        onNavigate={onNavigate}
        testType="listening"
        timeSpentSeconds={Math.max(1, Math.floor(TEST_DURATION_MS / 1000 - timeLeft))}
        totalDurationSeconds={Math.floor(TEST_DURATION_MS / 1000)}
        onReview={() => {
          setIsReviewMode(true);
          setActiveTab(parts[0].id);
        }}
      />
    );
  }

  // Active Listening Test Screen
  return (
    <div className="reading-paper-container min-h-screen flex flex-col bg-[var(--paper)] text-[var(--paper-ink)]">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-3 sm:px-6 py-2 flex items-center justify-between gap-4">
        <div
          onClick={() => onNavigate("dashboard")}
          className="cursor-pointer transition-opacity duration-150 select-none"
          title="Bosh sahifaga qaytish"
        >
          <MockAiLogo size={42} withText={true} textSize="md" />
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <BilimIcon name="volume" size={22} />
          <span className="font-black text-base sm:text-lg text-[var(--paper-ink)] tracking-tight">
            Part {currentPart.partNumber}: Audio Tinglash
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={cn(
              "px-3.5 py-1.5 border-2 border-[var(--paper-ink)] shadow-[2px_2px_0_var(--paper-ink)] flex items-center gap-2 font-black",
              timeLeft <= 180
                ? "bg-[var(--paper-r)] animate-pulse"
                : "bg-[var(--paper-card)]"
            )}
            style={{ borderRadius: "var(--w1)" }}
          >
            <BilimIcon name="clock" size={20} />
            <span className="font-mono text-base sm:text-lg">{formatTime(timeLeft)}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isReviewMode) {
                setIsReviewMode(false);
              } else {
                onNavigate("dashboard");
              }
            }}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "15px", padding: "8px 14px" }}
            title={isReviewMode ? "Natijalarga qaytish" : "Dashboardga qaytish"}
          >
            <BilimIcon name="back" size={19} />
            <span className="hidden sm:inline">{isReviewMode ? "Natijalarga qaytish" : "Chiqish"}</span>
          </button>
        </div>
      </header>

      {/* Part Navigation Tabs Strip */}
      <div className="bg-[var(--paper-soft)] border-b-[3px] border-[var(--paper-ink)] px-4 sm:px-6 pt-3 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-end gap-2 min-w-max">
          {parts.map((p) => {
            const isActive = p.id === activeTab;
            const isCompleted = p.questions.every((q) => answers[q.id]?.trim());

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveTab(p.id)}
                className={cn("paper-tab-btn flex items-center gap-2 text-sm sm:text-base font-black", isActive && "active")}
              >
                <span>Part {p.partNumber}</span>
                {isCompleted && !isActive && (
                  <BilimIcon name="check" size={18} className="shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex items-center gap-2 pb-2.5 text-sm font-black text-[var(--paper-ink)]">
          <span className="text-[var(--paper-mut)]">Javoblar:</span>
          <span>
            {answeredCount} / {totalQuestions}
          </span>
        </div>
      </div>

      {/* Audio Player Bar (Replaces Question Quick-Jump Bar) */}
      <div className="sticky top-[59px] z-30 bg-[var(--paper)] px-4 sm:px-6 py-2.5 border-b-2 border-dashed border-[var(--paper-ink)] shadow-[0_2px_0_rgba(26,26,26,0.08)]">
        <div className="max-w-5xl mx-auto">
          <AudioPlayer src={currentPart?.audioSrc || ""} script={currentPart?.script} variant="bar" />
        </div>
      </div>

      {/* Main Body */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* Questions List */}
        <div className="space-y-5">
          {currentPart.questions.map((q, qIdx) => {
            return (
              <div
                key={q.id}
                id={`q-${q.id}`}
                className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[2.5px] border-[var(--paper-ink)] shadow-[4px_4px_0_var(--paper-ink)] space-y-4"
                style={{ borderRadius: qIdx % 2 === 0 ? "var(--w1)" : "var(--w2)" }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="paper-icon-blob shrink-0 font-black text-base text-white"
                    style={{
                      width: "40px",
                      height: "40px",
                      background: "var(--paper-o)",
                      borderWidth: "2px",
                    }}
                  >
                    #{q.number}
                  </span>
                  <h3 className="font-black text-lg sm:text-xl text-[var(--paper-ink)] leading-snug m-0">
                    {q.question}
                  </h3>
                </div>

                {/* Option Choices */}
                <div className="space-y-2.5 pt-1">
                  {q.options.map((opt, i) => {
                    const isSelected = answers[q.id] === opt;
                    const optionThemes = [
                      { card: "bg-[#f5eeff]", blob: "bg-[var(--paper-p)]" },
                      { card: "bg-[#eaf4ff]", blob: "bg-[var(--paper-b)]" },
                      { card: "bg-[#fffbe8]", blob: "bg-[var(--paper-y)]" },
                      { card: "bg-[#f5f2e4]", blob: "bg-[var(--paper-soft)]" },
                    ];
                    const theme = optionThemes[i % optionThemes.length];

                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleAnswerChange(q.id, opt)}
                        className={cn(
                          "paper-opt flex items-center justify-between gap-4",
                          !isSelected && theme.card,
                          isSelected && "selected"
                        )}
                        style={{ borderRadius: i % 2 === 0 ? "var(--w2)" : "var(--w1)" }}
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={cn(
                              "w-9 h-9 border-2 border-[var(--paper-ink)] flex items-center justify-center font-black text-sm sm:text-base shrink-0 shadow-[1.5px_1.5px_0_var(--paper-ink)]",
                              isSelected
                                ? "bg-[var(--paper-o)] text-white"
                                : `${theme.blob} text-[var(--paper-ink)]`
                            )}
                            style={{
                              borderRadius:
                                i % 3 === 0
                                  ? "47% 53% 40% 60% / 56% 40% 60% 44%"
                                  : i % 3 === 1
                                  ? "55% 45% 58% 42% / 42% 56% 44% 58%"
                                  : "44% 56% 52% 48% / 54% 46% 52% 48%",
                            }}
                          >
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="text-base sm:text-[17px] font-bold text-[var(--paper-ink)] text-left">
                            {opt}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Sticky Bottom Actions Bar */}
      <footer className="sticky bottom-0 left-0 right-0 z-40 bg-[var(--paper)] border-t-2 border-[var(--paper-ink)] p-3 sm:p-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (currentPartIndex > 0) {
                setActiveTab(parts[currentPartIndex - 1].id);
              }
            }}
            disabled={currentPartIndex === 0}
            className={cn(
              "btn out w-full sm:w-auto font-black flex items-center justify-center cursor-pointer",
              currentPartIndex === 0 ? "invisible" : ""
            )}
            style={{
              borderRadius: "var(--w1)",
              fontSize: "16px",
              padding: "10px 16px",
              gap: "8px",
            }}
          >
            <BilimIcon name="back" size={21} />
            <span>Oldingi Bo'lim</span>
          </button>

          <div className="flex flex-col items-center w-full max-w-xs px-2">
            <div className="w-full paper-progress-bar">
              <i
                className="paper-progress-fill"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <div className="flex items-center justify-between w-full mt-1 text-xs sm:text-sm font-black text-[var(--paper-mut)]">
              <span>Javoblar: {progressPercentage}%</span>
              <span>{answeredCount} / {totalQuestions}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (currentPartIndex < parts.length - 1) {
                setActiveTab(parts[currentPartIndex + 1].id);
              } else {
                handleFinish();
              }
            }}
            className={cn(
              "btn w-full sm:w-auto font-black flex items-center justify-center cursor-pointer",
              currentPartIndex === parts.length - 1 ? "green" : "yellow"
            )}
            style={{
              borderRadius: "var(--w2)",
              fontSize: "16px",
              padding: "10px 16px",
              gap: "8px",
            }}
          >
            <span>
              {currentPartIndex === parts.length - 1 ? "Testni Yakunlash" : "Keyingi Bo'lim"}
            </span>
            <BilimIcon
              name={currentPartIndex === parts.length - 1 ? "check" : "next"}
              size={21}
            />
          </button>
        </div>
      </footer>
    </div>
  );
}
