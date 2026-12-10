export type PartTaskType = "short-text-mc" | "matching" | "long-text-mc" | "gapped-text" | "cloze-mc" | "inline-gap-fill" | "matching-headings";

export type BaseReadingPart = {
  id: string;
  partNumber: number;
  taskType: PartTaskType;
  title: string;
  instructions: string;
  icon?: string;
};

export const PART_ICON_MAP: Record<number, string> = {
  1: "pencil",
  2: "target",
  3: "filetext",
  4: "book",
  5: "search",
};

export type ShortTextMC = BaseReadingPart & {
  taskType: "short-text-mc";
  items: {
    id: string;
    text: string;
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    evidenceText: string;
  }[];
};

export type Matching = BaseReadingPart & {
  taskType: "matching";
  people: {
    id: string;
    name?: string;
    tag?: string;
    criteria?: string[];
    description: string;
  }[];
  texts: {
    id: string;
    letter: string;
    title: string;
    text: string;
    tag?: string;
    category?: string;
    icon?: string;
  }[];
  questions: {
    id: string;
    personId: string;
    correctAnswer: string;
    explanation: string;
  }[];
};

export type LongTextMC = BaseReadingPart & {
  taskType: "long-text-mc";
  passage: string;
  questions: {
    id: string;
    prompt: string;
    options?: string[];
    correctAnswer: string;
    explanation: string;
    evidenceText: string;
  }[];
};

export type GappedText = BaseReadingPart & {
  taskType: "gapped-text";
  passageWithGaps: string;
  sentences: {
    letter: string;
    text: string;
  }[];
  questions: {
    id: string;
    gapNumber: number;
    correctAnswer: string;
    explanation: string;
    evidenceText: string;
  }[];
};

export type ClozeMC = BaseReadingPart & {
  taskType: "cloze-mc";
  passageWithGaps: string;
  questions: {
    id: string;
    gapNumber: number;
    options: string[];
    correctAnswer: string;
    explanation: string;
    evidenceText: string;
  }[];
};

export type InlineGapFill = BaseReadingPart & {
  taskType: "inline-gap-fill";
  textWithGaps: string;
  questions: {
    id: string;
    gapNumber: number;
    correctAnswer: string;
    explanation: string;
  }[];
};

export type MatchingHeadings = BaseReadingPart & {
  taskType: "matching-headings";
  paragraphs: {
    id: string;
    paragraphNumber: number;
    text: string;
  }[];
  headings: {
    letter: string;
    text: string;
  }[];
  questions: {
    id: string;
    paragraphId: string;
    correctAnswer: string;
    explanation: string;
  }[];
};

export type ReadingPart = ShortTextMC | Matching | LongTextMC | GappedText | ClozeMC | InlineGapFill | MatchingHeadings;
