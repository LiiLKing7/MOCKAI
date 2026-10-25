import { useState, useEffect } from "react";
import { PageProps } from "../App";
import { BilimIcon } from "../components/ui/bilim-icon";
import { MockAiLogo } from "../components/MockAiLogo";
import { PaperFlame } from "../components/PaperFlame";
import { AvatarCharacter, celebrateActiveAvatars } from "../components/AvatarCharacter";
import { UnifiedIntroOverlay } from "../components/ui/UnifiedIntroOverlay";
import {
  ReadingHeroVisual,
  ListeningHeroVisual,
  WritingHeroVisual,
  SpeakingHeroVisual,
  VocabDiamondVisual,
} from "../components/SkillBentoHeroVisuals";
import {
  getActiveUser,
  getTestHistory,
  UserProfileData,
  TestResultRecord,
} from "../lib/storage";

// In-memory session flag: resets on browser refresh (F5), preserved during SPA navigation
let hasPlayedMainIntro = false;

export default function Dashboard({ onNavigate }: PageProps) {
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [testHistory, setTestHistory] = useState<TestResultRecord[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "reading" | "listening" | "speaking" | "grammar">("all");
  const [showIntro, setShowIntro] = useState(!hasPlayedMainIntro);
  const [isIntroFinished, setIsIntroFinished] = useState(hasPlayedMainIntro);

  const handleIntroComplete = () => {
    hasPlayedMainIntro = true;
    setShowIntro(false);
    setIsIntroFinished(true);
  };


  useEffect(() => {
    setUser(getActiveUser());
    setTestHistory(getTestHistory());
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
          if (nextDone) {
            celebrateActiveAvatars(18);
          }
          return { ...t, done: nextDone };
        }
        return t;
      })
    );
  };

  const completedTasksCount = dailyTasks.filter((t) => t.done).length;
  const tasksPercent = Math.round((completedTasksCount / dailyTasks.length) * 100);

  const scrollToHistory = (filterKey?: string) => {
    if (filterKey && ["reading", "listening", "speaking", "grammar"].includes(filterKey)) {
      setSelectedFilter(filterKey as any);
    }
    const el = document.getElementById("history-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  // 4 SKILL CARDS WITH SECOND.HTML UI KIT (TUGMALAR VA BELGILAR):
  // - Reading: latest 67 ball (C1), record 67 ball -> Flame ONLY next to 67!
  // - Speaking: latest 19 ball (A2), record 50 ball (B2) -> Flame ONLY next to 50 in record badge!
  // - Listening: latest 58 ball (B2), record 62 ball (B2+) -> Flame ONLY next to 62 in record badge!
  // - Writing & Grammar: latest 64 ball (B2+), record 64 ball -> Flame ONLY next to 64!
  // ZERO FLAMES ON BUTTONS. ZERO FLAMES IN BANNER.
  const skillCards = [
    {
      key: "reading",
      title: "Reading",
      icon: "book",
      cardBg: "bg-[#eaf4ff]",
      btnClass: "btn blue",
      btnText: "Boshlash →",
      latestScore: 67,
      total: 75,
      recordScore: 67,
      level: "C1",
      levelBadgeClass: "badge bb",
      isLatestRecord: true,
      percentage: 89,
      blobRadius: "47% 53% 40% 60% / 56% 40% 60% 44%",
      blobRotate: "-3deg",
      targetView: "reading" as const,
    },
    {
      key: "listening",
      title: "Listening",
      icon: "cap",
      cardBg: "bg-[#f5eeff]",
      btnClass: "btn purple",
      btnText: "Davom etish →",
      latestScore: 58,
      total: 75,
      recordScore: 62,
      level: "B2",
      levelBadgeClass: "badge purple",
      isLatestRecord: false,
      percentage: 77,
      blobRadius: "40% 60% 53% 47% / 47% 53% 40% 60%",
      blobRotate: "2deg",
      targetView: "listening" as const,
    },
    {
      key: "speaking",
      title: "Speaking AI",
      icon: "quiz",
      cardBg: "bg-[#edfae4]",
      btnClass: "btn green",
      btnText: "Boshlash →",
      latestScore: 19,
      total: 75,
      recordScore: 50,
      level: "A2",
      levelBadgeClass: "badge bg",
      isLatestRecord: false, // 19 is latest, 50 was the record!
      percentage: 25,
      blobRadius: "53% 47% 60% 40% / 44% 56% 47% 53%",
      blobRotate: "-2deg",
      targetView: "speaking" as const,
    },
    {
      key: "grammar",
      title: "Writing & Grammar",
      icon: "pencil",
      cardBg: "bg-[#fffbe8]",
      btnClass: "btn gold",
      btnText: "Boshlash →",
      latestScore: 64,
      total: 75,
      recordScore: 64,
      level: "B2+",
      levelBadgeClass: "badge by",
      isLatestRecord: true,
      percentage: 85,
      blobRadius: "35% 65% 44% 56% / 56% 36% 64% 44%",
      blobRotate: "3deg",
      targetView: "grammar" as const,
    },
  ];

  const cefrOverview = [
    {
      key: "reading",
      name: "Reading",
      level: skillCards[0]?.level || "C1",
      score: skillCards[0]?.latestScore ?? 67,
      total: skillCards[0]?.total ?? 75,
      recordScore: skillCards[0]?.recordScore ?? 67,
      percentage: skillCards[0]?.percentage ?? 89,
      badgeClass: "badge bb", // second.html blue badge
      cardBg: "bg-[#f2f8ff]",
      barColor: "var(--paper-b)",
      isRecord: skillCards[0]?.isLatestRecord ?? true,
      targetView: "reading" as const,
    },
    {
      key: "listening",
      name: "Listening",
      level: skillCards[1]?.level || "B2",
      score: skillCards[1]?.latestScore ?? 58,
      total: skillCards[1]?.total ?? 75,
      recordScore: skillCards[1]?.recordScore ?? 62,
      percentage: skillCards[1]?.percentage ?? 77,
      badgeClass: "badge purple", // second.html purple badge
      cardBg: "bg-[#f9f5ff]",
      barColor: "var(--paper-p)",
      isRecord: skillCards[1]?.isLatestRecord ?? false,
      targetView: "listening" as const,
    },
    {
      key: "speaking",
      name: "Speaking",
      level: skillCards[2]?.level || "A2",
      score: skillCards[2]?.latestScore ?? 19,
      total: skillCards[2]?.total ?? 75,
      recordScore: skillCards[2]?.recordScore ?? 50,
      percentage: skillCards[2]?.percentage ?? 25,
      badgeClass: "badge bg", // second.html green badge
      cardBg: "bg-[#f3faf0]",
      barColor: "var(--paper-g)",
      isRecord: skillCards[2]?.isLatestRecord ?? false,
      targetView: "speaking" as const,
    },
    {
      key: "writing",
      name: "Writing",
      level: skillCards[3]?.level || "B2+",
      score: skillCards[3]?.latestScore ?? 64,
      total: skillCards[3]?.total ?? 75,
      recordScore: skillCards[3]?.recordScore ?? 64,
      percentage: skillCards[3]?.percentage ?? 85,
      badgeClass: "badge by", // second.html yellow badge
      cardBg: "bg-[#fffdf0]",
      barColor: "var(--paper-y)",
      isRecord: skillCards[3]?.isLatestRecord ?? true,
      targetView: "grammar" as const,
    },
  ];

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

      {/* 1. TOP NAVBAR: Left strictly MockAi Logo (NO subtitle), EMPTY CENTER, Right ONLY User Profile */}
      <header
        className={`sticky top-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-3 sm:px-6 py-2.5 flex items-center justify-between ${
          showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-header" : ""
        }`}
      >
        {/* Left: Standard 3D Paper MockAi Logo (Target of FLIP flight) */}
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
            {/* TOP BAR: WELCOME BANNER WITH AVATAR ON LEFT & CLEAN TITLE/ACTION (MATCHING IMAGE 1) */}
            <div className="p-4 sm:p-5 bg-[var(--paper-card)] border-b-[3px] border-[var(--paper-ink)] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                {/* Circular Avatar on Left */}
                <div
                  className="w-16 h-16 sm:w-18 sm:h-18 rounded-full border-[3px] border-[var(--paper-ink)] bg-[#ffdcd6] shadow-[3px_3px_0_var(--paper-ink)] flex items-center justify-center shrink-0 relative cursor-pointer"
                  onClick={() => onNavigate("profile")}
                  title="Profilni tahrirlash"
                >
                  <AvatarCharacter
                    avatarId={user?.avatarId || "jasur"}
                    size={68}
                    showShadow={false}
                  />
                </div>

                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--paper-ink)] m-0 tracking-tight leading-tight">
                    Xush kelibsiz, <span>{user?.fullName || "Google Foydalanuvchi"}</span>!
                  </h1>
                  <p className="text-xs sm:text-sm font-bold text-[var(--paper-mut)] m-0 mt-1 flex items-center gap-2 flex-wrap">
                    <span>
                      Maqsadingiz: <b className="text-[var(--paper-ink)]">{user?.targetLevel || "B2"} daraja</b>
                    </span>
                    <span className="text-[var(--paper-o)] font-black">•</span>
                    <span>Rasmiy CEFR ko'nikmalari va AI eksport tahlili</span>
                  </p>
                </div>
              </div>

              {/* ONLY Yangi Mock Testni Boshlash button per Image 1 (cross out on second button) */}
              <button
                type="button"
                onClick={() => onNavigate("reading")}
                className="btn orange text-xs sm:text-sm font-black px-5 py-3 shadow-[3px_3px_0_#1a1a1a] whitespace-nowrap self-start md:self-auto flex-shrink-0"
              >
                Yangi Mock Testni Boshlash →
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

                <div className="relative z-1">
                  {/* Top Header: Title & Subtitle + Target Badge */}
                  <div className="flex justify-between items-start gap-3 mb-3">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-white m-0 tracking-tight leading-tight">
                        CEFR Natijalari
                      </h2>
                      <p className="text-xs sm:text-sm text-[#ffe7dc] font-bold mt-1 m-0">
                        Bo'limlar bo'yicha oxirgi sinov ballari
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
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 my-2.5">
                    {cefrOverview.map((skill, sIdx) => (
                      <div
                        key={skill.key}
                        onClick={() => onNavigate(skill.targetView)}
                        className={`p-2.5 sm:p-3 ${skill.cardBg} border-[2.5px] border-[#1a1a1a] shadow-[3px_3px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-y-1 transition-all flex flex-col justify-between items-center text-center cursor-pointer group min-h-[148px]`}
                        style={{
                          borderRadius: sIdx % 2 === 0 ? "var(--b1)" : "var(--b2)",
                        }}
                        title={`${skill.name} bo'limiga o'tish`}
                      >
                        {/* Top Pill Badge: second.html .badge */}
                        <div
                          className={`${skill.badgeClass} text-[10px] sm:text-xs font-black px-2 py-0.5 border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] group-hover:scale-105 transition-transform truncate max-w-full`}
                          style={{ borderRadius: "var(--w1)" }}
                        >
                          {skill.name} · {skill.level}
                        </div>

                        {/* Large Score with /75 */}
                        <div className="flex items-baseline justify-center gap-1 my-1">
                          <span className="text-2xl sm:text-3xl font-black text-[#1a1a1a] tracking-tight leading-none">
                            {skill.score}
                          </span>
                          <span className="text-xs sm:text-sm font-black text-[#706f64]">
                            /{skill.total}
                          </span>
                        </div>

                        {/* second.html mini progress bar */}
                        <div className="mini w-full bg-[#1a1a1a]/10 border-2 border-[#1a1a1a] rounded-full h-2.5 overflow-hidden my-1">
                          <i
                            className="block h-full border-r-2 border-[#1a1a1a] rounded-full transition-all"
                            style={{
                              width: `${skill.percentage}%`,
                              backgroundColor: skill.barColor,
                            }}
                          />
                        </div>

                        {/* Fire element under relevant skills / Personal record chip */}
                        <div className="w-full flex items-center justify-center mt-1">
                          {skill.isRecord ? (
                            <div
                              className="badge by text-[10px] font-black px-2 py-0.5 flex items-center justify-center gap-1 shadow-[2px_2px_0_#1a1a1a] border-2 border-[#1a1a1a] group-hover:scale-110 transition-transform"
                              style={{ borderRadius: "var(--w1)", rotate: "-1deg" }}
                              title={`${skill.name}: Yangi shaxsiy rekord olovi! 🔥`}
                            >
                              <PaperFlame size={16} isRecord={true} />
                              <span>Rekord!</span>
                            </div>
                          ) : (
                            <div
                              className="text-[10px] font-bold text-[#706f64] px-1.5 py-0.5 bg-white/80 rounded-md border border-[#1a1a1a]/25"
                              title={`${skill.name}: Rekord ${skill.recordScore} ball`}
                            >
                              <span>Rekord: {skill.recordScore}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* SECOND.HTML INSET PANEL: CEFR SUMMARY & ACTIONABLE ADVICE */}
                  <div
                    className="bg-[#fffef8] border-[2.5px] border-[#1a1a1a] p-3 sm:p-3.5 shadow-[3px_3px_0_#1a1a1a] text-[#1a1a1a] my-2.5 relative overflow-hidden"
                    style={{ borderRadius: "var(--w1)" }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl bg-[#ffd84d] border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center font-black text-base shrink-0"
                          style={{ borderRadius: "var(--c1)" }}
                        >
                          🎯
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-black text-[#1a1a1a] flex items-center gap-2 flex-wrap">
                            <span>O'rtacha ball: <b className="text-[#ff5722]">52 / 75</b></span>
                            <span className="text-[#d6d1c0] font-black">•</span>
                            <span className="text-[11px] font-bold text-[#706f64] flex items-center gap-1">
                              <PaperFlame size={14} isRecord={true} /> 2 ta ko'nikmada rekord olovi
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-[#706f64] m-0 mt-0.5 truncate">
                            Maqsadingiz <b>({user?.targetLevel || "B2"})</b> ga erishish uchun to'liq sinovdan o'ting
                          </p>
                        </div>
                      </div>

                      <span
                        className="badge by font-black text-xs px-2.5 py-1 shadow-[2px_2px_0_#1a1a1a] shrink-0 hidden sm:inline-flex"
                        style={{ rotate: "1.5deg" }}
                      >
                        B2 Daraja
                      </span>
                    </div>
                  </div>
                </div>

                {/* BOTTOM BUTTON: SECOND.HTML ASYMMETRICAL BUTTON */}
                <div className="pt-2 relative z-1">
                  <button
                    type="button"
                    onClick={() => onNavigate("reading")}
                    className="btn gold w-full py-3.5 px-4 text-xs sm:text-sm font-black text-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] hover:shadow-[6px_6px_0_#1a1a1a] hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0_#1a1a1a] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    style={{ borderRadius: "var(--w1)", rotate: "-0.5deg" }}
                  >
                    <span>Mock test topshirish</span>
                    <span className="text-base font-black">→</span>
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN: KUNLIK VAZIFALAR (MATCHING IMAGE 2) */}
              <div className="lg:col-span-6 p-5 sm:p-6 bg-[var(--paper-card)] flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-[var(--paper-ink)] m-0">
                        Kunlik vazifalar
                      </h3>
                      <p className="text-xs font-bold text-[var(--paper-mut)] m-0 mt-0.5">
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
                        className={`task py-2.5 flex items-center gap-3 ${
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
                        <div className="w-10 h-10 border-[2.5px] border-[#1a1a1a] rounded-[10px] bg-white shadow-[2px_2px_0_#1a1a1a] flex items-center justify-center shrink-0">
                          <BilimIcon name={task.icon} size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <b
                            className={`text-sm font-black truncate block ${
                              task.done ? "line-through text-[var(--paper-mut)]" : "text-[var(--paper-ink)]"
                            }`}
                          >
                            {task.title}
                          </b>
                          <small className="text-xs font-bold text-[var(--paper-mut)] flex items-center gap-1.5 mt-0.5">
                            <BilimIcon name="clock" size={13} />
                            <span>{task.time}</span>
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
            BENTO 4: SKILL LAB & PRE-EXAM TRAINING HUB (READING, LISTENING, WRITING, SPEAKING, VOCAB)
            AUTHENTIC SECOND.HTML / KERAK.HTML NEO-BRUTALISM: GAME-CARTRIDGE PILLS, ZERO EXAM METRICS
            ========================================================================= */}
        <section
          aria-label="Skill Lab: Imtihondan oldin mahoratni oshirish markazi"
          className={`space-y-3 ${showIntro ? "opacity-0 pointer-events-none" : isIntroFinished ? "anim-paper-aside" : ""}`}
        >
          {/* Header: Dedicated Pre-Mock Upgrade Concept */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 px-0.5">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="badge by text-[11px] font-black shadow-[2px_2px_0_#1a1a1a]"
                  style={{ rotate: "-1deg" }}
                >
                  ⚡ Skill Lab • Trenajyor
                </span>
                <span className="badge bp text-[10px] font-black hidden sm:inline-flex" style={{ rotate: "1deg" }}>
                  Gamified EdTech
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--paper-ink)] tracking-tight m-0">
                Mock Testdan Oldin Skillarni "Upgrade" Qiling
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-bold text-[var(--paper-mut)] m-0 max-w-md sm:text-right leading-snug">
              Zerikarli testlar emas — interaktiv mini-o'yinlar orqali zaif nuqtalaringizni kuchaytiring
            </p>
          </div>

          {/* BENTO 4 CONTAINER (.bn .b4) */}
          <div className="bn b4">
            {/* 1. READING CARD (grid-area: s1) - Sky Blue Theme */}
            <div
              className="bt b cursor-pointer group flex flex-col justify-between p-5 sm:p-7 gap-4 transition-all relative overflow-hidden hover:!bg-[#8cc8f7] hover:!shadow-[7px_7px_0_#1a1a1a] hover:scale-[1.01]"
              style={{ gridArea: "s1" }}
              onClick={() => onNavigate("reading-xray")}
            >
              {/* DECORATIVE BOOK WATERMARK — placed AT THE TOP, clear of bottom button */}
              <div className="absolute -top-3 -right-3 sm:-top-5 sm:-right-5 opacity-[0.16] pointer-events-none group-hover:scale-110 group-hover:rotate-12 transition-transform duration-500 select-none">
                <BilimIcon name="book" size={135} />
              </div>

              {/* Top: Icon + Huge Bold Title + Badges + Description */}
              <div className="space-y-4 relative z-[1]">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div
                    className="ico-paper group-hover:scale-110 group-hover:rotate-6 transition-transform flex-shrink-0"
                    style={{ width: "60px", height: "60px" }}
                  >
                    <BilimIcon name="book" size={38} />
                  </div>
                  <h2
                    className="m-0 tracking-tight text-[#1a1a1a]"
                    style={{
                      fontSize: "clamp(2.4rem, 5.5vw, 3.6rem)",
                      fontWeight: 1000,
                      lineHeight: 1,
                    }}
                  >
                    Reading
                  </h2>
                </div>

                {/* 2. STICKER BADGES — scattered, playful rotation */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className="badge by font-black text-xs sm:text-sm px-3 py-1 border-2 border-[#1a1a1a] shadow-[2.5px_2.5px_0_#1a1a1a] group-hover:-translate-y-0.5 transition-transform"
                    style={{ rotate: "-2deg" }}
                  >
                    📖 4 ta o'yin
                  </span>
                  <span
                    className="badge bg font-black text-xs sm:text-sm px-3 py-1 border-2 border-[#1a1a1a] shadow-[2.5px_2.5px_0_#1a1a1a] group-hover:-translate-y-0.5 transition-transform"
                    style={{ rotate: "3deg" }}
                  >
                    ⚡ +15 XP
                  </span>
                </div>

                {/* 3. BIGGER DESCRIPTION with second.html .scr highlight */}
                <p
                  className="m-0 text-[#1a1a1a]"
                  style={{
                    fontSize: "clamp(1.15rem, 2.3vw, 1.35rem)",
                    lineHeight: 1.45,
                    fontWeight: 800,
                    opacity: 1,
                  }}
                >
                  Reading skillingizni qiziqarli mini-o'yinlar orqali{" "}
                  <span className="scr">upgrade</span> qiling!
                </p>
              </div>

              {/* 4. GOLD CTA BUTTON — vibrant, high contrast */}
              <div className="pt-3 mt-auto relative z-[1]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("reading-xray");
                  }}
                  className="btn gold w-full font-black text-sm sm:text-base py-3.5 px-4 shadow-[3.5px_3.5px_0_#1a1a1a] hover:bg-white hover:shadow-[5px_5px_0_#1a1a1a] flex items-center justify-center gap-2 border-[2.5px] border-[#1a1a1a] rounded-xl transition-all"
                >
                  <span>O'yinlarni boshlash</span>
                  <span className="text-base font-black">➔</span>
                </button>
              </div>
            </div>

            {/* 2. LISTENING CARD (grid-area: s2) - Purple Theme */}
            <div
              className="bt p cursor-pointer group flex flex-col justify-between p-6 sm:p-7 gap-4 transition-all"
              style={{ gridArea: "s2" }}
              onClick={() => onNavigate("listening")}
            >
              <div className="space-y-4">
                {/* 1. Top Header: Huge Title + Badge on the right */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="m-0 font-black text-3xl sm:text-4xl lg:text-5xl text-[var(--paper-ink)] tracking-tight leading-none">
                    Listening
                  </h3>
                  <span
                    className="badge bg font-black text-xs sm:text-sm px-3.5 py-1.5 shadow-[2.5px_2.5px_0_#1a1a1a] shrink-0"
                    style={{ rotate: "-1deg" }}
                  >
                    🎧 3 ta Trenajyor
                  </span>
                </div>

                {/* 3. One Punchy Sentence (Big & Clear Font) */}
                <p className="text-sm sm:text-base font-extrabold text-[#1a1a1a] leading-snug m-0">
                  Eshitish va ilg'ash qobiliyatingizni interaktiv o'yinlar bilan chiniqtiring!
                </p>

                {/* 2. Center Visual (HERO ELEMENT) & Chunky Tags */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <div className="flex flex-wrap gap-2.5 flex-1">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      🎬 Dub Together
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      🎯 Sniper Ear
                    </span>
                  </div>

                  <div className="shrink-0 group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-300">
                    <ListeningHeroVisual className="w-24 h-24 sm:w-28 sm:h-28" />
                  </div>
                </div>
              </div>

              {/* 4. Bottom CTA Button */}
              <div className="pt-2 mt-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("listening");
                  }}
                  className="btn out w-full font-black text-sm sm:text-base py-3.5 px-4 shadow-[3.5px_3.5px_0_#1a1a1a] hover:bg-[#b6ef88] hover:shadow-[5px_5px_0_#1a1a1a] flex items-center justify-center gap-2 border-[2.5px] border-[#1a1a1a] rounded-xl transition-all"
                >
                  <span>Mashqni boshlash</span>
                  <span className="text-base font-black">➔</span>
                </button>
              </div>
            </div>

            {/* 3. WRITING CARD (grid-area: s3) - Warm Yellow Theme */}
            <div
              className="bt y cursor-pointer group flex flex-col justify-between p-6 sm:p-7 gap-4 transition-all"
              style={{ gridArea: "s3" }}
              onClick={() => onNavigate("grammar")}
            >
              <div className="space-y-4">
                {/* 1. Top Header: Huge Title + Badge on the right */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="m-0 font-black text-3xl sm:text-4xl lg:text-5xl text-[var(--paper-ink)] tracking-tight leading-none">
                    Writing
                  </h3>
                  <span
                    className="badge bb font-black text-xs sm:text-sm px-3.5 py-1.5 shadow-[2.5px_2.5px_0_#1a1a1a] shrink-0"
                    style={{ rotate: "1deg" }}
                  >
                    ⚡ AI Upgrade
                  </span>
                </div>

                {/* 3. One Punchy Sentence (Big & Clear Font) */}
                <p className="text-sm sm:text-base font-extrabold text-[#1a1a1a] leading-snug m-0">
                  Oddiy gaplarni C1 akademik darajaga o'yin orqali olib chiqing!
                </p>

                {/* 2. Center Visual (HERO ELEMENT) & Chunky Tags */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <div className="flex flex-wrap gap-2.5 flex-1">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      🧱 Sentence Alchemist
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      🚀 C1 Booster
                    </span>
                  </div>

                  <div className="shrink-0 group-hover:scale-105 group-hover:rotate-6 transition-transform duration-300">
                    <WritingHeroVisual className="w-24 h-24 sm:w-28 sm:h-28" />
                  </div>
                </div>
              </div>

              {/* 4. Bottom CTA Button */}
              <div className="pt-2 mt-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("grammar");
                  }}
                  className="btn out w-full font-black text-sm sm:text-base py-3.5 px-4 shadow-[3.5px_3.5px_0_#1a1a1a] hover:bg-[#a8d9ff] hover:shadow-[5px_5px_0_#1a1a1a] flex items-center justify-center gap-2 border-[2.5px] border-[#1a1a1a] rounded-xl transition-all"
                >
                  <span>Yozishni kuchaytirish</span>
                  <span className="text-base font-black">➔</span>
                </button>
              </div>
            </div>

            {/* 4. SPEAKING CARD (grid-area: fq) - Mint Green Theme */}
            <div
              className="bt g cursor-pointer group flex flex-col justify-between p-6 sm:p-7 gap-4 transition-all"
              style={{ gridArea: "fq" }}
              onClick={() => onNavigate("speaking")}
            >
              <div className="space-y-4">
                {/* 1. Top Header: Huge Title + Badge on the right */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="m-0 font-black text-3xl sm:text-4xl lg:text-5xl text-[var(--paper-ink)] tracking-tight leading-none">
                    Speaking
                  </h3>
                  <span
                    className="badge by font-black text-xs sm:text-sm px-3.5 py-1.5 shadow-[2.5px_2.5px_0_#1a1a1a] shrink-0"
                    style={{ rotate: "-1.5deg" }}
                  >
                    🔥 Fluency Gym
                  </span>
                </div>

                {/* 3. One Punchy Sentence (Big & Clear Font) */}
                <p className="text-sm sm:text-base font-extrabold text-[#1a1a1a] leading-snug m-0">
                  To'xtab qolmasdan, ravon va tez gapirishni o'yinlar bilan oshiring!
                </p>

                {/* 2. Center Visual (HERO ELEMENT) & Chunky Tags */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <div className="flex flex-wrap gap-2.5 flex-1">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      🎬 Dub Together
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                      ⚡ Rapid Q&A
                    </span>
                  </div>

                  <div className="shrink-0 group-hover:scale-105 group-hover:rotate-2 transition-transform duration-300">
                    <SpeakingHeroVisual className="w-24 h-24 sm:w-28 sm:h-28" />
                  </div>
                </div>
              </div>

              {/* 4. Bottom CTA Button */}
              <div className="pt-2 mt-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("speaking");
                  }}
                  className="btn out w-full font-black text-sm sm:text-base py-3.5 px-4 shadow-[3.5px_3.5px_0_#1a1a1a] hover:bg-[var(--paper-y)] hover:shadow-[5px_5px_0_#1a1a1a] flex items-center justify-center gap-2 border-[2.5px] border-[#1a1a1a] rounded-xl transition-all"
                >
                  <span>Gapirishni boshlash</span>
                  <span className="text-base font-black">➔</span>
                </button>
              </div>
            </div>

            {/* 5. VOCAB CARD (grid-area: cta - TALL FEATURED BENTO CELL) - Orange-Red Theme */}
            <div
              className="bt o cursor-pointer flex flex-col justify-between relative overflow-hidden group p-6 sm:p-7 gap-5 transition-all"
              style={{ gridArea: "cta" }}
              onClick={() => onNavigate("grammar")}
            >
              {/* Background watermark */}
              <div className="deco absolute -right-3 -bottom-5 opacity-15 pointer-events-none group-hover:rotate-[-6deg] group-hover:scale-110 transition-transform">
                <BilimIcon name="sparkles" size={120} />
              </div>

              <div className="relative z-1 space-y-4">
                {/* 1. Top Header: Huge Title + Badge on the right */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-none m-0 tracking-tight">
                    Vocab
                  </h3>
                  <span
                    className="badge by font-black text-xs sm:text-sm px-3.5 py-1.5 shadow-[2.5px_2.5px_0_#1a1a1a] shrink-0"
                    style={{ rotate: "1deg" }}
                  >
                    💎 +3 000 So'z
                  </span>
                </div>

                {/* 3. One Punchy Sentence (Big & Clear Font) */}
                <p className="text-sm sm:text-base font-extrabold text-white leading-snug m-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
                  So'zlarni shunchaki yodlamang — mini-o'yinlar orqali xotiraga muhrlang!
                </p>

                {/* 2. Center Visual (HERO ELEMENT): ONE HUGE, BOLD FLASHCARD */}
                <div
                  className="p-5 sm:p-6 bg-[#fffef8] text-[#1a1a1a] border-[3.5px] border-[#1a1a1a] shadow-[6px_6px_0_#1a1a1a] rounded-2xl relative my-3 transform -rotate-1 group-hover:rotate-0 transition-transform duration-300"
                >
                  {/* Top Bar of Flashcard */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="badge by font-black text-xs sm:text-sm px-3 py-1 border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a]">
                      C1 LEVEL
                    </span>
                    <VocabDiamondVisual className="w-10 h-10 sm:w-12 sm:h-12" />
                  </div>

                  {/* Huge Word */}
                  <div className="my-2">
                    <div className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#1a1a1a] tracking-tight leading-none uppercase">
                      UBIQUITOUS
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--paper-mut)] mt-1.5">
                      /juːˈbɪk.wɪ.təs/ • adj.
                    </div>
                  </div>

                  {/* Clear Bold Meaning */}
                  <div className="mt-3.5 pt-3 border-t-2 border-dashed border-[#1a1a1a]/30">
                    <span className="inline-block bg-[#b6ef88] text-[#1a1a1a] font-black text-sm sm:text-base px-3.5 py-1.5 rounded-xl border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a]">
                      "Har joyda mavjud"
                    </span>
                  </div>
                </div>

                {/* Big bold game tags below it */}
                <div className="flex flex-wrap gap-2.5 my-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                    ⚔️ Sinonimlar Jangi
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1a1a1a] font-black text-xs sm:text-sm border-[2.5px] border-[#1a1a1a] rounded-xl shadow-[3px_3px_0_#1a1a1a] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#1a1a1a] transition-all">
                    🧪 Kontekst O'yini
                  </span>
                </div>
              </div>

              {/* 4. Bottom CTA Button (Full Width) */}
              <div className="pt-2 relative z-1 mt-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate("grammar");
                  }}
                  className="btn gold w-full font-black text-sm sm:text-base py-3.5 px-4 shadow-[4px_4px_0_#1a1a1a] hover:bg-white hover:shadow-[6px_6px_0_#1a1a1a] flex items-center justify-center gap-2 border-[3px] border-[#1a1a1a] rounded-xl transition-all"
                >
                  <span>⚡ Lug'at o'yinlarini ochish</span>
                  <span className="font-black text-lg">➔</span>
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
          <span><b>MockAI</b> — Rasmiy CEFR Multilevel & IELTS AI Platformasi</span>
        </div>
        <span>© 2026 Mock AI. Barcha huquqlar himoyalangan.</span>
      </footer>
    </div>
  );
}
