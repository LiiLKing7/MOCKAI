export const config = { runtime: "edge" };

type Skill = "reading" | "listening" | "writing" | "speaking";

interface GenerateRequest {
  skill?: Skill;
  seed?: number;
  avoidTopics?: string[];
}

interface RaceRow {
  row?: {
    article?: string;
  };
}

async function fetchRacePassages(seed: number): Promise<string[]> {
  try {
    const offset = Math.abs(Math.floor(seed)) % 3400;
    const url = `https://datasets-server.huggingface.co/rows?dataset=ehovy/race&config=high&split=test&offset=${offset}&length=4`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return [];
    const data = (await res.json()) as { rows?: RaceRow[] };
    const articles: string[] = [];
    for (const item of data.rows || []) {
      const text = item.row?.article?.trim();
      if (text && text.length > 350 && !articles.includes(text)) {
        articles.push(text);
        if (articles.length >= 2) break;
      }
    }
    return articles;
  } catch {
    return [];
  }
}

async function callJsonModel(system: string, user: string): Promise<Record<string, unknown>> {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (geminiKey) {
    for (const model of ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"]) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: "user", parts: [{ text: user }] }],
              generationConfig: {
                temperature: 0.9,
                responseMimeType: "application/json",
                thinkingConfig: { thinkingLevel: "minimal" },
              },
            }),
            signal: AbortSignal.timeout(45000),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return JSON.parse(text);
        }
      } catch {
        // Try next model
      }
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY;
  if (openRouterKey) {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openRouterKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3.5-flash-lite",
        temperature: 0.9,
        max_tokens: 6000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) {
      throw new Error(`OpenRouter failed with status ${res.status}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty OpenRouter response");
    return JSON.parse(content);
  }

  throw new Error("No working LLM API key available.");
}

async function generateReadingParts(seed: number, avoidNote: string): Promise<Record<string, unknown>> {
  const system =
    "You are a CEFR Multilevel (A2–C1) English exam author. Return strictly valid JSON. Exam texts, options, and answers must be natural English; 'explanation' fields must be concise Uzbek (Latin script).";

  const racePromise = fetchRacePassages(seed);

  const callA = callJsonModel(
    system,
    `Generate Reading Part 1 and Part 2 (seed=${seed}). ${avoidNote}
Return JSON: { "parts": [part1, part2] }
1) part1:
{
  "id": "part-1",
  "partNumber": 1,
  "taskType": "inline-gap-fill",
  "title": "Short English topic title",
  "icon": "pencil",
  "instructions": "Read the text. Fill in each gap with ONE word.",
  "textWithGaps": "100-125 word A2-B1 factual passage containing [GAP-1]..[GAP-6] in order.",
  "questions": [
    { "id": "q1-1", "gapNumber": 1, "correctAnswer": "oneword", "explanation": "Short Uzbek explanation" },
    ... up to q1-6
  ]
}
2) part2:
{
  "id": "part-2",
  "partNumber": 2,
  "taskType": "matching",
  "title": "Short English topic title",
  "icon": "target",
  "instructions": "Read the descriptions of five people and match them to the correct option (A-H).",
  "people": [
    { "id": "p1", "name": "Name", "tag": "Short Uzbek summary", "criteria": ["req 1", "req 2"], "description": "2-sentence English profile" },
    ... 5 people (p1..p5)
  ],
  "texts": [
    { "id": "tA", "letter": "A", "title": "Option title", "tag": "Short meta", "category": "Category", "text": "3 short bullet lines" },
    ... 8 texts (tA..tH, letters A..H; 5 match p1..p5 uniquely, 3 distractors)
  ],
  "questions": [
    { "id": "q2-1", "personId": "p1", "correctAnswer": "C", "explanation": "Short Uzbek explanation" },
    ... q2-1..q2-5
  ]
}`
  );

  const callB = callJsonModel(
    system,
    `Generate Reading Part 3 (seed=${seed + 1}). ${avoidNote}
Return JSON: { "part": part3 }
{
  "id": "part-3",
  "partNumber": 3,
  "taskType": "matching-headings",
  "title": "Short English article title",
  "icon": "filetext",
  "instructions": "Read the paragraphs and choose the correct heading (A-H) for each paragraph.",
  "paragraphs": [
    { "id": "p3-1", "paragraphNumber": 1, "text": "55-75 word B2 paragraph" },
    ... 6 paragraphs (p3-1..p3-6)
  ],
  "headings": [
    { "letter": "A", "text": "Heading text" },
    ... 8 headings (A..H; 6 match, 2 distractors)
  ],
  "questions": [
    { "id": "q3-1", "paragraphId": "p3-1", "correctAnswer": "D", "explanation": "Short Uzbek explanation" },
    ... q3-1..q3-6
  ]
}`
  );

  const racePassages = await racePromise;

  const callP4 = callJsonModel(
    system,
    `Generate Reading Part 4 (seed=${seed + 2}). ${avoidNote}
