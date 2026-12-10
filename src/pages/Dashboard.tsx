import { multilevelBand } from "@/lib/assessment";
import { useState, useEffect } from "react";
import { PageProps } from "../App";
import { BilimIcon } from "../components/ui/bilim-icon";
import { MockAiLogo } from "../components/MockAiLogo";
import { PaperFlame } from "../components/PaperFlame";
import { UnifiedIntroOverlay } from "../components/ui/UnifiedIntroOverlay";
import { PersonalRecordModal } from "../components/PersonalRecordModal";
import {
  AnimatedReadingIcon,
  AnimatedListeningIcon,
  AnimatedSpeakingIcon,
  AnimatedWritingIcon,
  AnimatedSvgFilterCut,
} from "../components/ui/AnimatedSkillIcons";
import {
  getActiveUser,
  getTestHistory,
  overallPracticeRating,
  UserProfileData,
  TestResultRecord,
} from "../lib/storage";
import { prefetchAllExams } from "../lib/exam-loader";

// In-memory session flag: resets on browser refresh (F5), preserved during SPA navigation
let hasPlayedMainIntro = false;

export default function Dashboard({ onNavigate }: PageProps) {
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [testHistory, setTestHistory] = useState<TestResultRecord[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "reading" | "listening" | "speaking" | "writing" | "grammar">("all");
  const [showIntro, setShowIntro] = useState(!hasPlayedMainIntro);
  const [isIntroFinished, setIsIntroFinished] = useState(hasPlayedMainIntro);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const handleIntroComplete = () => {
    hasPlayedMainIntro = true;
    setShowIntro(false);
    setIsIntroFinished(true);
  };

  useEffect(() => {
    const active = getActiveUser();
    if (active) setUser(active);
    const hist = getTestHistory();
    if (hist && hist.length > 0) setTestHistory(hist);
    const t = setTimeout(() => prefetchAllExams(), 400);
    return () => clearTimeout(t);
  }, []);

  const [dailyTasks, setDailyTasks] = useState([
    {
      id: 1,
      title: "Salomlashishni takrorlash (Speaking Part 1)",
      time: "5 daqiqa · Og'zaki kirish",
      xp: "+10 XP",
      done: true,
      icon: "quiz",
    },
    {
      id: 2,
      title: "10 ta yangi so'z (Academic B2/C1 Vocabulary)",
      time: "8 daqiqa · Lug'at boyligi",
      xp: "+20 XP",
      done: true,
      icon: "book",
    },
    {
      id: 3,
      title: "Mini test topshirish (Reading Gap Fill)",
      time: "10 daqiqa · Tezkor sinov",
      xp: "+30 XP",
      done: true,
      icon: "target",
    },
  ]);

  const toggleTask = (id: number) => {
    setDailyTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextDone = !t.done;
          return { ...t, done: nextDone };
        }
        return t;
      })
    );
  };

  const completedTasksCount = dailyTasks.filter((t) => t.done).length;
  const tasksPercent = Math.round((completedTasksCount / dailyTasks.length) * 100);

  const scrollToHistory = (filterKey?: string) => {
    if (filterKey && ["reading", "listening", "speaking", "writing", "grammar"].includes(filterKey)) {
      setSelectedFilter(filterKey as any);
    }
    const el = document.getElementById("history-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const cefrOverview = [
    {key:"reading", name:"Reading", badgeClass:"badge bb", cardBg:"bg-[#eaf4ff]", barColor:"var(--paper-b)"},
    {key:"listening", name:"Listening", badgeClass:"badge bp", cardBg:"bg-[#f5eeff]", barColor:"var(--paper-p)"},
    {key:"speaking", name:"Speaking", badgeClass:"badge bg", cardBg:"bg-[#edfae4]", barColor:"var(--paper-g)"},
    {key:"writing", name:"Writing", badgeClass:"badge by", cardBg:"bg-[#fffbe8]", barColor:"var(--paper-y)"},
  ].map(skill => {
    const ratings = testHistory.filter(t => t.userId === user?.id && t.testType === skill.key && Number.isFinite(t.rating75)).map(t => t.rating75!);
    const score = ratings[0];
    const recordScore = ratings.length ? Math.max(...ratings) : undefined;
    return {...skill, score, total:75, level:score === undefined ? "Topshirilmagan" : multilevelBand(score),
      recordScore, isRecord:score !== undefined && score === recordScore, percentage:(score ?? 0) / 75 * 100};
  });
  const overall = overallPracticeRating(testHistory, user?.id);

  const filteredHistory = testHistory.filter((t) => {
    if (selectedFilter === "all") return true;
    return t.testType === selectedFilter;
  });

  return (
    <div className="reading-paper-container w-full min-h-screen bg-[var(--paper)] text-[var(--paper-ink)] flex flex-col select-none relative">
      {/* 0. UNIFIED 3-STAGE INTRO OVERLAY (Morfing -> Matn Chiqishi -> FLIP to Navbar) */}
      {showIntro && (
        <UnifiedIntroOverlay
          targetLogoId="navbar-mockai-logo"
          onComplete={handleIntroComplete}
        />
      )}

      {/* 1. TOP NAVBAR: Left strictly MockSI Logo (NO subtitle), EMPTY CENTER, Right ONLY User Profile */}
      <header
        className={`sticky top-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-3 sm:px-6 py-2.5 flex items-center justify-between ${
          showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-header" : ""
        }`}
      >
        {/* Left: Standard 3D Paper MockSI Logo (Target of FLIP flight) */}
        <div
          id="navbar-mockai-logo"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="cursor-pointer transition-opacity duration-150"
          style={{ opacity: showIntro ? 0 : 1 }}
        >
          <MockAiLogo size={42} withText={true} textSize="md" />
        </div>

        {/* Center: COMPLETELY EMPTY PER USER REQUIREMENT */}
        <div className="hidden md:block flex-1"></div>

        {/* Right: ONLY User Profile with name and level badge (no avatar) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("profile")}
            className="btn out sm gap-2"
            title="O'quv Jildi va Shaxsiy Profil"
          >
            <span className="font-black text-xs sm:text-sm text-[var(--paper-ink)] max-w-[140px] truncate">
              {user?.fullName || "O'quvchi"}
            </span>
            <span className="badge bp text-[10px] px-1.5 py-0.5">
              {user?.targetLevel || "B2"}
            </span>
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE: Fits screen tightly (5-10px margins) */}
      <main className="w-full flex-1 px-2.5 sm:px-4 md:px-6 py-4 space-y-5">
        {/* 2. TOP UNIFIED MASTER HERO CARD: KABINET WELCOME + FAOLLIK SERIYASI + KUNLIK VAZIFALAR */}
        <section
          aria-label="Boshqaruv paneli, Seriya va Kunlik vazifalar"
          className={showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-passage" : ""}
        >
          <div className="paper-box overflow-hidden bg-[var(--paper-card)] shadow-[6px_6px_0_var(--paper-ink)] rounded-2xl">
            {/* TOP BAR: WELCOME BANNER */}
            <div className="p-4 sm:p-5 bg-[var(--paper-card)] border-b-[3px] border-[var(--paper-ink)] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl md:text-[32px] font-black text-[var(--paper-ink)] m-0 tracking-tight leading-tight">
                    Xush kelibsiz, <span>{user?.fullName || "Google Foydalanuvchi"}</span>!
                  </h1>
                  <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] m-0 mt-1 flex items-center gap-2 flex-wrap">
                    <span>
                      Maqsadingiz: <b className="text-[var(--paper-ink)]">{user?.targetLevel || "B2"} daraja</b>
                    </span>
                    <span className="text-[var(--paper-o)] font-black">•</span>
                    <span>Rasmiy CEFR ko'nikmalari va AI eksport tahlili</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowRecordModal(true)}
                className="btn yellow font-black flex items-center justify-center gap-2 cursor-pointer shrink-0"
                style={{ borderRadius: "var(--w2)", fontSize: "15px", padding: "10px 16px" }}
              >
                <BilimIcon name="trophy" size={21} />
                <span>Rekordni sinash</span>
              </button>
            </div>

            {/* BOTTOM SECTION: 2-COLUMN SPLIT (SERIYA ON LEFT, KUNLIK VAZIFALAR ON RIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* LEFT COLUMN: CEFR NATIJALARI (AUTHENTIC SECOND.HTML PAPER-CRAFT) */}
              <div
                className="lg:col-span-6 p-5 sm:p-6 text-white flex flex-col justify-between border-b-[3px] lg:border-b-0 lg:border-r-[3px] border-[var(--paper-ink)] relative overflow-hidden"
                style={{ backgroundColor: "var(--paper-o)" }}
              >
                {/* SECOND.HTML BACKGROUND ASYMMETRIC CRAFT BLOB */}
                <div
                  className="absolute -right-14 -bottom-14 w-60 h-60 border-[3px] border-[#1a1a1a]/15 rounded-[44%_56%_68%_32%/46%_50%_50%_54%] bg-white/10 pointer-events-none"
                  style={{ transform: "rotate(-15deg)" }}
                />

                <div className="relative z-1 flex-1 flex flex-col">
                  {/* Top Header: Title & Subtitle + Target Badge */}
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div>
                      <h2 className="text-2xl sm:text-[28px] font-black text-white m-0 tracking-tight leading-tight">
                        CEFR Natijalari
                      </h2>
                      <p className="text-sm sm:text-base text-[#ffe7dc] font-bold mt-1 m-0">
                        {overall === undefined ? "Umumiy baho uchun to‘rt bo‘limni yakunlang" : `Oxirgi to‘rt bo‘lim o‘rtachasi · ${overall}/75 · ${multilevelBand(overall)} (taxminiy)`}
                      </p>
                    </div>

                    <div
                      onClick={() => onNavigate("profile")}
                      className="badge by font-black text-xs sm:text-sm px-3.5 py-1.5 flex items-center gap-1.5 shadow-[3px_3px_0_#1a1a1a] cursor-pointer hover:scale-105 transition-transform shrink-0"
                      style={{ borderRadius: "var(--w1)", rotate: "1.2deg" }}
                      title="Maqsad darajangiz: B2 (Profilga o'tish)"
                    >
                      <PaperFlame size={18} isRecord={true} />
                      <span>{user?.targetLevel || "B2"} Maqsad</span>
                    </div>
                  </div>

                  {/* SUBTLE PAPER DIVIDER */}
                  <div className="w-full h-px bg-white/20 my-2.5" />

                  {/* 4 SKILLS CARDS (Reading, Listening, Speaking, Writing) WITH SECOND.HTML PAPER BOX */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3">
                    {cefrOverview.map((skill, sIdx) => (
                      <div
                        key={skill.key}
                        className={`p-3 sm:p-4 ${skill.cardBg} border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex flex-col justify-between items-center text-center select-none min-h-[168px]`}
                        style={{
                          borderRadius: sIdx % 2 === 0 ? "var(--b1)" : "var(--b2)",
                        }}
                      >
                        {/* Top Pill Badge: second.html .badge */}
                        <div
                          className={`${skill.badgeClass} text-[11px] sm:text-xs font-black px-2.5 py-0.5 border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] truncate max-w-full`}
                          style={{ borderRadius: "var(--w1)" }}
                        >
                          {skill.name} · {skill.level}
                        </div>

                        {/* Large Score with /75 */}
                        <div className="flex items-baseline justify-center gap-1 my-1.5">
                          <span className="text-3xl sm:text-4xl font-black text-[#1a1a1a] tracking-tight leading-none">
                            {skill.score ?? "—"}
                          </span>
                          <span className="text-sm sm:text-base font-black text-[#706f64]">
                            /{skill.total}
                          </span>
                        </div>

                        {/* second.html mini progress bar */}
                        <div className="mini w-full bg-[#1a1a1a]/10 border-2 border-[#1a1a1a] rounded-full h-3 overflow-hidden my-1">
                          <i
                            className="block h-full border-r-2 border-[#1a1a1a] rounded-full transition-all"
                            style={{
                              width: `${skill.percentage}%`,
                              backgroundColor: skill.barColor,
                            }}
                          />
                        </div>

                        {/* UI Kit Badge for Record */}
                        <div className="w-full flex items-center justify-center mt-1">
                          {skill.isRecord ? (
                            <div
                              className="badge by text-[10px] font-black px-2 py-0.5 flex items-center justify-center gap-1 shadow-[1.5px_1.5px_0_#1a1a1a] border-2 border-[#1a1a1a]"
                              style={{ borderRadius: "var(--w1)", rotate: "-1deg" }}
                              title={`${skill.name}: Yangi shaxsiy rekord!`}
                            >
                              <BilimIcon name="flame" size={13} />
                              <span>Rekord!</span>
                            </div>
                          ) : (
                            <div
                              className="badge bw text-[10px] font-black px-2 py-0.5 flex items-center justify-center gap-1 shadow-[1.5px_1.5px_0_#1a1a1a] border-2 border-[#1a1a1a]"
                              style={{ borderRadius: "var(--w1)" }}
                              title={`${skill.name}: Rekord ${skill.recordScore ?? "—"} ball`}
                            >
                              <BilimIcon name="target" size={12} />
                              <span>Rekord: {skill.recordScore ?? "—"}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ACTIONABLE NEXT STEP PANEL */}
                  <div
                    className="bg-[#fffef8] border-[2.5px] border-[#1a1a1a] p-3.5 sm:p-4 shadow-[3px_3px_0_#1a1a1a] text-[#1a1a1a] mt-auto flex items-center justify-between gap-3"
                    style={{ borderRadius: "var(--w1)" }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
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
                        <BilimIcon name="bulb" size={24} />
                      </div>
                      <div className="min-w-0">
                        <b className="block text-sm sm:text-base font-black text-[#ff5722] leading-tight">
                          Keyingi qadam tavsiyasi:
                        </b>
                        <p className="text-xs sm:text-sm font-bold text-[#1a1a1a] m-0 mt-0.5 truncate">
                          Speaking (19/75) bo'limini mashq qilib {user?.targetLevel || "B2"} maqsadingizga yaqinlashing.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate("speaking")}
                      className="btn green sm font-black shrink-0 cursor-pointer"
                      style={{ fontSize: "13px", padding: "7px 14px" }}
                    >
                      Mashq qilish
                    </button>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: KUNLIK VAZIFALAR */}
              <div className="lg:col-span-6 p-5 sm:p-6 bg-[var(--paper-card)] flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h3 className="text-xl sm:text-2xl font-black text-[var(--paper-ink)] m-0">
                        Kunlik vazifalar
                      </h3>
                      <p className="text-sm font-bold text-[var(--paper-mut)] m-0 mt-0.5">
                        Bugungi vazifalarni yakunlang va qo'shimcha XP yig'ing
                      </p>
                    </div>
                    <span className="badge bg font-black text-xs px-3 py-1 shadow-[1.5px_1.5px_0_#1a1a1a]">
                      {completedTasksCount}/{dailyTasks.length} bajarildi
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dailyTasks.map((task, tIdx) => (
                      <div
                        key={task.id}
                        className={`task py-3 flex items-center gap-3.5 ${
                          task.done ? "done" : ""
                        } ${
                          tIdx === dailyTasks.length - 1
                            ? "border-0"
                            : "border-b-2 border-dashed border-[var(--paper-line)]"
                        }`}
                      >
                        <label className="chk shrink-0">
                          <input
                            type="checkbox"
                            checked={task.done}
                            onChange={() => toggleTask(task.id)}
                            aria-label={task.title}
                          />
                        </label>
                        <div className="paper-icon-blob shrink-0" style={{ width: "48px", height: "48px" }}>
                          <BilimIcon name={task.icon} size={24} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <b
                            className={`text-base sm:text-[17px] font-black truncate block ${
                              task.done ? "line-through text-[var(--paper-mut)]" : "text-[var(--paper-ink)]"
                            }`}
                          >
                            {task.title}
                          </b>
                          <small className="text-xs sm:text-sm font-bold text-[var(--paper-mut)] block mt-0.5">
                            {task.time}
                          </small>
                        </div>
                        <span className="badge bg text-xs font-black px-2.5 py-1 shadow-[1.5px_1.5px_0_#1a1a1a] shrink-0">
                          {task.xp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Progress Bar: Reflects tasks completion (Image 2) */}
                <div className="mt-4 pt-3 border-t-2 border-[var(--paper-ink)]/10">
                  <div className="flex justify-between text-xs font-black text-[var(--paper-ink)] mb-1.5">
                    <span>Kunlik progress</span>
                    <span>{tasksPercent}%</span>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${tasksPercent}%` }}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            BENTO FRAME: TAYYORGARLIK MASHQLARI (READING, LISTENING, SPEAKING, WRITING)
            & KATTA MOCK TESTNI BOSHLASH TUGMASI (DISABLED WITH TOOLTIP)
            AUTHENTIC SECOND.HTML NEO-BRUTALIST PAPER UI KIT & CRAFT BLOBS
            ========================================================================= */}
        <section
          aria-label="CEFR Ko'nikmalar Tayyorgarligi Bento"
          className={`p-5 sm:p-7 bg-[var(--paper-card)] border-[3.5px] border-[#1a1a1a] shadow-[6px_6px_0_#1a1a1a] rounded-[24px] space-y-5 sm:space-y-6 relative ${
            showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-aside" : ""
          }`}
        >
          {/* Animated SVG Paper Cutout Filter */}
          <AnimatedSvgFilterCut />

          {/* Bento Frame Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2.5 border-dashed border-[#1a1a1a]/20 pb-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="badge by font-black text-xs px-3 py-1 flex items-center gap-1.5 shadow-[2px_2px_0_#1a1a1a] border-2 border-[#1a1a1a]"
                  style={{ rotate: "-1deg" }}
                >
                  <BilimIcon name="target" size={14} />
                  <span>CEFR Tayyorgarlik Trenajyori</span>
                </span>
                <span
                  className="badge out font-black text-[11px] px-2.5 py-0.5 shadow-[1.5px_1.5px_0_#1a1a1a] border-2 border-[#1a1a1a]"
                  style={{ rotate: "1deg" }}
                >
                  Mustaqil Mashqlar
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[var(--paper-ink)] tracking-tight m-0">
                Ko'nikmalar Bo'yicha Tayyorgarlik
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--paper-mut)] m-0 max-w-xs sm:text-right leading-snug">
              Imtihondan oldin alohida ko'nikmalarni kuchaytirish uchun interaktiv mashqlar
            </p>
          </div>

          {/* 4 Skills Bento Grid (Reading, Listening, Speaking, Writing) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {/* 1. READING */}
            <div
              className="p-5 sm:p-6 bg-[#eaf4ff] border-[3px] border-[#1a1a1a] shadow-[4.5px_4.5px_0_#1a1a1a] flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0_#1a1a1a] group"
              style={{ borderRadius: "18px 22px 17px 20px" }}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-start">
                  {/* Organic Paper Craft Blob with Live Animated Reading Icon */}
                  <div
                    className="w-[68px] h-[68px] bg-white border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 overflow-visible relative"
                    style={{
                      borderRadius: "48% 52% 43% 57% / 57% 43% 57% 43%",
                      rotate: "-3deg",
                    }}
                  >
                    <AnimatedReadingIcon size={46} />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#1a1a1a] m-0 tracking-tight">
                    Reading
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-[#706f64] m-0 mt-1.5 leading-snug">
                    Matn bo'shliqlari, sarlavhalar va faktik tahlil bo'yicha tayyorgarlik mashqlari.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("reading")}
                className="btn blue w-full py-3 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[3.5px_3.5px_0_#1a1a1a] cursor-pointer"
                style={{ borderRadius: "13px" }}
              >
                <BilimIcon name="play" size={16} />
                <span>Boshlash</span>
              </button>
            </div>

            {/* 2. LISTENING */}
            <div
              className="p-5 sm:p-6 bg-[#f5eeff] border-[3px] border-[#1a1a1a] shadow-[4.5px_4.5px_0_#1a1a1a] flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0_#1a1a1a] group"
              style={{ borderRadius: "22px 18px 20px 17px" }}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-start">
                  {/* Organic Paper Craft Blob with Live Animated Listening Icon */}
                  <div
                    className="w-[68px] h-[68px] bg-white border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 overflow-visible relative"
                    style={{
                      borderRadius: "42% 58% 54% 46% / 46% 54% 46% 54%",
                      rotate: "3deg",
                    }}
                  >
                    <AnimatedListeningIcon size={46} />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#1a1a1a] m-0 tracking-tight">
                    Listening
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-[#706f64] m-0 mt-1.5 leading-snug">
                    Audio dialoglar, tezkor ilg'ash va eshitib tushunish bo'yicha amaliy mashqlar.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("listening")}
                className="btn purple w-full py-3 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[3.5px_3.5px_0_#1a1a1a] cursor-pointer"
                style={{ borderRadius: "13px" }}
              >
                <BilimIcon name="play" size={16} />
                <span>Boshlash</span>
              </button>
            </div>

            {/* 3. SPEAKING */}
            <div
              className="p-5 sm:p-6 bg-[#edfae4] border-[3px] border-[#1a1a1a] shadow-[4.5px_4.5px_0_#1a1a1a] flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0_#1a1a1a] group"
              style={{ borderRadius: "17px 21px 18px 22px" }}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-start">
                  {/* Organic Paper Craft Blob with Live Animated Speaking Icon */}
                  <div
                    className="w-[68px] h-[68px] bg-white border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 overflow-visible relative"
                    style={{
                      borderRadius: "54% 46% 58% 42% / 44% 56% 44% 56%",
                      rotate: "-2.5deg",
                    }}
                  >
                    <AnimatedSpeakingIcon size={46} />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#1a1a1a] m-0 tracking-tight">
                    Speaking
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-[#706f64] m-0 mt-1.5 leading-snug">
                    Jonli nutq, savollarga tezkor javob va talaffuz ravonligini oshirish mashqlari.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("speaking")}
                className="btn green w-full py-3 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[3.5px_3.5px_0_#1a1a1a] cursor-pointer"
                style={{ borderRadius: "13px" }}
              >
                <BilimIcon name="play" size={16} />
                <span>Boshlash</span>
              </button>
            </div>

            {/* 4. WRITING */}
            <div
              className="p-5 sm:p-6 bg-[#fff9e6] border-[3px] border-[#1a1a1a] shadow-[4.5px_4.5px_0_#1a1a1a] flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-[6px_6px_0_#1a1a1a] group"
              style={{ borderRadius: "20px 17px 22px 18px" }}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-start">
                  {/* Organic Paper Craft Blob with Live Animated Writing Icon */}
                  <div
                    className="w-[68px] h-[68px] bg-white border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300 overflow-visible relative"
                    style={{
                      borderRadius: "38% 62% 46% 54% / 55% 38% 62% 45%",
                      rotate: "3.5deg",
                    }}
                  >
                    <AnimatedWritingIcon size={46} />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#1a1a1a] m-0 tracking-tight">
                    Writing
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-[#706f64] m-0 mt-1.5 leading-snug">
                    Akademik iboralar, insho strukturasi va fikrni erkin yozma ifodalash treningi.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("writing")}
                className="btn gold w-full py-3 px-4 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[3.5px_3.5px_0_#1a1a1a] cursor-pointer"
                style={{ borderRadius: "13px" }}
              >
                <BilimIcon name="play" size={16} />
                <span>Boshlash</span>
              </button>
            </div>
          </div>

          {/* Large Mock Test Button: Disabled with Interactive Neo-Brutalist Tooltip on Hover */}
          <div className="relative group w-full pt-2">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full py-4 px-6 text-base sm:text-lg font-black text-[#706f64] bg-[#f0ede1] cursor-not-allowed border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] rounded-[16px] flex items-center justify-center gap-3 select-none transition-all"
            >
              <BilimIcon name="trophy" size={24} />
              <span>Mock Testni Boshlash</span>
              <span className="badge br text-xs font-black px-2.5 py-0.5 shadow-[1.5px_1.5px_0_#1a1a1a] border-2 border-[#1a1a1a]">
                Tez kunda
              </span>
            </button>

            {/* Neo-brutalist Tooltip on hover */}
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-30">
              <div
                className="badge by font-black text-xs sm:text-sm px-4 py-1.5 flex items-center gap-2 shadow-[3px_3px_0_#1a1a1a] border-2 border-[#1a1a1a] whitespace-nowrap"
                style={{ borderRadius: "var(--w2)" }}
              >
                <BilimIcon name="clock" size={16} />
                <span>Texnik ishlar ketmoqda...</span>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            BENTO 4: SKILL LAB & PRE-EXAM TRAINING HUB (READING, LISTENING, WRITING, SPEAKING, VOCAB)
            ========================================================================= */}
        <section
          aria-label="Skill Lab: Imtihondan oldin mahoratni oshirish markazi"
          className={`space-y-4 ${
            showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-aside" : ""
          }`}
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-0.5">
            <h2 className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] tracking-tight m-0">
              Mock Testdan Oldin Skillarni Kuchaytiring
            </h2>
            <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] m-0 max-w-md sm:text-right leading-snug">
              Interaktiv mini-mashqlar orqali har bir ko‘nikmadagi zaif nuqtalarni mustahkamlang
            </p>
          </div>

          {/* BENTO 4 CONTAINER (.bn .b4) */}
          <div className="bn b4">
            {[
              {
                key: "reading",
                cls: "b",
                area: "s1",
                radius: "var(--w1)",
                icon: "book",
                title: "Reading",
                kicker: "LEVEL 01 · +25 XP",
                desc: "Matn ichidan dalillarni tezkor topish va gap tuzilishini tahlil qilishni charxlang.",
                modes: [
                  { name: "X-Ray Ko‘z", mission: "Dalil topish missiyasi" },
                  { name: "Sentence Puzzle", mission: "Gap tuzish o‘yini" },
                ],
                cta: "O‘yinni boshlash",
                route: "reading-xray" as const,
                accentBg: "var(--paper-y)",
              },
              {
                key: "listening",
                cls: "p",
                area: "s2",
                radius: "var(--w2)",
                icon: "headphones",
                title: "Listening",
                kicker: "AUDIO ARENA · +25 XP",
                desc: "Turli aksentlar va tez nutqni birinchi eshitishdayoq aniq ilg‘ab olishni o‘rganing.",
                modes: [
                  { name: "Dub Together", mission: "Jonli ovoz sinovi" },
                  { name: "Sniper Ear", mission: "Kalit so‘z ovlash" },
                ],
                cta: "Mashqni boshlash",
                route: "listening" as const,
                accentBg: "var(--paper-g)",
              },
              {
                key: "writing",
                cls: "y",
                area: "s3",
                radius: "var(--w1)",
                icon: "pencil",
                title: "Writing",
                kicker: "C1 FORGE · +30 XP",
                desc: "Oddiy fikrlarni C1 darajadagi kuchli akademik jumlalar va izchil paragraflarga aylantiring.",
                modes: [
                  { name: "Sentence Alchemist", mission: "Uslubni kuchaytirish" },
                  { name: "C1 Booster", mission: "Akademik konstruktor" },
                ],
                cta: "Yozishni boshlash",
                route: "writing" as const,
                accentBg: "var(--paper-b)",
              },
              {
                key: "speaking",
                cls: "g",
                area: "fq",
                radius: "var(--w2)",
                icon: "mic",
                title: "Speaking",
                kicker: "LIVE ARENA · +30 XP",
                desc: "Pauzalarsiz, tabiiy intonatsiya va boy lug‘at bilan erkin muloqot qilishni mashq qiling.",
                modes: [
                  { name: "Jonli Dialog", mission: "AI bilan real suhbat" },
                  { name: "Rapid Q&A", mission: "Tezkor savol-javob" },
                ],
                cta: "Gapirishni boshlash",
                route: "speaking" as const,
                accentBg: "var(--paper-p)",
              },
            ].map((card) => (
              <div
                key={card.key}
                className={`bt ${card.cls} cursor-pointer group flex flex-col justify-between p-5 sm:p-6 gap-4 border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_#1a1a1a] transition-all hover:-translate-y-1 hover:shadow-[7px_7px_0_#1a1a1a]`}
                style={{ gridArea: card.area, borderRadius: card.radius }}
                onClick={() => onNavigate(card.route)}
              >
                <div className="space-y-4">
                  {/* Top Header Row: 64x64 Blob Icon + Title + Arcade Kicker */}
                  <div className="flex items-center gap-4">
                    <div
                      className="paper-icon-blob shrink-0 group-hover:scale-105 transition-transform"
                      style={{
                        width: "64px",
                        height: "64px",
                        background: "#fffef8",
                        borderWidth: "3px",
                        boxShadow: "3px 3px 0 #1a1a1a",
                      }}
                    >
                      <BilimIcon name={card.icon} size={34} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="m-0 text-3xl sm:text-[34px] font-black text-[#1a1a1a] tracking-tight leading-none">
                        {card.title}
                      </h3>
                      <span className="block text-xs sm:text-sm font-black uppercase tracking-wider text-[#1a1a1a]/75 mt-1">
                        {card.kicker}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-sm sm:text-base font-bold text-[#1a1a1a] leading-snug m-0">
                    {card.desc}
                  </p>

                  {/* 2 Tactile Game-Stage Cartridge Cards */}
                  <div className="space-y-2.5">
                    {card.modes.map((m, mIdx) => (
                      <div
                        key={m.name}
                        className="p-3 bg-[#fffef8] border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-between gap-3 transition-transform group-hover:translate-x-0.5"
                        style={{ borderRadius: mIdx === 0 ? "var(--w1)" : "var(--w2)" }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-9 h-9 border-2 border-[#1a1a1a] font-black text-xs text-[#1a1a1a] flex items-center justify-center shrink-0 shadow-[1.5px_1.5px_0_#1a1a1a]"
                            style={{
                              background: card.accentBg,
                              borderRadius:
                                mIdx === 0
                                  ? "47% 53% 40% 60% / 56% 40% 60% 44%"
                                  : "55% 45% 58% 42% / 42% 56% 44% 58%",
                            }}
                          >
                            0{mIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm sm:text-base font-black text-[#1a1a1a] leading-tight truncate">
                              {m.name}
                            </div>
                            <div className="text-xs font-bold text-[#706f64] truncate">
                              {m.mission}
                            </div>
                          </div>
                        </div>
                        <BilimIcon name="play" size={20} className="shrink-0" />
                      </div>
                    ))}
                  </div>

                  {/* Arcade Progress Strip */}
                  <div className="flex items-center gap-3 pt-0.5">
                    <div className="paper-progress-bar flex-1 h-3">
                      <div className="paper-progress-fill" style={{ width: "35%" }} />
                    </div>
                    <span className="text-xs font-black text-[#1a1a1a] shrink-0">
                      0/2 bosqich
                    </span>
                  </div>
                </div>

                {/* Bottom CTA Button */}
                <div className="pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate(card.route);
                    }}
                    className="btn out w-full font-black flex items-center justify-center cursor-pointer"
                    style={{
                      borderRadius: "var(--w2)",
                      fontSize: "16px",
                      padding: "10px 16px",
                      gap: "8px",
                    }}
                  >
                    <BilimIcon name="play" size={21} />
                    <span>{card.cta}</span>
                  </button>
                </div>
              </div>
            ))}

            {/* 5. VOCAB CARD (grid-area: cta - TALL FEATURED ARCADE CARD) - Orange-Red Theme */}
            <div
              className="bt o cursor-pointer flex flex-col justify-between relative overflow-hidden group p-5 sm:p-6 gap-4 border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_#1a1a1a] transition-all hover:-translate-y-1 hover:shadow-[7px_7px_0_#1a1a1a]"
              style={{ gridArea: "cta", borderRadius: "var(--w1)" }}
              onClick={() => onNavigate("grammar")}
            >
              <div className="space-y-4">
                {/* Top Header Row: 64x64 Blob Icon + Title */}
                <div className="flex items-center gap-4">
                  <div
                    className="paper-icon-blob shrink-0 group-hover:scale-105 transition-transform"
                    style={{
                      width: "64px",
                      height: "64px",
                      background: "#ffd84d",
                      borderWidth: "3px",
                      boxShadow: "3px 3px 0 #1a1a1a",
                    }}
                  >
                    <BilimIcon name="sparkles" size={34} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="m-0 text-3xl sm:text-[34px] font-black text-white leading-none tracking-tight">
                      Vocab
                    </h3>
                    <span className="block text-xs sm:text-sm font-black uppercase tracking-wider text-white/90 mt-1">
                      WORD QUEST · 3 000+ SO‘Z
                    </span>
                  </div>
                </div>

                {/* Bold White Description */}
                <p className="text-sm sm:text-base font-bold text-white/95 leading-snug m-0">
                  So‘zlarni shunchaki yodlamang — kontekst va sinonimlar orqali faol xotiraga muhrlang.
                </p>

                {/* Center Paper Flashcard (Clean, no diamond drawing) */}
                <div
                  className="p-5 bg-[#fffef8] text-[#1a1a1a] border-[3px] border-[#1a1a1a] shadow-[5px_5px_0_#1a1a1a] transform -rotate-1 group-hover:rotate-0 transition-transform duration-300"
                  style={{ borderRadius: "var(--w2)" }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black uppercase tracking-wider text-[var(--paper-o)]">
                      C1 · ADJ.
                    </span>
                    <BilimIcon name="sparkles" size={24} />
                  </div>

                  <div className="my-2">
                    <div className="text-2xl sm:text-3xl font-black text-[#1a1a1a] tracking-tight leading-none uppercase">
                      UBIQUITOUS
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-[var(--paper-mut)] mt-1.5">
                      /juːˈbɪk.wɪ.təs/
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t-2 border-dashed border-[#1a1a1a]/25">
                    <span className="text-base font-black text-[#1a1a1a]">
                      “Har joyda mavjud”
                    </span>
                  </div>
                </div>

                {/* 2 Chunky White Game-Stage Cartridges */}
                <div className="space-y-2.5">
                  {[
                    { name: "Sinonimlar Jangi", mission: "Tezkor juftlik topish" },
                    { name: "Kontekst O‘yini", mission: "Gap ichida qo‘llash" },
                  ].map((m, mIdx) => (
                    <div
                      key={m.name}
                      className="p-3 bg-[#fffef8] border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] flex items-center justify-between gap-3"
                      style={{ borderRadius: mIdx === 0 ? "var(--w1)" : "var(--w2)" }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 bg-[#ffd84d] border-2 border-[#1a1a1a] font-black text-xs text-[#1a1a1a] flex items-center justify-center shrink-0 shadow-[1.5px_1.5px_0_#1a1a1a]"
                          style={{
                            borderRadius:
                              mIdx === 0
                                ? "47% 53% 40% 60% / 56% 40% 60% 44%"
                                : "55% 45% 58% 42% / 42% 56% 44% 58%",
                          }}
                        >
                          0{mIdx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-black text-[#1a1a1a] leading-tight truncate">
                            {m.name}
                          </div>
                          <div className="text-xs font-bold text-[#706f64] truncate">
                            {m.mission}
                          </div>
                        </div>
                      </div>
                      <BilimIcon name="play" size={20} className="shrink-0" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom CTA Button */}
              <div className="pt-1 mt-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("grammar");
                  }}
                  className="btn gold w-full font-black flex items-center justify-center cursor-pointer"
                  style={{
                    borderRadius: "var(--w1)",
                    fontSize: "16px",
                    padding: "10px 16px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="play" size={21} />
                  <span>Lug‘at mashqlarini ochish</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 3. MENING O'QUV JILDIM (TEST RESULTS & HISTORY SECTION) */}
        <section
          id="history-section"
          className={`paper-box p-4 sm:p-6 bg-[var(--paper-card)] space-y-4 ${
            showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-passage" : ""
          }`}
        >
          {/* Header & Filter Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[var(--paper-ink)] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--paper-y)] border-2 border-[var(--paper-ink)] flex items-center justify-center">
                <BilimIcon name="book" size={18} />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-[var(--paper-ink)]">
                  Mening O'quv Jildim (Natijalar tarixi)
                </h3>
                <p className="text-[11px] font-bold text-[var(--paper-mut)] flex items-center gap-2 flex-wrap">
                  <span>Qurilmangizda saqlangan barcha mock test natijalari</span>
                  <span className="text-[10px] text-[var(--paper-mut)]">
                    Qidirish: <kbd>Ctrl</kbd><kbd>K</kbd>
                  </span>
                </p>
              </div>
            </div>

            {/* Filter buttons with second.html btn styles */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: `Barchasi (${testHistory.length})` },
                { id: "reading", label: "Reading" },
                { id: "listening", label: "Listening" },
                { id: "speaking", label: "Speaking" },
                { id: "writing", label: "Writing" },
                { id: "grammar", label: "Grammar" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedFilter(tab.id as any)}
                  className={`btn sm text-xs font-black ${
                    selectedFilter === tab.id ? "gold" : "out"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* History List or Empty State */}
          {filteredHistory.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="paper-box p-3.5 bg-[var(--paper)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="badge bp text-[10px] font-black uppercase tracking-wider">
                        {item.testType}
                      </span>
                      <span className="badge bg text-[11px] font-black">
                        ✓ {item.cefrLevel}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-[var(--paper-ink)] truncate" title={item.title}>
                      {item.title}
                    </h4>

                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-[var(--paper-ink)]">
                        {item.score} / {item.total} ball
                      </span>
                      <span className="text-xs font-extrabold text-[var(--paper-mut)]">
                        ({item.percentage}%)
                      </span>
                    </div>

                    <span className="text-[10px] font-bold text-[var(--paper-mut)] block">
                      {new Date(item.date).toLocaleDateString("uz-UZ", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.testType)}
                    className="btn out sm w-full font-black text-center"
                  >
                    Qayta topshirish →
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[var(--paper-y)] border-2 border-[var(--paper-ink)] mx-auto flex items-center justify-center shadow-[3px_3px_0_var(--paper-ink)]">
                <BilimIcon name="book" size={24} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm sm:text-base font-black text-[var(--paper-ink)]">
                  Hozircha natijalar mavjud emas
                </h4>
                <p className="text-xs font-bold text-[var(--paper-mut)] max-w-sm mx-auto">
                  Tepada ko'rsatilgan 4 ta ko'nikmadan birini tanlang va o'z CEFR darajangizni aniqlash uchun testni boshlang!
                </p>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* 5. MINIMAL CLEAN FOOTER */}
      <footer
        className={`w-full border-t-[3px] border-[var(--paper-ink)] bg-[var(--paper-card)] px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-[var(--paper-mut)] ${
          showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-aside" : ""
        }`}
      >
        <div className="flex items-center gap-2">
          <MockAiLogo size={22} />
          <span><b>MockSI</b> — Rasmiy CEFR Multilevel & IELTS AI Platformasi</span>
        </div>
        <span>© 2026 MockSI. Barcha huquqlar himoyalangan.</span>
      </footer>

      <PersonalRecordModal
        open={showRecordModal}
        score={72}
        maxScore={75}
        level="C1"
        userName={user?.fullName || "O'quvchi"}
        onClose={() => setShowRecordModal(false)}
      />
    </div>
  );
}
