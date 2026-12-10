import { useState, useRef, useEffect, useCallback } from "react";
import LiveSubtitle from "@/components/ui/LiveSubtitle";
import { PageProps } from "../App";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { MockAiLogo } from "@/components/MockAiLogo";
import { assess, Assessment } from "@/lib/assessment";
import { loadSpeakingExam, SpeakingMockData } from "@/lib/exam-loader";
import { saveTestResult, isNewPersonalRecord, getActiveUser, calculateStats, UserProfileData } from "@/lib/storage";
import { PersonalRecordModal } from "@/components/PersonalRecordModal";
import { GeminiLive, prefetchLiveToken, type GeminiTokenUsage } from "@/lib/gemini-live";

type Message = {
  role: "user" | "assistant" | "tool";
  content: string;
  feedback?: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: any[];
  phase?: string;
};

type ExpressionMood = "listening" | "smile" | "hmm" | "yes" | "aha" | "laugh" | "breathing";

interface LiveExpression {
  mood: ExpressionMood;
  title: string;
  sub: string;
  bg: string;
}

const LIVE_EXPRESSIONS: Record<ExpressionMood, LiveExpression> = {
  listening: {
    mood: "listening",
    title: "Kulimsirab tinglamoqda",
    sub: "Bemalol gapiring, sizni diqqat bilan eshityapman",
    bg: "var(--paper-b)",
  },
  smile: {
    mood: "smile",
    title: "Kulimsirash · Ajoyib!",
    sub: "Fikringiz juda qiziq, davom eting!",
    bg: "var(--paper-y)",
  },
  hmm: {
    mood: "hmm",
    title: "Hmm... qiziq fikr!",
    sub: "Bosh irg'ab ma'qullamoqda",
    bg: "var(--paper-p)",
  },
  yes: {
    mood: "yes",
    title: "Yes! To'ppa-to'g'ri",
    sub: "Sizni juda yaxshi tushunyapman",
    bg: "var(--paper-g)",
  },
  aha: {
    mood: "aha",
    title: "Haa, tushunarli!",
    sub: "Haqiqatan ham shunday, davom eting",
    bg: "var(--paper-y)",
  },
  laugh: {
    mood: "laugh",
    title: "Haha, zo'r aytdingiz!",
    sub: "Samimiy kulimsirash va qo'llab-quvvatlash",
    bg: "var(--paper-g)",
  },
  breathing: {
    mood: "breathing",
    title: "Nafas olib davom etmoqda...",
    sub: "Tabiiy pauza",
    bg: "var(--paper-p)",
  },
};

const TOPIC_SUGGESTIONS = [
  {
    title: "Sayohat va Orzular",
    prompt: "Let's talk about travel and dream destinations! Ask me an engaging question about where I'd love to travel.",
  },
  {
    title: "Texnologiya va Kelajak",
    prompt: "Let's switch to a fun topic about technology and daily life! Ask me how technology changes my routine.",
  },
  {
    title: "Kino, Musiqa va Bo'sh Vaqt",
    prompt: "Let's chat about movies, music, or how I unwind in my free time! Ask me a fun question about it.",
  },
];