${racePassages[0] ? `Base the passage on this open-source text (format paragraphs with \\n\\n):\n${racePassages[0]}` : "Write a 4-paragraph B2 non-fiction passage separated by \\n\\n."}
Return JSON: { "part": {
  "id": "part-4",
  "partNumber": 4,
  "taskType": "long-text-mc",
  "title": "Article title",
  "icon": "book",
  "instructions": "Read the text. For Q1-4 choose A, B, C, or D. For Q5-9 choose True, False, or Not Given.",
  "passage": "paragraphs separated by \\n\\n",
  "questions": [
    { "id": "q4-1", "prompt": "Question?", "options": ["optA","optB","optC","optD"], "correctAnswer": "exact option string", "explanation": "Short Uzbek explanation", "evidenceText": "exact quote" },
    ... q4-1..q4-4 (4 options each), then
    { "id": "q4-5", "prompt": "Statement.", "options": ["True", "False", "Not Given"], "correctAnswer": "True|False|Not Given", "explanation": "Short Uzbek explanation", "evidenceText": "exact quote or empty if Not Given" },
    ... up to q4-9
  ]
} }`
  );

  const callP5 = callJsonModel(
    system,
    `Generate Reading Part 5 (seed=${seed + 3}). ${avoidNote}
${racePassages[1] ? `Base the passage on this open-source text (format paragraphs with \\n\\n):\n${racePassages[1]}` : "Write a 4-paragraph C1 non-fiction passage separated by \\n\\n."}
Return JSON: { "part": {
  "id": "part-5",
  "partNumber": 5,
  "taskType": "long-text-mc",
  "title": "C1 Article title",
  "icon": "search",
  "instructions": "Read the passage. For Q1-4 write ONE WORD or A NUMBER. For Q5-6 choose A, B, C or D.",
  "passage": "paragraphs separated by \\n\\n",
  "questions": [
    { "id": "q5-30", "prompt": "Sentence with (1) _______ blank.", "correctAnswer": "onewordornumber", "explanation": "Short Uzbek explanation", "evidenceText": "exact quote" },
    ... q5-30..q5-33 (NO options field), then
    { "id": "q5-34", "prompt": "Question?", "options": ["optA","optB","optC","optD"], "correctAnswer": "exact option string", "explanation": "Short Uzbek explanation", "evidenceText": "exact quote" },
    ... q5-34..q5-35
  ]
} }`
  );

  const [resA, resB, res4, res5] = await Promise.all([callA, callB, callP4, callP5]);
  const partsA = Array.isArray((resA as any).parts) ? (resA as any).parts : [];
  const part3 = (resB as any).part;
  const part4 = (res4 as any).part;
  const part5 = (res5 as any).part;
  return { parts: [...partsA, part3, part4, part5] };
}

function buildPrompts(skill: Exclude<Skill, "reading">, seed: number, avoidNote: string) {
  if (skill === "listening") {
    return {
      system:
        "You are an expert CEFR Multilevel Listening exam author. Return strictly valid JSON. Keep spoken scripts concise and natural for a single TTS voice (no stage directions, markdown, or brackets).",
      user: `Generate a brand-new 2-part CEFR Listening exam (seed=${seed}). ${avoidNote}

Return JSON: { "parts": [ ... ] }
Part 1:
{
  "id": "part-1",
  "partNumber": 1,
  "title": "Short Statements & Everyday Situations",
  "instructions": "Listen to the short statements. For each question, choose the best answer (A, B, or C).",
  "audioSrc": "",
  "script": "Concise 120-160 word spoken script reading 'Question 1. <2 sentences>. ... Question 2. ...' up to Question 6.",
  "questions": [
    { "id": "l1-q1", "number": 1, "type": "multiple_choice", "question": "Clear question about Speaker 1", "options": ["opt A", "opt B", "opt C"], "correctAnswer": "exact string from options" },
    ... 6 questions (l1-q1..l1-q6)
  ]
}
Part 2:
{
  "id": "part-2",
  "partNumber": 2,
  "title": "Descriptive Talk (B1–B2 Topic Title)",
  "instructions": "Listen to the talk and choose the best answer (A, B, or C) for each question.",
  "audioSrc": "",
  "script": "Concise 120-160 word spoken talk covering all 6 answers naturally in sequence.",
  "questions": [
    { "id": "l2-q1", "number": 7, "type": "multiple_choice", "question": "Specific question?", "options": ["opt A", "opt B", "opt C"], "correctAnswer": "exact string from options" },
    ... 6 questions (l2-q1..l2-q6, numbered 7..12)
  ]
}`,
    };
  }

  if (skill === "writing") {
    return {
      system: "You are an expert CEFR Multilevel Writing exam author. Return strictly valid JSON.",
      user: `Generate 2 fresh CEFR Writing tasks (seed=${seed}). ${avoidNote}
