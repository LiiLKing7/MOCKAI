export interface Question {
  id: string;
  number: number;
  type: "multiple_choice" | "matching" | "fill_in_the_blank";
  question: string;
  options?: string[];
  correctAnswer: string;
}

export interface ListeningPart {
  id: string;
  partNumber: number;
  title: string;
  instructions: string;
  audioSrc: string;
  script?: string;
  questions: Question[];
}