function HandDrawnExpressionFace({ mood }: { mood: ExpressionMood }) {
  return (
    <svg viewBox="0 0 64 64" width={54} height={54} className="overflow-visible select-none shrink-0" aria-hidden="true">
      {/* Offset Ink Shadow */}
      <path
        d="M32 7C47 6 57 16 57 31C57 47 46 57 31 57C16 57 7 46 7 32C7 16 17 8 32 7Z"
        fill="#1a1a1a"
        transform="translate(2.5, 2.5)"
      />
      {/* Organic Blob Face Base */}
      <path
        d="M32 7C47 6 57 16 57 31C57 47 46 57 31 57C16 57 7 46 7 32C7 16 17 8 32 7Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Rosy Cheeks */}
      <ellipse cx="17" cy="36" rx="4.2" ry="2.6" fill="#ff8f85" />
      <ellipse cx="47" cy="36" rx="4.2" ry="2.6" fill="#ff8f85" />

      {/* Eyes depending on mood */}
      {mood === "laugh" || mood === "smile" || mood === "yes" ? (
        <>
          <path d="M18 27c2.5-4 6.5-4 9 0" fill="none" stroke="#1a1a1a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M37 27c2.5-4 6.5-4 9 0" fill="none" stroke="#1a1a1a" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : mood === "hmm" ? (
        <>
          <path d="M17 22l9-2" fill="none" stroke="#1a1a1a" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M38 20l9 2" fill="none" stroke="#1a1a1a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="22" cy="27" r="3.2" fill="#1a1a1a" />
          <circle cx="42" cy="27" r="3.2" fill="#1a1a1a" />
        </>
      ) : (
        <>
          <circle cx="22" cy="27" r="3.4" fill="#1a1a1a" />
          <circle cx="42" cy="27" r="3.4" fill="#1a1a1a" />
          <circle cx="20.8" cy="25.8" r="1.1" fill="#fffef8" />
          <circle cx="40.8" cy="25.8" r="1.1" fill="#fffef8" />
        </>
      )}

      {/* Mouth depending on mood */}
      {mood === "laugh" || mood === "yes" ? (
        <path
          d="M20 37c4 9 20 9 24 0z"
          fill="#ff5722"
          stroke="#1a1a1a"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      ) : mood === "hmm" ? (
        <path d="M24 41c5-2 11 1 15-1" fill="none" stroke="#1a1a1a" strokeWidth="3.2" strokeLinecap="round" />
      ) : mood === "aha" ? (
        <ellipse cx="32" cy="41" rx="4.5" ry="5.5" fill="#ff5722" stroke="#1a1a1a" strokeWidth="2.8" />
      ) : (
        <path d="M21 37c4 7 18 7 22 0" fill="none" stroke="#1a1a1a" strokeWidth="3.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function SpeakingTest({ onNavigate }: PageProps) {
  const [user, setUser] = useState<UserProfileData | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [finalizedTranscript, setFinalizedTranscript] = useState("");
  const [liveInterimText, setLiveInterimText] = useState("");
  const [mode, setMode] = useState<"selection" | "practice" | "mock_setup" | "mock" | "practice_summary">("selection");
  const [mockPhase, setMockPhase] = useState<
    | "part1.1_intro"
    | "part1.1_q_think"
    | "part1.1_q_speak"
    | "part1.2_intro"
    | "part1.2_images_think"
    | "part1.2_images_speak"
    | "part1.2_followup_think"
    | "part1.2_followup_speak"
    | "part2_intro"
    | "part2_prep"
    | "part2_speak"
    | "part3_intro"
    | "part3_prep"
    | "part3_speak"
    | "completed"
    | "assessment"
  >("part1.1_intro");
  const [mockQuestionIndex, setMockQuestionIndex] = useState(0);
  const [mockTimeLeft, setMockTimeLeft] = useState(0);
  const [mockIsTimerRunning, setMockIsTimerRunning] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<Assessment | null>(null);
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");
  const assessmentPending = useRef(false);
  const speakingAttemptId = useRef("");
  const [isAssessing, setIsAssessing] = useState(false);
  const [practiceStats, setPracticeStats] = useState<any>(null);
  const [mockCurrentSubtitle, setMockCurrentSubtitle] = useState("");
  const [liveExpression, setLiveExpression] = useState<LiveExpression>(LIVE_EXPRESSIONS.listening);


  useEffect(() => {
    setUser(getActiveUser());
    prefetchLiveToken(false);
  }, []);

  const [mockData, setMockData] = useState<SpeakingMockData | null>(null);
  const [loadingMock, setLoadingMock] = useState(false);
  const [mockLoadError, setMockLoadError] = useState("");
  const mockDataRef = useRef<SpeakingMockData | null>(null);
  useEffect(() => {
    mockDataRef.current = mockData;
  }, [mockData]);

  const fetchFreshMock = useCallback(async () => {
    setLoadingMock(true);
    setMockLoadError("");
    try {
      const fresh = await loadSpeakingExam();
      mockDataRef.current = fresh;
      setMockData(fresh);
    } catch (err) {
      setMockLoadError(err instanceof Error ? err.message : "Yangi Speaking Mock topshirig‘ini yuklab bo‘lmadi.");
    } finally {
      setLoadingMock(false);
    }
  }, []);

  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  const mockPhaseRef = useRef(mockPhase);
  useEffect(() => {
    mockPhaseRef.current = mockPhase;
  }, [mockPhase]);
  const mockQuestionIndexRef = useRef(mockQuestionIndex);
  useEffect(() => {
    mockQuestionIndexRef.current = mockQuestionIndex;
  }, [mockQuestionIndex]);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const live = useRef<GeminiLive | null>(null);
  const sessionStartTimeRef = useRef(0);
  const messagesRef = useRef<Message[]>([]);
  const utteranceRef = useRef("");
  const outputRef = useRef("");
  const [connectionError,setConnectionError] = useState("");
  const [connecting,setConnecting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [tokenUsage, setTokenUsage] = useState<GeminiTokenUsage | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  function appendTurn(turn:Message) {
    if (!turn.content.trim()) return;
    messagesRef.current = [...messagesRef.current,turn];
    setMessages(messagesRef.current);
  }

  function commitMockAnswer() {
    const content = utteranceRef.current.trim();
    utteranceRef.current = "";
    setLiveInterimText("");
    if (content && mockPhaseRef.current.endsWith("_speak")) {
      const turn: Message = {role:"user", content, phase:mockPhaseRef.current};
      messagesRef.current = [...messagesRef.current, turn];
      setMessages(messagesRef.current);
    }
  }

  const handleTimerEnd = async () => {
    const session = live.current;
    if (!session) return;
    if (mockPhaseRef.current.endsWith("_speak")) {
      setMockIsTimerRunning(false);
      await session.finishAnswer();
      if (live.current !== session) return;
    }
    commitMockAnswer();
    const phase = mockPhaseRef.current;
    if (phase === "part1.1_q_think") {
      mockPhaseRef.current = "part1.1_q_speak";
      setMockPhase("part1.1_q_speak");
      setMockTimeLeft(30);
    } else if (phase === "part1.1_q_speak") {
      const nextIdx = mockQuestionIndexRef.current + 1;
      const totalP1 = mockDataRef.current?.part1_1.length ?? 0;
      if (nextIdx < totalP1) {
        mockQuestionIndexRef.current = nextIdx;
        setMockQuestionIndex(nextIdx);
        mockPhaseRef.current = "part1.1_q_think";
        setMockPhase("part1.1_q_think");
        setMockTimeLeft(5);
        readExamPrompt();
      } else {
        mockPhaseRef.current = "part1.2_intro";
        setMockPhase("part1.2_intro");
        setMockIsTimerRunning(false);
        readExamPrompt();
      }
    } else if (phase === "part1.2_images_think") {
      mockPhaseRef.current = "part1.2_images_speak";
      setMockPhase("part1.2_images_speak");
      setMockTimeLeft(45);
    } else if (phase === "part1.2_images_speak") {
      mockPhaseRef.current = "part1.2_followup_think";
      setMockPhase("part1.2_followup_think");
      mockQuestionIndexRef.current = 0;
      setMockQuestionIndex(0);
      setMockTimeLeft(5);
      readExamPrompt();
    } else if (phase === "part1.2_followup_think") {
      mockPhaseRef.current = "part1.2_followup_speak";
      setMockPhase("part1.2_followup_speak");
      setMockTimeLeft(30);
    } else if (phase === "part1.2_followup_speak") {
      const nextIdx = mockQuestionIndexRef.current + 1;
      const totalFollowups = mockDataRef.current?.part1_2_followups.length ?? 0;
      if (nextIdx < totalFollowups) {
        mockQuestionIndexRef.current = nextIdx;
        setMockQuestionIndex(nextIdx);
        mockPhaseRef.current = "part1.2_followup_think";
        setMockPhase("part1.2_followup_think");
        setMockTimeLeft(5);
        readExamPrompt();
      } else {
        mockPhaseRef.current = "part2_intro";
        setMockPhase("part2_intro");
        setMockIsTimerRunning(false);
        readExamPrompt();
      }
    } else if (phase === "part2_prep") {
      mockPhaseRef.current = "part2_speak";
      setMockPhase("part2_speak");
      setMockTimeLeft(120);
    } else if (phase === "part2_speak") {
      mockPhaseRef.current = "part3_intro";
      setMockPhase("part3_intro");
      setMockIsTimerRunning(false);
      readExamPrompt();
    } else if (phase === "part3_prep") {
      mockPhaseRef.current = "part3_speak";
      setMockPhase("part3_speak");
      setMockTimeLeft(120);
    } else if (phase === "part3_speak") {
      setMockIsTimerRunning(false);
      stopSession();
      mockPhaseRef.current = "assessment";
      setMockPhase("assessment");
      generateAssessment(messagesRef.current);
    }
  };

  useEffect(() => {
    let interval: any;
    if (mode === "mock" && mockIsTimerRunning && mockTimeLeft > 0) {
      interval = setInterval(() => {
        setMockTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (mode === "mock" && mockIsTimerRunning && mockTimeLeft === 0) {
      handleTimerEnd();
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [mode, mockIsTimerRunning, mockTimeLeft]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, finalizedTranscript, liveInterimText, isThinking]);

  function promptFinished() {
      if (modeRef.current === "mock") {
        const phase = mockPhaseRef.current;
        if (phase === "part1.1_intro") {
          mockPhaseRef.current = "part1.1_q_think";
          setMockPhase("part1.1_q_think");
          mockQuestionIndexRef.current = 0;
          setMockQuestionIndex(0);
          setMockTimeLeft(5);
          setMockIsTimerRunning(false);
          setMockCurrentSubtitle("");
          readExamPrompt();
        } else if (
          phase === "part1.1_q_think" ||
          phase === "part1.2_images_think" ||
          phase === "part1.2_followup_think"
        ) {
          setMockCurrentSubtitle("");
          setMockIsTimerRunning(true);
        } else if (phase === "part1.2_intro") {
          mockPhaseRef.current = "part1.2_images_think";
          setMockPhase("part1.2_images_think");
          setMockTimeLeft(15);
          setMockIsTimerRunning(false);
          setMockCurrentSubtitle("");
          readExamPrompt();
        } else if (phase === "part2_intro") {
          mockPhaseRef.current = "part2_prep";
          setMockPhase("part2_prep");
          setMockTimeLeft(60);
          setMockIsTimerRunning(false);
          setMockCurrentSubtitle("");
          readExamPrompt();
        } else if (phase === "part3_intro") {
          mockPhaseRef.current = "part3_prep";
          setMockPhase("part3_prep");
          setMockTimeLeft(60);
          setMockIsTimerRunning(false);
          setMockCurrentSubtitle("");
          readExamPrompt();
        } else if (phase === "part2_prep" || phase === "part3_prep") {
          setMockCurrentSubtitle("");
          setMockIsTimerRunning(true);
        }
      }
  }

  const promptPhase = useRef("");
  function readExamPrompt() {
      const phase = mockPhaseRef.current;
      const activeMock = mockDataRef.current;
      let textToSpeak = "";

      if (phase === "part1.1_intro") {
        textToSpeak = "Welcome to the test. Let's begin with Part 1. I will ask you some simple questions.";
      } else if (phase === "part1.1_q_think") {
        textToSpeak = activeMock?.part1_1[mockQuestionIndexRef.current] || "";
      } else if (phase === "part1.2_intro") {
        textToSpeak = "Now let's move to Part 1.2. Please compare and describe these two scenes.";
      } else if (phase === "part1.2_images_think") {
        textToSpeak = activeMock?.part1_2_task || "";
      } else if (phase === "part1.2_followup_think") {
        textToSpeak = activeMock?.part1_2_followups[mockQuestionIndexRef.current] || "";
      } else if (phase === "part2_intro") {
        textToSpeak =
          "Now let's move to Part 2. You will have 1 minute to prepare, and then you will speak for 2 minutes covering all the questions.";
      } else if (phase === "part2_prep") {
        textToSpeak = "Here is your topic card. Your one minute preparation time begins now.";
      } else if (phase === "part3_intro") {
        textToSpeak =
          `Let's move on to Part 3. Please look at the table about ${activeMock?.part3.title || "the topic"}.`;
      } else if (phase === "part3_prep") {
        textToSpeak =
          "You have one minute to prepare, and then you will speak for two minutes. Your preparation time begins now.";
      }

    if (textToSpeak) {
      promptPhase.current = phase;
      setMockIsTimerRunning(false);
      setMockCurrentSubtitle(textToSpeak);
      appendTurn({role:"assistant",content:textToSpeak,phase});
      live.current?.text("Read aloud exactly: " + JSON.stringify(textToSpeak));
    }
  }

  const generateAssessment = async (history: Message[]) => {
    if (assessmentPending.current) return;
    setAssessmentError("");
    if (!history.some(m => m.role === "user" && m.content.trim())) {
      setAssessmentError("Baholash uchun yozib olingan javob yo‘q.");
      return;
    }
    assessmentPending.current = true;
    setIsAssessing(true);
    try {
      const turns = history.map(({role, content, phase}) => ({role, content, phase}));
      const grade = await assess("speaking", JSON.stringify({tasks: mockDataRef.current, turns}));
      const isRecord = isNewPersonalRecord("speaking", grade.score, speakingAttemptId.current);
      saveTestResult({id: speakingAttemptId.current, rating75: grade.score, testType: "speaking", title: "Speaking · AI mock", score: grade.score,
        total: 75, percentage: Math.round(grade.score / 75 * 100), cefrLevel: grade.level,
        details: {feedback: grade.parts.map(p => p.feedback).join("\n")}});
      setAssessmentResult(grade);
      if (isRecord) setShowRecordModal(true);
    } catch {
      setAssessmentError("AI baholash yakunlanmadi. Qayta urinib ko‘ring.");
    } finally {
      assessmentPending.current = false;
      setIsAssessing(false);
    }
  };

  function stopSession() {
    if (modeRef.current === "mock") commitMockAnswer();
    else if (utteranceRef.current) appendTurn({role:"user",content:utteranceRef.current});
    if (modeRef.current === "practice" && outputRef.current) appendTurn({role:"assistant",content:outputRef.current});
    utteranceRef.current = "";
    outputRef.current = "";
    live.current?.close();
    live.current = null;
    setIsRecording(false);
    setConnecting(false);
    setMockIsTimerRunning(false);
    setIsThinking(false);
    setIsSpeaking(false);
    setLiveInterimText("");
    setMicLevel(0);
  }

  async function finishMock() {
    const session = live.current;
    setMockIsTimerRunning(false);
    await session?.finishAnswer();
    if (!session || live.current !== session) return;
    stopSession();
    mockPhaseRef.current = "assessment";
    setMockPhase("assessment");
    generateAssessment(messagesRef.current);
  }

  function startSession() {
    if (live.current) return;
    const mock = modeRef.current === "mock";
    setConnecting(true);
    setTokenUsage(null);
    setConnectionError("");
    messagesRef.current = [];
    setMessages([]);
    setFinalizedTranscript("");
    setAssessmentError("");
    setAssessmentResult(null);
    speakingAttemptId.current = crypto.randomUUID();
    if (mock) {
      mockPhaseRef.current = "part1.1_intro";
      setMockPhase("part1.1_intro");
      mockQuestionIndexRef.current = 0;
      setMockQuestionIndex(0);
      setMockTimeLeft(0);
      setMockCurrentSubtitle("");
    }
    try {
      const session = new GeminiLive(mock,{
        phase:() => mockPhaseRef.current,
        ready:() => {
          setIsRecording(true);
          setConnecting(false);
          sessionStartTimeRef.current = Date.now();
          if (mock) readExamPrompt();
          else session.text('Begin the prepared Alice and Sarvar demo. Say only "Hello Sarvar! How are you?" warmly, then wait for Sarvar to greet you before mentioning the previous food conversation.');
        },
        error:message => { stopSession(); setConnectionError(message); },
        speaking:active => {
          setIsSpeaking(active);
          setIsThinking(false);
          setLiveExpression(active ? LIVE_EXPRESSIONS.smile : LIVE_EXPRESSIONS.listening);
        },
        micLevel: (rms) => setMicLevel(rms),
        usage: setTokenUsage,
        interrupted: () => {
          if (!mock && outputRef.current.trim()) {
            appendTurn({ role: "assistant", content: outputRef.current });
          }
          outputRef.current = "";
          setFinalizedTranscript("");
        },
        input:(text) => {
          utteranceRef.current += text;
          setLiveInterimText(utteranceRef.current);
        },
        output:text => {
          if (mock) return;
          if (utteranceRef.current) {
            appendTurn({role:"user",content:utteranceRef.current});
            utteranceRef.current = "";
            setLiveInterimText("");
          }
          outputRef.current += text;
          setFinalizedTranscript(outputRef.current);
        },
        complete:() => {
          if (mock) {
            if (promptPhase.current === mockPhaseRef.current) promptFinished();
          } else {
            appendTurn({role:"assistant",content:outputRef.current});
            outputRef.current = "";
            setFinalizedTranscript("");
          }
        },
      });
      live.current = session;
      void session.start();
    } catch {
      stopSession();
      setConnectionError("Brauzer mikrofon orqali jonli suhbatni boshlay olmadi.");
    }
  }

  function handleStartPracticeDirectly() {
    modeRef.current = "practice";
    setMode("practice");
    startSession();
  }

  useEffect(() => () => { live.current?.close(); live.current = null; }, []);

  const finishPractice = () => {
    stopSession();
    const endTime = Date.now();
    const durationMins = (endTime - (sessionStartTimeRef.current || endTime)) / 60000;

    let totalWords = 0;
    let fillerCount = 0;
    const fillerRegex = /\b(um|uh|like|you know|hmm)\b/gi;

    const userMsgs = messagesRef.current.filter((m) => m.role === "user");
    userMsgs.forEach((m) => {
      const words = m.content.split(/\s+/).filter(Boolean).length;
      totalWords += words;
      const matches = m.content.match(fillerRegex);
      if (matches) fillerCount += matches.length;
    });

    const wpm = durationMins > 0 ? Math.round(totalWords / durationMins) : 0;

    const stats = {
      durationMins: durationMins.toFixed(1),
      wpm,
      fillerCount,
      date: new Date().toISOString(),
    };

    setPracticeStats(stats);

    try {
      const history = JSON.parse(localStorage.getItem("speaking_practice_history") || "[]");
      history.push({ stats, topic: "Erkin Mashq (Free Practice)", transcript: messagesRef.current });
      localStorage.setItem("speaking_practice_history", JSON.stringify(history));
    } catch (e) {}

    setMode("practice_summary");
  };

  // ==================== 1. SELECTION SCREEN (Redesigned with mockai-blob-handdrawn) ====================
  if (mode === "selection") {
    return (
      <div className="reading-paper-container h-screen overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--paper-ink)] select-none">
        <header className="shrink-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-4 sm:px-6 py-2 flex items-center justify-between">
          <div
            onClick={() => onNavigate("dashboard")}
            className="cursor-pointer transition-opacity duration-150"
            title="Bosh sahifaga qaytish"
          >
            <MockAiLogo size={42} withText={true} textSize="md" />
          </div>

          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "14px", padding: "7px 14px" }}
          >
            <BilimIcon name="back" size={18} />
            <span>Dashboard</span>
          </button>
        </header>

        <main className="w-full flex-1 min-h-0 overflow-hidden p-[6px] grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* LEFT COLUMN: ERKIN MASHQ (LIVE AI PARTNER) */}
          <div className="lg:col-span-6 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-7 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w1)" }}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div
                    className="paper-icon-blob shrink-0"
                    style={{
                      width: "64px",
                      height: "64px",
                      background: "var(--paper-y)",
                      borderWidth: "3px",
                      boxShadow: "3px 3px 0 var(--paper-ink)",
                    }}
                  >
                    <BilimIcon name="mic" size={36} />
                  </div>
                  <div className="space-y-1">
                    <h1 className="text-3xl sm:text-[34px] font-black text-[var(--paper-ink)] tracking-tight leading-none m-0">
                      Erkin Mashq (Practice)
                    </h1>
                    <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] leading-snug m-0">
                      AI suhbatdosh bilan jonli, tezkor va tabiiy ingliz tilida muloqot qiling.
                    </p>
                  </div>
                </div>

                <div
                  className="p-4 sm:p-5 bg-[var(--paper-soft)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] space-y-3"
                  style={{ borderRadius: "var(--w2)" }}
                >
                  <h3 className="font-black text-base sm:text-lg uppercase tracking-wide text-[var(--paper-o)] m-0">
                    Erkin Mashq Afzalliklari:
                  </h3>
                  <ul className="space-y-2.5 text-sm sm:text-[15px] font-bold text-[var(--paper-ink)] pl-1 m-0">
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[-8deg]"
                        style={{ borderRadius: "58% 42% 46% 54% / 44% 58% 42% 56%" }}
                      />
                      <span>Tezkor STT va jonli his-tuyg'ular (Hmm, Haa, Yes, kulimsirash).</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[10deg]"
                        style={{ borderRadius: "43% 57% 55% 45% / 56% 42% 58% 44%" }}
                      />
                      <span>Mavzu tugasa, AI yangi qiziqarli mavzularni o'zi taklif qiladi.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-[6px] rotate-[-5deg]"
                        style={{ borderRadius: "52% 48% 40% 60% / 48% 55% 45% 52%" }}
                      />
                      <span>Doimiy ko'rinib turuvchi jonli transkripsiya va grammatik tavsiyalar.</span>
                    </li>
                  </ul>
                </div>

                <div
                  className="p-4 bg-[#fffdf0] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center gap-4 text-sm font-bold text-[var(--paper-ink)]"
                  style={{ borderRadius: "var(--w1)" }}
                >
                  <div
                    className="paper-icon-blob shrink-0"
                    style={{
                      width: "46px",
                      height: "46px",
                      background: "var(--paper-g)",
                      borderWidth: "2px",
                    }}
                  >
                    <BilimIcon name="volume" size={24} />
                  </div>
                  <div className="leading-snug">
                    <b className="block font-black text-base sm:text-[17px] text-[var(--paper-o)] mb-0.5">
                      Tabiiy Muloqot:
                    </b>
                    AI sizning ismingiz va maqsad darajangizni biladi — ortiqcha shablon savollarsiz darhol suhbat boshlanadi.
                  </div>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between gap-3 border-t-2 border-dashed border-[var(--paper-ink)]/20">
                <button
                  type="button"
                  onClick={() => onNavigate("dashboard")}
                  className="btn out font-black flex items-center justify-center cursor-pointer"
                  style={{
                    borderRadius: "var(--w1)",
                    fontSize: "16px",
                    padding: "10px 16px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="back" size={21} />
                  <span>Orqaga</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartPracticeDirectly}
                  className="btn yellow font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
                  style={{
                    borderRadius: "var(--w2)",
                    fontSize: "16px",
                    padding: "10px 18px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="mic" size={22} />
                  <span>Mashqni Boshlash</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: CEFR MOCK TEST */}
          <div className="lg:col-span-6 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-7 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w2)" }}
            >
              <div className="space-y-4">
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
                    <BilimIcon name="trophy" size={36} />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-3xl sm:text-[34px] font-black text-[var(--paper-ink)] tracking-tight leading-none m-0">
                      CEFR Speaking Mock
                    </h2>
                    <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] leading-snug m-0">
                      3 qismdan iborat rasmiy Multilevel imtihon simulyatsiyasi va AI baholash.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      part: "Part 1 (A1–B1):",
                      desc: "3 ta qisqa savol hamda 2 ta rasmni taqqoslab tasvirlash.",
                      bg: "bg-[#f5eeff]",
                      r: "var(--w1)",
                    },
                    {
                      part: "Part 2 (B2):",
                      desc: "Mavzu kartochkasi asosida 1 daqiqa tayyorgarlik va 2 daqiqa nutq.",
                      bg: "bg-[#fffbe8]",
                      r: "var(--w2)",
                    },
                    {
                      part: "Part 3 (C1):",
                      desc: "Jadvaldagi afzallik va kamchiliklar asosida chuqur tahliliy munozara.",
                      bg: "bg-[#eaf4ff]",
                      r: "var(--w1)",
                    },
                  ].map((item) => (
                    <div
                      key={item.part}
                      className={`p-3.5 sm:p-4 ${item.bg} border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)]`}
                      style={{ borderRadius: item.r }}
                    >
                      <b className="block text-base sm:text-[17px] font-black text-[var(--paper-o)] mb-0.5">
                        {item.part}
                      </b>
                      <p className="text-sm font-bold text-[var(--paper-ink)] m-0 leading-snug">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t-2 border-dashed border-[var(--paper-ink)]/20">
                <button
                  type="button"
                  onClick={() => {
                    setMockPhase("part1.1_intro");
                    setMode("mock");
                    void fetchFreshMock();
                  }}
                  className="btn purple font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
                  style={{
                    borderRadius: "var(--w1)",
                    fontSize: "16px",
                    padding: "10px 18px",
                    gap: "8px",
                  }}
                >
                  <BilimIcon name="play" size={22} />
                  <span>Mock Testni Boshlash</span>
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ==================== 2. PRACTICE SUMMARY SCREEN ====================
  if (mode === "practice_summary") {
    return (
      <div className="reading-paper-container h-screen overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--paper-ink)] select-none">
        <header className="shrink-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-4 sm:px-6 py-2 flex items-center justify-between">
          <div onClick={() => setMode("selection")} className="cursor-pointer">
            <MockAiLogo size={42} withText={true} textSize="md" />
          </div>
          <button
            type="button"
            onClick={() => setMode("selection")}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "14px", padding: "7px 14px" }}
          >
            <BilimIcon name="back" size={18} />
            <span>Orqaga</span>
          </button>
        </header>

        <main className="flex-1 min-h-0 p-4 sm:p-6 max-w-4xl w-full mx-auto flex flex-col justify-center">
          <div
            className="paper-box p-6 sm:p-8 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] space-y-6"
            style={{ borderRadius: "var(--w1)" }}
          >
            <div className="flex items-center gap-4">
              <div
                className="paper-icon-blob shrink-0"
                style={{ width: "60px", height: "60px", background: "var(--paper-g)", borderWidth: "3px" }}
              >
                <BilimIcon name="trophy" size={32} />
              </div>
              <div>
                <span className="block text-sm font-black uppercase tracking-wider text-[var(--paper-o)]">
                  Mashq Yakunlandi
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[var(--paper-ink)] m-0">
                  Ajoyib Nutq Mashg'uloti!
                </h2>
              </div>
            </div>

            {practiceStats && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div
                  className="p-4 bg-[#fffbe8] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)]"
                  style={{ borderRadius: "var(--w1)" }}
                >
                  <div className="text-3xl font-black text-[var(--paper-ink)]">
                    {practiceStats.durationMins} <span className="text-base font-bold text-[var(--paper-mut)]">daq</span>
                  </div>
                  <div className="text-sm font-black text-[var(--paper-o)] uppercase mt-1">Davomiyligi</div>
                </div>
                <div
                  className="p-4 bg-[#eaf4ff] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)]"
                  style={{ borderRadius: "var(--w2)" }}
                >
                  <div className="text-3xl font-black text-[var(--paper-ink)]">{practiceStats.wpm}</div>
                  <div className="text-sm font-black text-[var(--paper-o)] uppercase mt-1">Tezlik (WPM)</div>
                </div>
                <div
                  className="p-4 bg-[#f5eeff] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)]"
                  style={{ borderRadius: "var(--w1)" }}
                >
                  <div className="text-3xl font-black text-[var(--paper-ink)]">{practiceStats.fillerCount}</div>
                  <div className="text-sm font-black text-[var(--paper-o)] uppercase mt-1">To'ldiruvchi so'zlar</div>
                </div>
              </div>
            )}

            <div className="pt-3 border-t-2 border-dashed border-[var(--paper-ink)]/20 flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setMode("selection")}
                className="btn out font-black flex items-center justify-center cursor-pointer"
                style={{ borderRadius: "var(--w1)", fontSize: "16px", padding: "10px 16px", gap: "8px" }}
              >
                <BilimIcon name="back" size={21} />
                <span>Speaking Menyusi</span>
              </button>
              <button
                type="button"
                onClick={handleStartPracticeDirectly}
                className="btn yellow font-black flex items-center justify-center cursor-pointer"
                style={{ borderRadius: "var(--w2)", fontSize: "16px", padding: "10px 16px", gap: "8px" }}
              >
                <BilimIcon name="replay" size={21} />
                <span>Yana Suhbatlashish</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ==================== 3. MOCK ASSESSMENT RESULTS ====================
  if (mode === "mock" && (mockPhase === "completed" || mockPhase === "assessment")) {
    const CRITERIA_LABELS: Record<string, string> = {
      fluency_coherence: "Ravonlik va Mantiq (Fluency)",
      lexical_resource: "Lug'at Boyligi (Vocabulary)",
      grammar_accuracy: "Grammatik To'g'rilik (Grammar)",
      pronunciation: "Talaffuz (Pronunciation)",
      task_achievement: "Vazifani Bajarish (Task Achievement)",
    };

    return (
      <div className="reading-paper-container min-h-screen flex flex-col bg-[var(--paper)] text-[var(--paper-ink)]">
        <header className="sticky top-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div
            onClick={() => {
              setMode("selection");
              setAssessmentResult(null);
            }}
            className="cursor-pointer"
          >
            <MockAiLogo size={42} withText={true} textSize="md" />
          </div>
          <button
            type="button"
            onClick={() => {
              setMode("selection");
              setAssessmentResult(null);
            }}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "14px", padding: "7px 14px" }}
          >
            <BilimIcon name="back" size={18} />
            <span>Orqaga</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
          {assessmentError && !isAssessing ? (
            <section className="paper-box p-5 space-y-4"><p role="alert">{assessmentError}</p>
              {messagesRef.current.some(m => m.role === "user") && <button className="btn gold" onClick={() => generateAssessment(messagesRef.current)}>Qayta tekshirish</button>}
            </section>
          ) : isAssessing || !assessmentResult ? (
            <div
              className="paper-box p-10 max-w-md mx-auto my-12 bg-[var(--paper-card)] text-center space-y-4"
              style={{ borderRadius: "var(--w1)" }}
            >
              <div className="flex justify-center">
                <MockAiLogo size={64} withText={false} />
              </div>
              <h2 className="text-2xl font-black text-[var(--paper-ink)]">Nutqingiz baholanmoqda...</h2>
              <p className="text-sm font-bold text-[var(--paper-mut)] leading-relaxed">
                AI ekspert CEFR mezonlari asosida javoblaringizni tekshiryapti.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div
                className="paper-box p-6 bg-[var(--paper-y)] text-[var(--paper-on)] flex flex-col sm:flex-row items-center gap-6"
                style={{ borderRadius: "var(--w1)" }}
              >
                <div
                  className="paper-icon-blob shrink-0 flex flex-col items-center justify-center"
                  style={{ width: "96px", height: "96px", background: "#fffef8", borderWidth: "3px" }}
                >
                  <span className="text-3xl font-black text-[var(--paper-ink)]">{assessmentResult.level}</span>
                  <span className="text-xs font-black text-[var(--paper-mut)]">
                    {assessmentResult.score}/75
                  </span>
                </div>
                <div className="flex-1">
                  <span className="block text-sm font-black uppercase tracking-wider text-[var(--paper-o)] mb-1">
                    CEFR Baholash Natijasi
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black mb-1 m-0">CEFR Speaking Imtihon Tahlili</h2>
                  <p className="text-sm sm:text-base font-bold opacity-90 leading-relaxed m-0">
                    Transkript bo‘yicha taxminiy mashq bahosi. Talaffuz alohida baholanmagan.
                  </p>
                </div>
              </div>

              <div
                className="paper-box p-6 bg-[var(--paper-card)] space-y-4"
                style={{ borderRadius: "var(--w2)" }}
              >
                <h3 className="text-xl font-black text-[var(--paper-o)] m-0">Mezonlar Bo'yicha Ballar</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {assessmentResult.parts.map(part => (
                    <article className="paper-box p-3" key={part.label}>
                      <strong>{part.label} · {part.score}/{part.max}</strong>
                      <p>{part.feedback}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode("selection");
                    setAssessmentResult(null);
                  }}
                  className="btn purple font-black flex items-center justify-center cursor-pointer"
                  style={{ borderRadius: "var(--w1)", fontSize: "16px", padding: "10px 18px", gap: "8px" }}
                >
                  <BilimIcon name="home" size={21} />
                  <span>Speaking Menyusiga Qaytish</span>
                </button>
              </div>
            </div>
          )}

          <PersonalRecordModal
            open={showRecordModal}
            score={assessmentResult?.score || 0}
            maxScore={75}
            level={assessmentResult?.level}
            userName={user?.fullName || "O'quvchi"}
            skillLabel="Speaking"
            onClose={() => setShowRecordModal(false)}
          />
        </main>
      </div>
    );
  }

  const getMaxTime = () => {
    if (mockPhase.endsWith("speak") && (mockPhase.includes("part2") || mockPhase.includes("part3"))) return 120;
    if (mockPhase.endsWith("speak") && mockPhase.includes("images")) return 45;
    if (mockPhase.endsWith("speak")) return 30;
    if (mockPhase.includes("prep")) return 60;
    if (mockPhase.includes("images_think")) return 15;
    return 5;
  };

  const getTaskText = () => {
    if (!mockData) return "";
    if (mockPhase.includes("part1.1_q")) return mockData.part1_1[mockQuestionIndex] || "";
    if (mockPhase.includes("images")) return mockData.part1_2_task;
    if (mockPhase.includes("followup")) return mockData.part1_2_followups[mockQuestionIndex] || "";
    if (mockPhase.includes("part3")) return mockData.part3.task;
    return "";
  };

  const getPartLabel = () => {
    if (mockPhase.includes("part1.1")) return "Part 1 — Task 1.1";
    if (mockPhase.includes("part1.2")) return "Part 1 — Task 1.2";
    if (mockPhase.includes("part2")) return "Part 2";
    if (mockPhase.includes("part3")) return "Part 3";
    return "";
  };

  const isMockActive = mode === "mock" && mockPhase !== "completed" && mockPhase !== "assessment";

  const handleSkipPhase = async () => {
    const phase = mockPhaseRef.current;
    if (!live.current || isSpeaking || !mockIsTimerRunning) return;
    setMockIsTimerRunning(false);
    const session = live.current;
    await session.finishAnswer();
    if (live.current !== session) return;
    commitMockAnswer();

    if (phase.startsWith("part1.1")) {
      mockPhaseRef.current = "part1.2_intro";
      setMockPhase("part1.2_intro");
    } else if (phase.startsWith("part1.2")) {
      mockPhaseRef.current = "part2_intro";
      setMockPhase("part2_intro");
    } else if (phase.startsWith("part2")) {
      mockPhaseRef.current = "part3_intro";
      setMockPhase("part3_intro");
    } else if (phase.startsWith("part3")) {
      stopSession();
      mockPhaseRef.current = "assessment";
      setMockPhase("assessment");
      generateAssessment(messagesRef.current);
      return;
    }
    readExamPrompt();
  };

  const visibleMessages = messages.filter(
    (m) => m.role !== "tool" && !m.content?.startsWith("[System notification:") && (m.role !== "assistant" || m.content)
  );

  // ==================== 4. ACTIVE PRACTICE & MOCK WORKSPACE (No Scroll, No Strands, No Model/Voice Selectors, Always-Visible Transcript) ====================
  return (
    <div className="reading-paper-container h-screen overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--paper-ink)] select-none relative">

      <header className="shrink-0 z-40 bg-[var(--paper)] border-b-[3px] border-[var(--paper-ink)] px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
        <div
          onClick={() => {
            stopSession();
            setMode("selection");
          }}
          className="cursor-pointer transition-opacity duration-150"
          title="Speaking menyusiga qaytish"
        >
          <MockAiLogo size={42} withText={true} textSize="md" />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSession();
              setMode("selection");
            }}
            className="btn out sm font-black gap-2 cursor-pointer"
            style={{ fontSize: "14px", padding: "7px 14px" }}
          >
            <BilimIcon name="back" size={18} />
            <span>Orqaga</span>
          </button>
        </div>
      </header>

      {connectionError && <p role="alert" className="paper-box p-3">{connectionError}</p>}
      {connecting && <p role="status" className="p-3 font-bold">Gemini Live ulanmoqda…</p>}

      {/* ==================== MOCK MODE WORKSPACE ==================== */}
      {isMockActive && (
        <main className="flex-1 min-h-0 overflow-hidden flex flex-col w-full max-w-5xl mx-auto items-center justify-between p-4 sm:p-6">
          <div className="w-full flex flex-col items-center shrink-0 min-h-[120px] justify-center">
            {mockIsTimerRunning && !isSpeaking && (
              <div className="flex flex-col items-center">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      className="text-[var(--paper-card)]"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      strokeDasharray="276"
                      strokeDashoffset={276 - (276 * mockTimeLeft) / getMaxTime()}
                      className={`transition-all duration-1000 linear ${
                        mockPhase.endsWith("speak") ? "text-[var(--paper-r)]" : "text-[var(--paper-o)]"
                      }`}
                    />
                  </svg>
                  <span className="absolute text-2xl font-black text-[var(--paper-ink)]">
                    {Math.floor(mockTimeLeft / 60)}:{(mockTimeLeft % 60).toString().padStart(2, "0")}
                  </span>
                </div>
                <span className="mt-2 font-black uppercase text-sm text-[var(--paper-o)]">
                  {mockPhase.endsWith("speak") ? "Gapirish vaqti" : "O'ylash vaqti"}
                </span>
              </div>
            )}

            {isSpeaking && mockCurrentSubtitle && (
              <div
                className="paper-box p-4 bg-[var(--paper-card)] text-center max-w-2xl mx-auto shadow-[4px_4px_0_var(--paper-ink)]"
                style={{ borderRadius: "var(--w1)" }}
              >
                <LiveSubtitle
                  text={mockCurrentSubtitle}
                  wordDelay={200}
                  className="text-[var(--paper-ink)] text-lg sm:text-xl font-black text-center leading-relaxed"
                />
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center w-full gap-4 overflow-hidden">
            {loadingMock && (
              <div className="paper-box p-6 bg-[var(--paper-card)] text-center max-w-md w-full space-y-2">
                <p className="font-black text-lg m-0">Yangi Speaking Mock materiallari yuklanmoqda...</p>
                <p className="text-sm font-bold text-[var(--paper-mut)] m-0">Har safar yangi savollar va mavzular tayyorlanadi.</p>
              </div>
            )}

            {mockLoadError && !loadingMock && (
              <div className="paper-box p-6 bg-[var(--paper-card)] text-center max-w-md w-full space-y-3">
                <p role="alert" className="font-black text-[#c62828] m-0">{mockLoadError}</p>
                <button type="button" onClick={() => void fetchFreshMock()} className="btn gold font-black">
                  Qayta yuklash
                </button>
              </div>
            )}

            {mockPhase.includes("part1.2_images") && mockData && (
              mockData.part1_2_images && mockData.part1_2_images.length >= 2 ? (
                <div className="flex gap-4 w-full max-w-3xl justify-center">
                  <img
                    src={mockData.part1_2_images[0]}
                    className="flex-1 max-w-[48%] h-[200px] object-cover border-[3px] border-[var(--paper-ink)] shadow-[4px_4px_0_var(--paper-ink)]"
                    style={{ borderRadius: "var(--w1)" }}
                  />
                  <img
                    src={mockData.part1_2_images[1]}
                    className="flex-1 max-w-[48%] h-[200px] object-cover border-[3px] border-[var(--paper-ink)] shadow-[4px_4px_0_var(--paper-ink)]"
                    style={{ borderRadius: "var(--w2)" }}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-3xl">
                  {(mockData.part1_2_scenes || []).slice(0, 2).map((scene, sIdx) => (
                    <div
                      key={sIdx}
                      className="paper-box p-4 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[4px_4px_0_var(--paper-ink)]"
                      style={{ borderRadius: sIdx === 0 ? "var(--w1)" : "var(--w2)" }}
                    >
                      <span className="badge by font-black text-xs px-2.5 py-0.5 mb-2 inline-block">
                        Scene {sIdx === 0 ? "A" : "B"}
                      </span>
                      <p className="text-sm sm:text-base font-bold text-[var(--paper-ink)] m-0 leading-snug">{scene}</p>
                    </div>
                  ))}
                </div>
              )
            )}

            {mockIsTimerRunning && !isSpeaking && mockData && (
              <div className="w-full max-w-2xl">
                <div
                  className="paper-box p-6 bg-[var(--paper-card)] shadow-[5px_5px_0_var(--paper-ink)]"
                  style={{ borderRadius: "var(--w1)" }}
                >
                  <span className="block text-sm font-black uppercase tracking-wider text-[var(--paper-o)] mb-2">
                    {getPartLabel()}
                  </span>
                  {mockPhase.includes("part2") ? (
                    <div>
                      {mockData.part2.topic && (
                        <p className="text-[var(--paper-o)] text-base font-black mb-1">{mockData.part2.topic}</p>
                      )}
                      <p className="text-[var(--paper-ink)] text-lg sm:text-xl font-black mb-3">
                        Taqdimotingizda quyidagi 3 ta savolga to'liq javob bering:
                      </p>
                      <ul className="space-y-2 text-[var(--paper-ink)] font-bold text-base">
                        {mockData.part2.questions.map((q, i) => (
                          <li key={i} className="flex gap-2.5 items-start">
                            <span
                              className="inline-block w-2.5 h-2.5 bg-[var(--paper-o)] shrink-0 mt-2"
                              style={{ borderRadius: "58% 42% 46% 54% / 44% 58% 42% 56%" }}
                            />
                            <span>{q}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : mockPhase.includes("part3") ? (
                    <div className="space-y-3">
                      <p className="text-[var(--paper-ink)] text-lg sm:text-xl font-black m-0">
                        {mockData.part3.title}
                      </p>
                      <p className="text-sm font-bold text-[var(--paper-mut)] m-0">{getTaskText()}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-bold">
                        <div className="p-3 bg-[#eefae6] border-2 border-[var(--paper-ink)] rounded-[12px]">
                          <b className="block text-[#1b5e20] mb-1">For</b>
                          <ul className="m-0 pl-4 space-y-1">
                            {mockData.part3.for.map((item, idx) => <li key={idx}>{item}</li>)}
                          </ul>
                        </div>
                        <div className="p-3 bg-[#fde8e8] border-2 border-[var(--paper-ink)] rounded-[12px]">
                          <b className="block text-[#c62828] mb-1">Against</b>
                          <ul className="m-0 pl-4 space-y-1">
                            {mockData.part3.against.map((item, idx) => <li key={idx}>{item}</li>)}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[var(--paper-ink)] text-lg sm:text-xl font-black leading-relaxed m-0">
                      {getTaskText()}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="w-full flex justify-center shrink-0 py-3 gap-3">
            {!isRecording ? (
              <button
                type="button"
                disabled={connecting || loadingMock || !mockData} onClick={startSession}
                className="btn purple font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer disabled:opacity-60"
                style={{ borderRadius: "var(--w1)", fontSize: "16px", padding: "10px 18px", gap: "8px" }}
              >
                <BilimIcon name="mic" size={22} />
                <span>{loadingMock ? "Yuklanmoqda..." : "Imtihonni Boshlash"}</span>
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    void finishMock();
                  }}
                  className="btn red font-black flex items-center justify-center cursor-pointer"
                  style={{ borderRadius: "var(--w1)", fontSize: "16px", padding: "10px 16px", gap: "8px" }}
                >
                  <BilimIcon name="stop" size={21} />
                  <span>Tugatish</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipPhase}
                  className="btn out font-black flex items-center justify-center cursor-pointer"
                  style={{ borderRadius: "var(--w2)", fontSize: "16px", padding: "10px 16px", gap: "8px" }}
                >
                  <BilimIcon name="next" size={21} />
                  <span>Keyingi Qism</span>
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {/* Practice usage panel and live transcript */}
      {mode === "practice" && (
        <main className="w-full flex-1 min-h-0 overflow-hidden p-[6px] grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Token usage for the current Live session */}
          <div className="lg:col-span-5 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w1)" }}
            >
              <section aria-label="Token sarfi" className="space-y-4 overflow-y-auto">
                <h2 className="text-2xl sm:text-[28px] font-black text-[var(--paper-ink)] flex items-center gap-3 m-0">
                  <BilimIcon name="target" size={30} />
                  Token sarfi
                </h2>
                <div className="paper-box p-4 sm:p-5 bg-[var(--paper-y)]" style={{ borderRadius: "var(--w2)" }}>
                  <p className="text-base font-bold m-0">Ushbu suhbatda jami</p>
                  <p role="status" aria-live="polite" aria-atomic="true" className="text-4xl sm:text-5xl font-black tabular-nums my-3 break-words">
                    {tokenUsage ? tokenUsage.total.toLocaleString("uz-UZ") : "—"}
                  </p>
                  <p className="text-sm font-bold m-0">token</p>
                </div>
                <dl className="grid grid-cols-2 gap-3 m-0">
                  {([
                    { label: "Kirish", value: tokenUsage?.input, color: "var(--paper-b)" },
                    { label: "AI javobi", value: tokenUsage?.output, color: "var(--paper-g)" },
                  ]).map(item => (
                    <div key={item.label} className="paper-box p-3 sm:p-4 min-w-0" style={{ background: item.color, borderRadius: "var(--w1)" }}>
                      <dt className="text-sm sm:text-base font-bold">{item.label}</dt>
                      <dd className="text-2xl sm:text-3xl font-black tabular-nums m-0 mt-2 break-words">
                        {item.value === undefined ? "—" : item.value.toLocaleString("uz-UZ")}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-sm sm:text-base font-bold text-[var(--paper-mut)] m-0">
                  {tokenUsage ? "Gemini hisoblagan tokenlar. Qayta ishlangan suhbat tarixi ham kiradi." : "Gemini token hisobini yuborgach, sarf shu yerda ko‘rinadi."}
                </p>
              </section>
              <p className="text-sm font-bold text-[var(--paper-mut)] m-0 shrink-0">
                Har javob bo‘yicha yangilanadi. Yangi suhbatda hisob qaytadan boshlanadi.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: ALWAYS-VISIBLE LIVE TRANSCRIPT */}
          <div className="lg:col-span-7 flex flex-col min-h-0">
            <div
              className="paper-box p-5 sm:p-6 bg-[var(--paper-card)] border-[3px] border-[var(--paper-ink)] shadow-[5px_5px_0_var(--paper-ink)] flex flex-col justify-between gap-4 h-full min-h-0 overflow-hidden"
              style={{ borderRadius: "var(--w2)" }}
            >
              {/* Transcript Header */}
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b-[2.5px] border-dashed border-[var(--paper-ink)]/20 pb-3">
                <div>
                  <h2 className="text-2xl sm:text-[28px] font-black text-[var(--paper-ink)] m-0 tracking-tight flex items-center gap-2.5 leading-tight">
                    <BilimIcon name="quiz" size={28} />
                    <span>Suhbat Transkripsiyasi</span>
                  </h2>
                  <p className="text-sm font-bold text-[var(--paper-mut)] m-0 mt-0.5">
                    Jonli dialog va so'zma-so'z nutq tahlili
                  </p>
                </div>

                {!isRecording ? (
                  <button
                    type="button"
                    disabled={connecting}
                    onClick={startSession}
                    className="btn purple font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer disabled:opacity-60"
                    style={{
                      borderRadius: "var(--w2)",
                      fontSize: "15px",
                      padding: "9px 16px",
                      gap: "8px",
                    }}
                  >
                    <BilimIcon name="mic" size={20} />
                    <span>Suhbatni Boshlash</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={finishPractice}
                    className="btn red font-black flex items-center justify-center shadow-[4px_4px_0_var(--paper-ink)] cursor-pointer"
                    style={{
                      borderRadius: "var(--w2)",
                      fontSize: "15px",
                      padding: "9px 16px",
                      gap: "8px",
                    }}
                  >
                    <BilimIcon name="stop" size={20} />
                    <span>Suhbatni To'xtatish</span>
                  </button>
                )}
              </div>

              {/* Scrollable Messages Area */}
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
                {visibleMessages.length === 0 && !finalizedTranscript && !liveInterimText && (
                  <div
                    className="p-5 bg-[var(--paper-soft)] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center gap-4"
                    style={{ borderRadius: "var(--w1)" }}
                  >
                    <MockAiLogo size={44} withText={false} />
                    <div>
                      <b className="block text-base sm:text-lg font-black text-[var(--paper-o)]">
                        {connecting
                          ? "Gemini Live ulanmoqda..."
                          : isRecording
                          ? "Suhbat boshlanmoqda..."
                          : "Suhbat tayyor"}
                      </b>
                      <p className="text-sm sm:text-base font-bold text-[var(--paper-ink)] m-0">
                        {isRecording
                          ? "Alice hozir siz bilan qisqa salomlashadi. Mikrofonga bemalol gapiravering!"
                          : "Jonli suhbatni boshlash uchun \"Suhbatni Boshlash\" tugmasini bosing."}
                      </p>
                    </div>
                  </div>
                )}

                {visibleMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {/* Platform Logo for AI Messages */}
                    {msg.role === "assistant" && (
                      <div className="shrink-0 mt-0.5">
                        <MockAiLogo size={42} withText={false} />
                      </div>
                    )}

                    <div
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      } max-w-[84%]`}
                    >
                      <div
                        className={`p-4 border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] text-base sm:text-[17px] font-bold leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[#fffbe8] text-[var(--paper-ink)]"
                            : "bg-[var(--paper-soft)] text-[var(--paper-ink)]"
                        }`}
                        style={{ borderRadius: idx % 2 === 0 ? "var(--w1)" : "var(--w2)" }}
                      >
                        <p className="m-0">{msg.content.replace(/<function[^>]*>.*?<\/function>/gs, "")}</p>
                      </div>

                      {/* Tutor micro-feedback */}
                      {msg.feedback && (
                        <div
                          className="mt-1.5 px-3 py-1.5 bg-[var(--paper-card)] border-2 border-[var(--paper-ink)] shadow-[2px_2px_0_var(--paper-ink)] text-xs sm:text-sm font-black text-[var(--paper-o)]"
                          style={{ borderRadius: "var(--w2)" }}
                        >
                          Tavsiya: <span className="text-[var(--paper-ink)] font-bold">{msg.feedback}</span>
                        </div>
                      )}
                    </div>

                    {msg.role === "user" && (
                      <div
                        className="paper-icon-blob shrink-0 mt-0.5"
                        style={{
                          width: "42px",
                          height: "42px",
                          background: "var(--paper-b)",
                          borderWidth: "2px",
                        }}
                      >
                        <BilimIcon name="user" size={22} />
                      </div>
                    )}
                  </div>
                ))}

                {/* Live Interim User Speech (Right-aligned User Bubble) */}
                {liveInterimText && (
                  <div className="flex items-start gap-3 justify-end">
                    <div
                      className="p-4 max-w-[84%] bg-[#fffbe8] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] text-base sm:text-[17px] font-bold text-[var(--paper-ink)]"
                      style={{ borderRadius: "var(--w2)" }}
                    >
                      <p className="m-0 leading-relaxed opacity-85">{liveInterimText}</p>
                    </div>
                    <div
                      className="paper-icon-blob shrink-0 mt-0.5"
                      style={{
                        width: "42px",
                        height: "42px",
                        background: "var(--paper-b)",
                        borderWidth: "2px",
                      }}
                    >
                      <BilimIcon name="user" size={22} />
                    </div>
                  </div>
                )}

                {/* Live Streaming Assistant Response (Left-aligned Assistant Bubble) */}
                {finalizedTranscript && (
                  <div className="flex items-start gap-3 justify-start">
                    <div className="shrink-0 mt-0.5">
                      <MockAiLogo size={42} withText={false} />
                    </div>
                    <div
                      className="p-4 max-w-[84%] bg-[var(--paper-soft)] border-[2.5px] border-[var(--paper-ink)] shadow-[3px_3px_0_var(--paper-ink)] text-base sm:text-[17px] font-bold text-[var(--paper-ink)]"
                      style={{ borderRadius: "var(--w1)" }}
                    >
                      <p className="m-0 leading-relaxed">{finalizedTranscript}</p>
                    </div>
                  </div>
                )}

                {isThinking && (
                  <div className="flex items-center gap-3 pl-1">
                    <MockAiLogo size={34} withText={false} />
                    <span className="text-sm sm:text-base font-black text-[var(--paper-mut)]">
                      Alice javob o'ylamoqda...
                    </span>
                  </div>
                )}

                <div ref={chatEndRef} className="h-1 shrink-0" />
              </div>

              {/* Bottom Status Strip inside Transcript Card */}
              <div
                className="shrink-0 p-3.5 bg-[var(--paper-y)] border-2 border-[var(--paper-ink)] shadow-[2.5px_2.5px_0_var(--paper-ink)] flex items-center justify-between gap-3 text-sm sm:text-[15px] font-black text-[var(--paper-ink)]"
                style={{ borderRadius: "var(--w1)" }}
              >
                <span>
                  {connecting
                    ? "Gemini Live ulanmoqda..."
                    : !isRecording
                    ? "Mikrofon o'chirilgan — suhbatni boshlash uchun tugmani bosing"
                    : liveInterimText
                    ? "Siz gapiryapsiz — tugatishingiz bilan AI darhol javob beradi"
                    : isSpeaking
                    ? "Alice gapirmoqda — istalgan payt gapni davom ettirishingiz mumkin"
                    : "Mikrofon yoqilgan — ingliz tilida bemalol gapiring!"}
                </span>

                {isRecording && (
                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    title="Mikrofon signal darajasi"
                    aria-label="Mikrofon signal darajasi"
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full border border-[var(--paper-ink)]"
                      style={{
                        background: micLevel > 0.01 ? "var(--paper-g)" : "var(--paper-card)",
                      }}
                    />
                    <div className="w-16 h-2.5 bg-[var(--paper-card)] border-2 border-[var(--paper-ink)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--paper-o)] transition-all duration-75"
                        style={{ width: `${Math.min(100, Math.round(micLevel * 500))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
