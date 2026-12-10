export interface WritingTask {
  title: string;
  length: string;
  prompt: string;
}

export function multilevelBand(score: number) {
  if (score >= 65) return "C1";
  if (score >= 51) return "B2";
  if (score >= 38) return "B1";
  return "B1 dan quyi";
}

const speakingScale = [0,10,11,13,15,17,19,21,23,24,26,27,29,30,32,33,35,37,38,39,40,42,43,45,46,47,49,50,51,52,54,56,57,59,61,63,64,65,67,69,71,73,75];

// Upper limits from UZBMB Multilevel-bm.pdf, starting at rating 10.
const writingLimits = [...Array.from({length: 54}, (_, i) => (i + 1) / 2), 28,29,30,30.5,31,31.5,32,32.5,33,34,35,36];
export function writingRating(raw: number) {
  if (raw === 0) return 0;
  return 10 + writingLimits.findIndex(limit => raw <= limit);
}

export interface AssessedPart { label: string; score: number; max: number; feedback: string }
export interface Assessment { parts: AssessedPart[]; score: number; level: string }

export async function assess(skill: "writing" | "speaking", evidence: string): Promise<Assessment> {
  const response = await fetch("/api/assessment", {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({skill, evidence}), signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error("AI tekshiruvi hozir ishlamadi. Qayta urinib ko‘ring.");
  const { marks, feedback } = await response.json();
  const labels = skill === "writing" ? ["Rasmiy xat", "Dalilli insho"] : ["Part 1.1", "Part 1.2", "Part 2", "Part 3"];
  const maxima = skill === "writing" ? [12,24] : [5,5,5,6];
  if (!Array.isArray(marks) || !Array.isArray(feedback) || marks.length !== labels.length || feedback.length !== labels.length) throw new Error("AI javobi to‘liq kelmadi.");
  const parts = labels.map((label,i) => {
    const score = marks[i];
    if (!Number.isInteger(score) || score < 0 || score > maxima[i] || typeof feedback[i] !== "string" || !feedback[i].trim()) throw new Error("AI bahosi mezonga mos kelmadi.");
    return {label, score, max: maxima[i], feedback: feedback[i]};
  });
  const raw = parts.reduce((sum,p) => sum + p.score, 0);
  const score = skill === "writing" ? writingRating(raw) : speakingScale[raw * 2];
  return {parts, score, level: multilevelBand(score)};
}