Return JSON:
{
  "tasks": [
    {
      "title": "Rasmiy xat",
      "length": "100–150",
      "prompt": "Realistic English formal/semi-formal letter or email prompt (2-3 sentences explaining the situation and 3 bullet points/requirements)."
    },
    {
      "title": "Dalilli insho",
      "length": "200–250",
      "prompt": "Realistic B2/C1 discursive essay prompt asking the candidate to discuss views and give reasons/examples."
    }
  ]
}`,
    };
  }

  return {
    system: "You are an expert CEFR Multilevel Speaking examiner. Return strictly valid JSON.",
    user: `Generate a fresh 3-part CEFR Speaking Mock exam (seed=${seed}). ${avoidNote}
Return JSON:
{
  "mock": {
    "part1_1": ["Personal question 1?", "Personal question 2?", "Personal question 3?"],
    "part1_2_task": "Compare these two situations/places and describe what you see.",
    "part1_2_scenes": [
      "Detailed 2-sentence visual description of Scene A.",
      "Detailed 2-sentence visual description of Scene B."
    ],
    "part1_2_followups": ["Follow-up question 1?", "Follow-up question 2?"],
    "part2": {
      "topic": "Short B2 topic title",
      "questions": ["Question 1?", "Question 2?", "Question 3?"]
    },
    "part3": {
      "title": "Debatable C1 statement",
      "task": "Discuss the advantages and disadvantages based on the table provided.",
      "for": ["Argument for 1", "Argument for 2", "Argument for 3"],
      "against": ["Argument against 1", "Argument against 2", "Argument against 3"]
    }
  }
}`,
  };
}

function validateGenerated(skill: Skill, payload: Record<string, unknown>): boolean {
  if (skill === "reading") {
    const parts = payload.parts;
    return (
      Array.isArray(parts) &&
      parts.length === 5 &&
      parts.every((p: any) => p && typeof p.id === "string" && Array.isArray(p.questions) && p.questions.length > 0)
    );
  }
  if (skill === "listening") {
    const parts = payload.parts;
    return (
      Array.isArray(parts) &&
      parts.length >= 2 &&
      parts.every(
        (p: any) =>
          p &&
          typeof p.id === "string" &&
          typeof p.script === "string" &&
          p.script.trim().length > 40 &&
          Array.isArray(p.questions) &&
          p.questions.length > 0
      )
    );
  }
  if (skill === "writing") {
    const tasks = payload.tasks;
    return (
      Array.isArray(tasks) &&
      tasks.length === 2 &&
      tasks.every(
        (t: any) => t && typeof t.title === "string" && typeof t.prompt === "string" && t.prompt.trim().length > 20
      )
    );
  }
  const mock = payload.mock as any;
  return Boolean(
    mock &&
      Array.isArray(mock.part1_1) &&
      mock.part1_1.length === 3 &&
      typeof mock.part1_2_task === "string" &&
      Array.isArray(mock.part1_2_followups) &&
      mock.part1_2_followups.length >= 2 &&
      mock.part2 &&
      Array.isArray(mock.part2.questions) &&
      mock.part3 &&
      Array.isArray(mock.part3.for) &&
      Array.isArray(mock.part3.against)
  );
}

export default async function handler(req: Request) {
  if (req.method !== "POST") return new Response(null, { status: 405 });
  try {
    const body = (await req.json()) as GenerateRequest;
    const skill = body.skill;
    if (skill !== "reading" && skill !== "listening" && skill !== "writing" && skill !== "speaking") {
      return Response.json({ error: "Invalid skill" }, { status: 400 });
    }
    const seed = typeof body.seed === "number" && Number.isFinite(body.seed) ? body.seed : Date.now();
    const avoidTopics = Array.isArray(body.avoidTopics)
      ? body.avoidTopics.filter((x): x is string => typeof x === "string").slice(0, 12)
      : [];
    const avoidNote = avoidTopics.length
      ? `Avoid repeating these previously used topics/titles: ${avoidTopics.join("; ")}.`
      : "Pick fresh, engaging, varied real-world topics.";

    const result =
      skill === "reading"
        ? await generateReadingParts(seed, avoidNote)
        : await (() => {
            const { system, user } = buildPrompts(skill, seed, avoidNote);
            return callJsonModel(system, user);
          })();

    if (!validateGenerated(skill, result)) {
      return Response.json({ error: "Generated material failed validation" }, { status: 502 });
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to generate exam material" },
      { status: 502 }
    );
  }
}
