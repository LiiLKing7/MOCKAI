import type { ReadingPart } from "@/data/reading-test-1";
import type { ListeningPart } from "@/data/listening-test-1";
import type { WritingTask } from "@/lib/assessment";

export interface SpeakingMockData {
  part1_1: string[];
  part1_2_task: string;
  part1_2_images?: string[];
  part1_2_scenes?: string[];
  part1_2_followups: string[];
  part2: {
    topic?: string;
    image?: string;
    questions: string[];
  };
  part3: {
    title: string;
    task: string;
    for: string[];
    against: string[];
  };
}

type ExamSkill = "reading" | "listening" | "writing" | "speaking";

const readyCache: Partial<Record<ExamSkill, unknown>> = {};
const inFlight: Partial<Record<ExamSkill, Promise<unknown>>> = {};

function getSeenTopics(skill: ExamSkill): string[] {
  try {
    const raw = sessionStorage.getItem(`cefr_seen_topics_${skill}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function recordSeenTopics(skill: ExamSkill, topics: string[]) {
  try {
    const prev = getSeenTopics(skill);
    const merged = Array.from(new Set([...topics.filter(Boolean), ...prev])).slice(0, 10);
    sessionStorage.setItem(`cefr_seen_topics_${skill}`, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

function extractTopics(skill: ExamSkill, data: unknown): string[] {
  const payload = data as any;
  if (skill === "reading" && Array.isArray(payload?.parts)) {
    return payload.parts.map((p: any) => p?.title).filter(Boolean);
  }
  if (skill === "listening" && Array.isArray(payload?.parts)) {
    return payload.parts.map((p: any) => p?.title).filter(Boolean);
  }
  if (skill === "writing" && Array.isArray(payload?.tasks)) {
    return payload.tasks.map((t: any) => String(t?.prompt || "").slice(0, 70)).filter(Boolean);
  }
  if (skill === "speaking" && payload?.mock) {
    return [payload.mock.part2?.topic || "", payload.mock.part3?.title || ""].filter(Boolean);
  }
  return [];
}

async function fetchGenerated<T>(skill: ExamSkill): Promise<T> {
  const avoidTopics = getSeenTopics(skill);
  const seed = Date.now() ^ Math.floor(Math.random() * 1_000_000);
  const res = await fetch("/api/generate-exam", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ skill, seed, avoidTopics }),
    signal: AbortSignal.timeout(50000),
  });
  if (!res.ok) {
    throw new Error("Yangi CEFR materiallarini yuklab bo‘lmadi.");
  }
  const json = (await res.json()) as T;
  const topics = extractTopics(skill, json);
  if (topics.length) recordSeenTopics(skill, topics);
  return json;
}

export function prefetchExam(skill: ExamSkill): void {
  if (readyCache[skill] !== undefined || inFlight[skill]) return;
  const promise = fetchGenerated(skill)
    .then((data) => {
      readyCache[skill] = data;
      return data;
    })
    .catch(() => undefined)
    .finally(() => {
      delete inFlight[skill];
    });
  inFlight[skill] = promise;
}

export function prefetchAllExams(): void {
  (["writing", "speaking", "listening", "reading"] as ExamSkill[]).forEach((skill) => {
    prefetchExam(skill);
  });
}

async function consumeOrFetch<T>(skill: ExamSkill): Promise<T> {
  if (readyCache[skill] !== undefined) {
    const cached = readyCache[skill] as T;
    delete readyCache[skill];
    setTimeout(() => prefetchExam(skill), 300);
    return cached;
  }

  if (inFlight[skill]) {
    const resolved = await inFlight[skill];
    if (readyCache[skill] !== undefined) {
      const cached = readyCache[skill] as T;
      delete readyCache[skill];
      setTimeout(() => prefetchExam(skill), 300);
      return cached;
    }
    if (resolved !== undefined) {
      setTimeout(() => prefetchExam(skill), 300);
      return resolved as T;
    }
  }

  const fresh = await fetchGenerated<T>(skill);
  setTimeout(() => prefetchExam(skill), 300);
  return fresh;
}

export async function loadReadingExam(): Promise<ReadingPart[]> {
  const data = await consumeOrFetch<{ parts: ReadingPart[] }>("reading");
  return data.parts;
}

export async function loadListeningExam(): Promise<ListeningPart[]> {
  const data = await consumeOrFetch<{ parts: ListeningPart[] }>("listening");
  return data.parts;
}

export async function loadWritingExam(): Promise<WritingTask[]> {
  const data = await consumeOrFetch<{ tasks: WritingTask[] }>("writing");
  return data.tasks;
}

export async function loadSpeakingExam(): Promise<SpeakingMockData> {
  const data = await consumeOrFetch<{ mock: SpeakingMockData }>("speaking");
  return data.mock;
}

export async function synthesizeListeningAudio(script: string, model = "aura-asteria-en"): Promise<string> {
  if (!script.trim()) return "";
  try {
    const res = await fetch("/api/tts-proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: script, model }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return "";
    const blob = await res.blob();
    if (!blob.size) return "";
    return URL.createObjectURL(blob);
  } catch {
    return "";
  }
}
