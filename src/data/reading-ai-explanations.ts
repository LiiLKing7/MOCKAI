import type { ReadingPart } from "@/data/reading-test-1";

export interface QuestionAiExplanation {
  questionId: string;
  partNumber: number;
  gapOrNum: number | string;
  correctAnswer: string;
  uzbekTitle: string;
  uzbekExplanation: string;
  evidenceText: string;
  ruleTip: string;
}

export function toQuestionAiExplanation(
  part: ReadingPart,
  q: Record<string, any>,
  index: number
): QuestionAiExplanation {
  const gapOrNum = q.gapNumber ?? index + 1;
  return {
    questionId: q.id,
    partNumber: part.partNumber,
    gapOrNum,
    correctAnswer: String(q.correctAnswer || ""),
    uzbekTitle: `${part.title} · #${gapOrNum}`,
    uzbekExplanation:
      String(q.explanation || "").trim() ||
      `Matndagi asosiy fikrga ko‘ra to‘g‘ri javob: ${String(q.correctAnswer || "")}.`,
    evidenceText: String(q.evidenceText || ""),
    ruleTip: `Part ${part.partNumber} (${part.taskType}) mezoniga ko‘ra matndagi dalil bilan solishtiring.`,
  };
}
