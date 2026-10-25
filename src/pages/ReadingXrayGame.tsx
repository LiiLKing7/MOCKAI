import React, { useState, useEffect, useRef } from "react";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { MockAiLogo } from "@/components/MockAiLogo";
import { EdgeFrostCanvas } from "@/components/EdgeFrostCanvas";
import { NeoBrutalistInteractiveTutorial, STEP_LINES } from "@/components/NeoBrutalistInteractiveTutorial";
import { PageProps } from "../App";
import { azureSpeechInstance, PronunciationResult, WordScore } from "@/lib/azureSpeech";

/* ==========================================================================
   1. TYPES & DATA
   ========================================================================== */
export const PASSAGE_SENTENCES = [
  /* 0 */ "Mars is the fourth planet from the Sun and is often called the Red Planet.",
  /* 1 */ "The surface is covered in iron oxide, which gives it a reddish appearance.",
  /* 2 */ "Scientists have been studying Mars for many years, hoping to find signs of life.",
  /* 3 */ "Although no living creatures have been discovered yet, there is evidence that water once flowed on the planet.",
  /* 4 */ "Several rovers have been sent to explore the terrain and take photographs.",
  /* 5 */ "In the future, humans might even build a colony on Mars.",
  /* 6 */ "However, surviving there will be difficult because the atmosphere is very thin and composed mostly of carbon dioxide.",
];

export const EVIDENCE_HINTS: Record<number, { keywords: string[]; closeKeywords: string[]; hintEn: string; hintUz: string }> = {
  1: {
    keywords: ["surface", "iron", "oxide", "reddish", "appearance", "covered"],
    closeKeywords: ["iron oxide", "reddish appearance", "covered in iron", "surface"],
    hintEn: "Mention 'covered in iron oxide' or 'reddish appearance'",
    hintUz: "Temir oksidi (iron oxide) yoki qizg'ish ko'rinish (reddish appearance) haqida gapiring",
  },
  2: {
    keywords: ["scientists", "studying", "mars", "hoping", "signs", "life"],
    closeKeywords: ["signs of life", "scientists have been", "studying mars"],
    hintEn: "Mention 'scientists' and 'signs of life'",
    hintUz: "Olimlar (scientists) va hayot nishonalari (signs of life) haqida gapiring",
  },
  3: {
    keywords: ["water", "flowed", "living", "creatures", "discovered", "evidence", "planet"],
    closeKeywords: ["water once flowed", "living creatures", "evidence that water"],
    hintEn: "Mention 'water once flowed on the planet'",
    hintUz: "Suv oqqanligi (water once flowed) haqida gapiring",
  },
  4: {
    keywords: ["rovers", "sent", "explore", "terrain", "photographs"],
    closeKeywords: ["explore the terrain", "rovers have been sent", "take photographs"],
    hintEn: "Mention 'rovers explore the terrain'",
    hintUz: "Roverlar va relefni tadqiq qilish (explore the terrain) haqida gapiring",
  },
  5: {
    keywords: ["future", "humans", "build", "colony", "mars"],
    closeKeywords: ["build a colony", "humans might", "colony on mars"],
    hintEn: "Mention 'humans might build a colony'",
    hintUz: "Insonlar koloniya qurishi (build a colony) haqida gapiring",
  },
  6: {
    keywords: ["surviving", "difficult", "atmosphere", "thin", "carbon", "dioxide"],
    closeKeywords: ["atmosphere is very thin", "carbon dioxide", "surviving there"],
    hintEn: "Mention 'atmosphere is very thin' or 'carbon dioxide'",
    hintUz: "Yupqa atmosfera (atmosphere is very thin) yoki karbonat angidrid haqida gapiring",
  },
};

interface GapConfig {
  gapNum: number;
  id: string;
  correctAnswers: string[];
  targetDisplay: string;
  hint: string;
  evidenceSentenceIdx: number;
  coachSpeech: {
    initial: { en: string; uz: string };
    challenge: { en: string; uz: string };
  };
}

const GAPS_DATA: GapConfig[] = [
  {
    gapNum: 1,
    id: "q1-1",
    correctAnswers: ["surface", "the surface", "crust", "ground"],
    targetDisplay: "surface",
    hint: "Marsning tashqi qatlami yoki yuzasi (s...)",
    evidenceSentenceIdx: 1,
    coachSpeech: {
      initial: {
        en: "Welcome to Reading Part 1! Read the Mars text and type the missing word for Gap 1.",
        uz: "Reading Part 1 ga xush kelibsiz! Mars matnini o'qing va 1-bo'shliq uchun so'zni yozing.",
      },
      challenge: {
        en: "Let's see if you can answer this question... or not!",
        uz: "Qani, bu savolga javob topa olasanmi... yoki yo'q!",
      },
    },
  },
  {
    gapNum: 2,
    id: "q1-2",
    correctAnswers: ["life", "signs of life", "living creatures"],
    targetDisplay: "life",
    hint: "Tirik mavjudotlar yoki hayot nishonasi (l...)",
    evidenceSentenceIdx: 2,
    coachSpeech: {
      initial: {
        en: "Gap 2: What are scientists hoping to find signs of on Mars?",
        uz: "2-savol: Olimlar Marsda nima nishonalarini topishga umid qilishmoqda?",
      },
      challenge: {
        en: "Can you figure this one out, or are you stuck?",
        uz: "Buni yecha olasanmi yoki qotib qoldingmi?",
      },
    },
  },
  {
    gapNum: 3,
    id: "q1-3",
    correctAnswers: ["water", "liquid", "rivers"],
    targetDisplay: "water",
    hint: "Bir paytlar oqqan suyuqlik (w...)",
    evidenceSentenceIdx: 3,
    coachSpeech: {
      initial: {
        en: "Gap 3: What once flowed on the surface of the planet?",
        uz: "3-savol: Planetada bir paytlar nima oqqan bo'lishi mumkin?",
      },
      challenge: {
        en: "Let's see if you can crack this one... or not!",
        uz: "Qani, buni topa olarmikansan... yoki yo'q!",
      },
    },
  },
  {
    gapNum: 4,
    id: "q1-4",
    correctAnswers: ["terrain", "surface", "planet", "landscape"],
    targetDisplay: "terrain",
    hint: "Marsning relefi, landshafti yoki hududi (t...)",
    evidenceSentenceIdx: 4,
    coachSpeech: {
      initial: {
        en: "Gap 4: What do rovers explore on Mars?",
        uz: "4-savol: Roverlar Marsning qayerini tadqiq qiladi?",
      },
      challenge: {
        en: "Think you can get this right? Let's see!",
        uz: "Buni to'g'ri topa olaman deysanmi? Qani ko'raylikchi!",
      },
    },
  },
  {
    gapNum: 5,
    id: "q1-5",
    correctAnswers: ["colony", "base", "settlement", "station", "city"],
    targetDisplay: "colony",
    hint: "Kelajakda insonlar qurishi mumkin bo'lgan maskan yoki koloniya (c...)",
    evidenceSentenceIdx: 5,
    coachSpeech: {
      initial: {
        en: "Gap 5: What might humans build on Mars in the future?",
        uz: "5-savol: Kelajakda insonlar Marsda nimani qurishlari mumkin?",
      },
      challenge: {
        en: "Can you solve this question, or will you give up?",
        uz: "Bu savolni yecha olasanmi yoki taslim bo'lasanmi?",
      },
    },
  },
  {
    gapNum: 6,
    id: "q1-6",
    correctAnswers: ["atmosphere", "air"],
    targetDisplay: "atmosphere",
    hint: "Sayyora atrofi havo qatlami (a...)",
    evidenceSentenceIdx: 6,
    coachSpeech: {
      initial: {
        en: "Gap 6: What is very thin and composed mostly of carbon dioxide?",
        uz: "6-savol: Marsda nima juda yupqa va asosan karbonat angidriddan iborat?",
      },
      challenge: {
        en: "Final round! Can you answer this one... or not?",
        uz: "So'nggi bosqich! Bunga javob topa olasanmi... yoki yo'q!",
      },
    },
  },
];

/* ==========================================================================
   2. CHARACTERS & DEEPGRAM VOICES
   ========================================================================== */
interface CharConfig {
  n: string;
  g: "f" | "m";
  bg: string;
  skin: string;
  hair: string;
  st: "f1" | "f2" | "m1" | "m2";
  top: string;
  tt: "tee" | "hoodie" | "collar";
  voice: string;
  ear?: number;
  fr?: number;
  gl?: number;
  ac?: string;
  elevenVoice?: string;
}

const CHARACTERS: CharConfig[] = [
  { n: "Madina", g: "f", bg: "#ffd84d", skin: "#ffd9b8", hair: "#2b2118", st: "f1", top: "#ff5722", tt: "tee", voice: "flux-kelsey-en", elevenVoice: "21m00Tcm4TlvDq8ikWAM", ear: 1 }, // Deepgram Flux Kelsey (Expressivity 2)
  { n: "Dilnoza", g: "f", bg: "#b6ef88", skin: "#e9b48a", hair: "#c0572b", st: "f2", top: "#a8d9ff", tt: "hoodie", voice: "flux-kelsey-en", elevenVoice: "EXAVITQu4vr4xnSDxMaL", fr: 1, ac: "#ff5722" }, // Deepgram Flux Kelsey
  { n: "Jasur", g: "m", bg: "#ff9a90", skin: "#f2b98c", hair: "#4a2c1a", st: "m1", top: "#ffd84d", tt: "tee", voice: "aura-orion-en", elevenVoice: "pNInz6obpgDQGcFmaJgB" }, // Adam
  { n: "Sardor", g: "m", bg: "#a8d9ff", skin: "#ffd9b8", hair: "#1f1712", st: "m2", top: "#d9c3ff", tt: "collar", voice: "aura-arcas-en", elevenVoice: "JBFqnCBsd6RMkjVDRZzb", gl: 1 }, // George
];

const PAL = ["#ff5722", "#ffd84d", "#b6ef88", "#a8d9ff", "#d9c3ff", "#ff9a90"];
const G_FORCE = 900;
const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const n = (v: number) => v.toFixed(2);
const ez = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

interface Spring {
  x: number;
  v: number;
}
const sp = (s: Spring, target: number, k: number, c: number, dt: number) => {
  s.v += ((target - s.x) * k - s.v * c) * dt;
  s.x += s.v * dt;
};

const hp = (h: string, d: string) => `<path class="k" fill="${h}" d="${d}"/>`;
const HS: Record<string, { b?: (h: string, ac?: string) => string; f: (h: string, ac?: string) => string }> = {
  f1: {
    b: (h) => hp(h, "M36 50C33 28 46 21 60 21C74 21 87 28 84 50L89 97C89 102 82 103 78 98L72 84H48L42 98C38 103 31 102 31 97Z"),
    f: (h) => hp(h, "M38 54C36 33 47 23 60 23C73 23 84 33 82 54C80 46 76 40 70 36C62 44 50 46 41 48C40 50 39 52 38 54Z"),
  },
  f2: {
    b: (h) => `<circle class="k" cx="60" cy="19" r="10" fill="${h}"/>`,
    f: (h, c) =>
      hp(h, "M38 54C36 33 47 24 60 24C73 24 84 33 82 54C78 44 70 38 62 37C56 40 46 46 38 54Z") +
      `<path d="M62 37Q65 31 63 25" fill="none" stroke="#1a1a1a" stroke-width="1.8" stroke-linecap="round"/><path d="M51 26Q60 30 69 26" fill="none" stroke="#1a1a1a" stroke-width="8.5" stroke-linecap="round"/><path d="M51 26Q60 30 69 26" fill="none" stroke="${c || "#ff5722"}" stroke-width="4.5" stroke-linecap="round"/>`,
  },
  m1: {
    f: (h) =>
      hp(h, "M38 52C33 33 43 19 60 19C79 19 89 33 82 52C80 43 75 38 69 36C61 38 50 36 45 40C41 43 39 48 38 52Z") +
      hp(h, "M60 20C62 10 72 10 77 17C70 17 66 19 64 23Z"),
  },
  m2: {
    f: (h) => hp(h, "M38 52C35 33 46 22 61 22C76 22 85 33 82 52C80 42 72 35 62 35C52 36 43 42 38 52Z"),
  },
};

let globalAvatarUid = 0;
function buildFullAvatarSVG(p: CharConfig, u: number): string {
  const s = p.skin, h = p.hair, H = HS[p.st], t = p.top;
  const neckline =
    p.tt === "collar"
      ? `<path class="k" fill="${s}" d="M51 91.5L60 106L69 91.5Z"/><path class="k" fill="#fffef8" d="M49 90L60 106L51 99Z"/><path class="k" fill="#fffef8" d="M71 90L60 106L69 99Z"/>`
      : `<path class="k" fill="${s}" d="M49 91.5Q60 103 71 91.5Z"/>` +
        (p.tt === "hoodie" ? `<path d="M54 99V113M66 99V113" stroke="#1a1a1a" stroke-width="2.2" stroke-linecap="round"/>` : "");

  return `<svg viewBox="0 0 120 124" aria-hidden="true">
<defs>
  <clipPath id="c_${u}"><circle cx="60" cy="60" r="56"/></clipPath>
  <clipPath id="mc_${u}"><path class="mcp"/></clipPath>
</defs>
<ellipse class="gs" cx="60" cy="119" rx="30" ry="4.5" fill="#1a1a1a" opacity=".2"/>
<g class="rt">
  <circle cx="64" cy="64" r="56" fill="#1a1a1a"/>
  <circle class="k" cx="60" cy="60" r="56" fill="${p.bg}"/>
  <g clip-path="url(#c_${u})">
    <g class="hb">${H.b ? H.b(h, p.ac) : ""}</g>
    ${p.tt === "hoodie" ? `<path class="k" fill="${t}" d="M30 102C27 84 40 77 60 77C80 77 93 84 90 102Z"/>` : ""}
    <path class="k" fill="${s}" d="M52 70V96H68V70Z"/>
    <path fill="rgba(26,26,26,.16)" d="M52 78Q60 90 68 78V70H52Z"/>
    <path class="k" fill="${t}" d="M8 124C8 100 28 91 60 91C92 91 112 100 112 124Z"/>
    ${neckline}
  </g>
  <circle class="k" cx="60" cy="60" r="56" fill="none"/>
  <g class="hd">
    <circle class="k" cx="39" cy="57" r="5.5" fill="${s}"/>
    <circle class="k" cx="81" cy="57" r="5.5" fill="${s}"/>
    <path class="k" fill="${s}" d="M39 52C39 36 48 27 60 27C72 27 81 36 81 52C81 68 73 80 60 80C47 80 39 68 39 52Z"/>
    <g class="fc">
      <circle class="ck" cx="44.5" cy="63.5" r="4.6" fill="#ff8f85"/>
      <circle class="ck" cx="75.5" cy="63.5" r="4.6" fill="#ff8f85"/>
      <g class="br1"><path class="k" d="M45 48Q51 44.5 57 48" fill="none" style="stroke-width:2.4"/></g>
      <g class="br2"><path class="k" d="M63 48Q69 44.5 75 48" fill="none" style="stroke-width:2.4"/></g>
      <g class="ey">
        <g class="eo">
          <g transform="translate(51 55)"><g class="bl"><ellipse rx="3.3" ry="4.5" fill="#1a1a1a"/><circle cx="-1" cy="-1.7" r="1.2" fill="#fffef8"/></g></g>
          <g transform="translate(69 55)"><g class="bl"><ellipse rx="3.3" ry="4.5" fill="#1a1a1a"/><circle cx="-1" cy="-1.7" r="1.2" fill="#fffef8"/></g></g>
        </g>
        <g class="ec k" fill="none"><path d="M46.5 57Q51 51.5 55.5 57"/><path d="M64.5 57Q69 51.5 73.5 57"/></g>
        <g class="es k" fill="none"><path d="M46.5 55Q51 59 55.5 55"/><path d="M64.5 55Q69 59 73.5 55"/></g>
        <g class="ex k" fill="none"><path d="M46 51L55 55L46 59"/><path d="M74 51L65 55L74 59"/></g>
      </g>
      <path class="k" d="M59 60Q60.5 62.5 62.5 61" fill="none" style="stroke-width:2"/>
      
      <!-- IDLE MODE STATIC MOUTHS (avatars.html) -->
      <path class="m m-smile k" d="M53 67Q60 74 67 67" fill="none"/>
      <g class="m m-grin">
        <path class="k" fill="#1a1a1a" d="M52 66Q60 65 68 66Q67 78 60 78Q53 78 52 66Z"/>
        <path d="M54 67H66V69.5H54Z" fill="#fffef8"/>
        <path d="M56 75Q60 71.5 64 75Q62 77.5 60 77.5Q58 77.5 56 75Z" fill="#ff8f85"/>
      </g>
      <ellipse class="m m-o" cx="60" cy="71" rx="3.6" ry="4.6" fill="#1a1a1a"/>
      <path class="m m-flat k" d="M55.5 70H64.5" fill="none"/>
      
      <!-- TALK MODE DYNAMIC MOUTH (avatars-mouth.html) -->
      <g class="mouth-dyn">
        <path class="mp" fill="#1a1a1a"/>
        <g clip-path="url(#mc_${u})">
          <rect class="tt" x="50" width="20" height="4" fill="#fffef8"/>
          <ellipse class="tg" cx="60" ry="2.2" fill="#ff8f85"/>
        </g>
        <path class="ms" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linejoin="round"/>
      </g>
    </g>
    ${p.fr ? [[45, 62], [48, 65], [72, 65], [75, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="rgba(110,55,25,.6)"/>`).join("") : ""}
    ${p.gl ? `<g class="k" fill="rgba(255,255,255,.35)" style="stroke-width:2.6"><circle cx="51" cy="55" r="8.5"/><circle cx="69" cy="55" r="8.5"/><path d="M59.5 55H60.5" fill="none"/></g>` : ""}
    <g class="hf">${H.f(h, p.ac)}</g>
    ${p.ear ? `<circle class="k" cx="39" cy="65" r="2.4" fill="#ffd84d" style="stroke-width:1.8"/><circle class="k" cx="81" cy="65" r="2.4" fill="#ffd84d" style="stroke-width:1.8"/>` : ""}
    <!-- THINKING EMOTION FX (avatars.html) -->
    <g class="fx x-think" style="display:none">
      <circle cx="86" cy="31" r="2" fill="#fffef8" stroke="#1a1a1a" stroke-width="1.6"/>
      <circle cx="92" cy="23" r="3" fill="#fffef8" stroke="#1a1a1a" stroke-width="1.8"/>
      <g transform="translate(101 10)">
        <ellipse rx="13" ry="8.5" fill="#fffef8" stroke="#1a1a1a" stroke-width="2.2"/>
        <circle class="a-dots" style="animation-delay:0s" cx="-6" r="1.7" fill="#1a1a1a"/>
        <circle class="a-dots" style="animation-delay:0.25s" cx="0" r="1.7" fill="#1a1a1a"/>
        <circle class="a-dots" style="animation-delay:0.5s" cx="6" r="1.7" fill="#1a1a1a"/>
      </g>
    </g>
  </g>
  <g class="zz" opacity="0" font-weight="900" fill="#1a1a1a"><text x="84" y="30" font-size="15">z</text><text x="95" y="17" font-size="10">z</text></g>
</g>
</svg>`;
}

/* Mouth visemes */
const MP: Record<string, [number, number, number]> = {
  smile: [6.2, 0, 3],
  grin: [7, 7, 1.2],
  o: [3, 6, 0],
  flat: [4.2, 0, 0],
};
const V: Record<string, [number, number, number]> = {
  x: [4.6, 0, 0.4],
  a: [5.6, 6.2, 0],
  e: [6.8, 3.6, 1.4],
  i: [6.8, 2.2, 2.4],
  o: [3.6, 5.2, 0],
  u: [2.8, 3.2, 0],
  f: [5.2, 1.4, 0],
  c: [5, 2.4, 0.3],
  s: [4, 2.8, 0],
};
const VOW: Record<string, string> = { a: "a", o: "o", u: "u", e: "e", i: "i", y: "i" };

interface VisemeSegment {
  t0: number;
  d: number;
  v: string;
  i: number;
  bound: number;
  am: number;
  lead?: number;
}

function planVisemes(text: string) {
  const T = text.toLowerCase();
  const segs: VisemeSegment[] = [];
  const wi: number[] = [];
  let t = 0;
  let w = -1;
  let inw = false;

  const add = (v: string, d: number, i: number, bound: number) => {
    segs.push({ t0: t, d, v, i, bound, am: 0.94 + Math.random() * 0.12 });
    t += d;
  };

  for (let i = 0; i < T.length; i++) {
    const c = T[i];
    const last = segs[segs.length - 1];
    if (/\s/.test(c)) {
      inw = false;
      add("x", 65, i, 1);
      continue;
    }
    if (!inw) {
      w++;
      inw = true;
    }
    wi[i] = w;
    if ("'\"`".includes(c)) continue;
    if (/[.,!?;:\-]/.test(c)) {
      add("x", 220, i, 1);
      continue;
    }

    let v: string;
    let d: number;
    if (VOW[c]) {
      v = VOW[c];
      d = 120;
    } else if (c === "h" && "sc".includes(T[i - 1] || "_")) {
      if (last) last.d += 40;
      t += 40;
      continue;
    } else if ("mbp".includes(c)) {
      v = "x";
      d = 90;
    } else if ("fv".includes(c)) {
      v = "f";
      d = 80;
    } else if ("szj".includes(c) || (c === "s" && T[i + 1] === "h") || (c === "c" && T[i + 1] === "h")) {
      v = "s";
      d = 80;
    } else {
      d = 70;
      if (last && !last.bound && last.v !== "x" && last.v !== "f" && last.v !== "s") {
        last.d += d;
        t += d;
      } else if (last && !last.bound && last.lead) {
        last.d += d;
        t += d;
      } else {
        add("c", d, i, 0);
        segs[segs.length - 1].lead = 1;
      }
      continue;
    }
    add(v, d * (0.92 + Math.random() * 0.16), i, 0);
  }
  return { segs, total: t, wi };
}

interface SpeakState {
  a: AvaState;
  segs: VisemeSegment[];
  total: number;
  wi: number[];
  words: HTMLElement[];
  k: number;
  f: number;
  t0: number;
  started: boolean;
  lw: number;
  silent: boolean;
  onComplete?: () => void;
}

interface AvaState {
  el: HTMLElement;
  name: string;
  g: "f" | "m";
  rt: SVGGElement | null;
  hd: SVGGElement | null;
  hb: SVGGElement | null;
  hf: SVGGElement | null;
  fc: SVGGElement | null;
  ey: SVGGElement | null;
  b1: SVGGElement | null;
  b2: SVGGElement | null;
  gs: SVGEllipseElement | null;
  zz: SVGGElement | null;
  mp: SVGPathElement | null;
  mcp: SVGPathElement | null;
  ms: SVGPathElement | null;
  tt: SVGRectElement | null;
  tg: SVGEllipseElement | null;
  bl: SVGGElement[];
  ck: SVGCircleElement[];
  mw: number;
  mo: number;
  ms_: number;
  sq: Spring;
  hr: Spring;
  hs: Spring;
  hx: Spring;
  hy: Spring;
  ln: Spring;
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  y: number;
  vy: number;
  air: number;
  crouch: number;
  fp: { t0: number; dur: number; turns: number } | null;
  hold: number;
  holdT: number;
  charge: number;
  hover: number;
  bsh: number;
  mood: { e: string; m: string; b?: number; shy?: number; until: number } | null;
  wob: { t0: number; dur: number; amp: number; f: number } | null;
  q: [number, () => void][];
  e: string;
  m: string;
  mode: "idle" | "talk";
  ci: number;
  near: boolean;
  speak: SpeakState | null;
  sd: number;
  nb: number;
  b0: number;
  nh: number;
  nw: number;
  emo: "think" | null;
  fxThink: SVGGElement | null;
}

function triggerConfetti(el: HTMLElement, cnt: number) {
  if (typeof window === "undefined") return;
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height * 0.4;
  for (let i = 0; i < cnt; i++) {
    const e = document.createElement("i");
    const s = 6 + Math.random() * 6;
    e.className = "cf";
    e.style.cssText = `left:${cx}px;top:${cy}px;width:${s}px;height:${s}px;background:${
      PAL[i % PAL.length]
    };border-radius:${Math.random() < 0.4 ? "50%" : "2px"};position:fixed;z-index:9999;border:2px solid #1a1a1a;pointer-events:none;margin:-4px;`;
    document.body.append(e);
    const g = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
    const v = 120 + Math.random() * 180;
    const vx = Math.cos(g) * v;
    const vy = Math.sin(g) * v;
    e.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: `translate(${vx * 0.5}px,${vy * 0.5}px) rotate(${180 + Math.random() * 180}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${vx}px,${vy + 260}px) rotate(${400 + Math.random() * 300}deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.3,.6,.5,1)" }
    ).onfinish = () => e.remove();
  }
}

function hop(a: AvaState, h: number, o: { mood?: any; dur?: number; crouch?: number; turns?: number; n?: number } = {}) {
  if (o.mood) a.mood = { ...o.mood, until: performance.now() + (o.dur || 900) };
  if (a.air) return;
  a.crouch = 1;
  const crouchMs = o.crouch ?? 110;
  a.q.push([
    performance.now() + crouchMs,
    () => {
      a.crouch = 0;
      a.air = 1;
      a.vy = Math.sqrt(2 * G_FORCE * h);
      a.sq.x = 0.2;
      a.sq.v = 0;
      if (o.turns) {
        a.fp = { t0: performance.now(), dur: ((2 * a.vy) / G_FORCE) * 1000 * 0.94, turns: o.turns };
      }
      if (o.n) triggerConfetti(a.el, o.n);
    },
  ]);
}

const laugh = { e: "happy", m: "grin", b: 1 };
const REACTIONS = [
  (a: AvaState) => hop(a, 24, { n: 8, mood: laugh, dur: 1000 }),
  (a: AvaState) => hop(a, 30, { turns: 1, n: 10, mood: { e: "open", m: "grin", b: 1 }, dur: 1100 }),
  (a: AvaState) => {
    const t = performance.now();
    a.mood = { e: "happy", m: "smile", b: 0, shy: 1, until: t + 1500 };
    a.wob = { t0: t, dur: 1100, amp: 0.2, f: 34 };
    hop(a, 9, { crouch: 60 });
  },
  (a: AvaState) => {
    a.mood = { e: "open", m: "o", b: 2, until: performance.now() + 500 };
    a.sq.x = 0.16;
    a.sq.v = 0;
    a.q.push([performance.now() + 480, () => hop(a, 22, { n: 6, mood: laugh, dur: 900 })]);
  },
];

function clickReact(a: AvaState) {
  if (a.speak) return;
  let i: number;
  do {
    i = (Math.random() * REACTIONS.length) | 0;
  } while (i === a.ci && REACTIONS.length > 1);
  a.ci = i;
  REACTIONS[i](a);
}

function setMouth(a: AvaState) {
  if (!a.mp || !a.mcp || !a.ms) return;
  const w = a.mw,
    o = a.mo,
    s = a.ms_,
    yc = 70 - s * 0.9,
    mt = 70 + s * 0.3 - o * 0.3,
    mb = 70 + s * 0.3 + o * 0.7;
  const d = `M${n(60 - w)} ${n(yc)}Q60 ${n(2 * mt - yc)} ${n(60 + w)} ${n(yc)}Q60 ${n(2 * mb - yc)} ${n(60 - w)} ${n(yc)}Z`;
  a.mp.setAttribute("d", d);
  a.mcp.setAttribute("d", d);
  a.ms.setAttribute("d", d);
  if (a.tt) {
    a.tt.setAttribute("y", n(mt - 1.5));
    a.tt.setAttribute("opacity", n(cl((o - 1.3) / 2.2, 0, 1)));
  }
  if (a.tg) {
    a.tg.setAttribute("cy", n(mb - 1.4));
    a.tg.setAttribute("rx", n(w * 0.55));
    a.tg.setAttribute("opacity", n(cl((o - 3.6) / 2, 0, 1)));
  }
}

function stepAva(a: AvaState, now: number, dt: number, lastMove: number, onStopSpeak: (s: SpeakState) => void) {
  for (let i = a.q.length; i--; ) {
    if (now >= a.q[i][0]) {
      const f = a.q[i][1];
      a.q.splice(i, 1);
      f();
    }
  }

  const S = a.speak;
  const asleep = now - lastMove > 25000 && !a.hold && !a.air && !S;
  const thinking = a.emo === "think" && !asleep && (!S || !S.started);
  if (a.fxThink) {
    a.fxThink.style.display = thinking ? "inline" : "none";
  }
  if (a.mood && now > a.mood.until) a.mood = null;
  if (!asleep && !S && !a.air && !a.crouch && !a.hold && !a.mood && !a.hover && !thinking && now > a.nh) {
    a.nh = now + 8000 + Math.random() * 8000;
    hop(a, 15, { mood: laugh, dur: 800 });
  }
  if (!a.near && now > a.nw) {
    a.tx = (Math.random() * 2 - 1) * 0.8;
    a.ty = (Math.random() * 2 - 1) * 0.5;
    a.nw = now + 1300 + Math.random() * 2400;
  }
  if (thinking && !a.near) {
    a.tx = 0.85;
    a.ty = -0.8;
  }
  if (asleep) {
    a.tx = 0;
    a.ty = 0.6;
  }
  if (S && !a.near) {
    a.tx = 0;
    a.ty = 0.05;
  }

  const k = Math.min(1, dt * 9);
  a.lx += (a.tx - a.lx) * k;
  a.ly += (a.ty - a.ly) * k;

  if (a.hold) a.holdT += dt;
  const hd = a.hold && a.holdT > 0.2;
  const chg = hd ? cl((a.holdT - 0.2) / 0.9, 0, 1) : 0;
  a.charge = chg;

  let sqT = Math.sin((now / 1000) * (asleep ? 1.1 : 2.1) + a.sd * 6) * (asleep ? 0.02 : 0.011);
  let hrT = a.lx * 0.12;
  let hxT = a.lx * 2.2;
  let hyT = a.ly * 1.4;
  let shake = 0;

  if (hd) {
    sqT = -0.26 * chg;
    shake = Math.sin(now / 22) * chg * 1.9;
    hrT += Math.sin(now / 38) * 0.05 * chg;
  }
  if (a.crouch) sqT = -0.26;
  if (asleep) {
    hrT = 0.15;
    hyT = 4;
    hxT = 2;
  }
  if (thinking) {
    hrT += 0.07;
  }
  if (a.air) sqT = cl(a.vy / 1100, -0.14, 0.22);
  if (a.wob) {
    const p = (now - a.wob.t0) / a.wob.dur;
    if (p >= 1) a.wob = null;
    else hrT += Math.sin(p * a.wob.f) * a.wob.amp * (1 - p);
  }

  let e = "open";
  let m = "smile";
  let brow = 0;
  let P: [number, number, number] = MP.smile;
  let kk = 14;

  if (asleep) {
    e = "sleep";
    m = "flat";
    P = MP.flat;
  } else if (hd) {
    e = "squeeze";
    m = "o";
    P = MP.o;
  } else if (thinking) {
    e = "open";
    m = "flat";
    P = MP.flat;
  } else if (a.mood) {
    e = a.mood.e;
    m = a.mood.m;
    brow = a.mood.b || 0;
    P = MP[m] || MP.smile;
  } else if (a.hover) {
    brow = 1;
  }

  // Exact Switch: IDLE mode uses static mouth from avatars.html, TALK mode uses dynamic mouth from avatars-mouth.html
  const currentMode = S && S.started ? "talk" : "idle";
  if (a.mode !== currentMode) {
    a.el.dataset.mode = a.mode = currentMode;
  }

  if (S && S.started) {
    const tt = (now - S.t0) * S.f;
    const sg = S.segs;
    while (S.k < sg.length - 1 && sg[S.k + 1].t0 <= tt) S.k++;
    while (S.k > 0 && sg[S.k].t0 > tt) S.k--;

    const c = sg[S.k];
    const over = tt > S.total + 80;
    const nx = sg[S.k + 1];

    const sh = (vCode: string) => {
      const z = V[vCode] || V.x;
      return [z[0] + (5.2 - z[0]) * 0.15, z[1] * 0.9, z[2]] as [number, number, number];
    };

    let vz: [number, number, number] = over ? V.x : sh(c.v);
    if (!over && nx) {
      const u = cl((tt - c.t0 - c.d * 0.55) / (c.d * 0.45), 0, 1);
      const ee = u * u * (3 - 2 * u);
      const z = sh(nx.v);
      vz = [
        vz[0] + (z[0] - vz[0]) * ee,
        vz[1] + (z[1] * (nx.v === "x" ? 1 : nx.am) - vz[1]) * ee,
        vz[2] + (z[2] - vz[2]) * ee,
      ];
    }

    P = [vz[0], vz[1] * (over ? 1 : c.am), vz[2]];
    kk = 15;

    if (!over && c.i != null) {
      const w = S.wi[c.i];
      if (w !== undefined && w !== S.lw) {
        S.lw = w;
        if (S.words && S.words.length) {
          S.words.forEach((x, j) => x.classList.toggle("on", j === w));
        }
      }
    }

    hyT += -P[1] * 0.2;
    hrT += Math.sin(now / 190) * 0.018;
    if (P[1] > 4.8) brow = Math.max(brow, 0.4);

    if (S.silent && tt > S.total + 300) {
      onStopSpeak(S);
    } else if (tt > S.total * 1.8 + 4000) {
      onStopSpeak(S);
    }
  }

  sp(a.sq, sqT, 230, 13, dt);
  sp(a.hr, hrT, 160, 12, dt);
  sp(a.hs, a.hr.x, 70, 6, dt);
  sp(a.hx, hxT, 160, 16, dt);
  sp(a.hy, hyT, 160, 16, dt);
  sp(a.ln, a.lx * 0.025, 120, 12, dt);

  if (a.air) {
    a.vy -= G_FORCE * dt;
    a.y += a.vy * dt;
    if (a.y <= 0 && a.vy < 0) {
      const im = -a.vy;
      a.y = 0;
      a.vy = 0;
      a.air = 0;
      a.sq.x = -cl(im / 650, 0.1, 0.34);
      a.sq.v = 0;
      a.hs.v += (Math.random() < 0.5 ? -1 : 1) * 3;
    }
  }

  let fa = 0;
  if (a.fp) {
    const p = (now - a.fp.t0) / a.fp.dur;
    if (p >= 1) a.fp = null;
    else fa = a.fp.turns * 6.2832 * ez(p);
  }

  const km = 1 - Math.exp(-dt * kk);
  a.mw += (P[0] - a.mw) * km;
  a.mo += (P[1] - a.mo) * km;
  a.ms_ += (P[2] - a.ms_) * km;
  setMouth(a);

  if (a.e !== e) a.el.dataset.e = a.e = e;
  if (a.m !== m) a.el.dataset.m = a.m = m;

  if (now > a.nb) {
    a.b0 = now;
    a.nb = now + 2200 + Math.random() * 3200;
  }
  const bp = (now - a.b0) / 150;
  const bs = e === "open" && bp >= 0 && bp < 1 ? 1 - Math.sin(bp * Math.PI) * 0.92 : 1;
  a.bl.forEach((g) => g.setAttribute("transform", `scale(1 ${n(bs)})`));

  a.bsh += (Math.max(a.mood && a.mood.shy ? 1 : 0, chg, a.hover ? 0.45 : 0) - a.bsh) * Math.min(1, dt * 8);
  a.ck.forEach((c) => {
    c.setAttribute("opacity", n(0.18 + 0.75 * a.bsh));
    c.setAttribute("r", n(4.6 * (1 + chg * 0.4)));
  });

  const up = brow * 3.5;
  const sl = hd ? 10 : 0;
  if (thinking) {
    if (a.b1) a.b1.setAttribute("transform", `translate(0 ${-0.3 * 3.5}) rotate(0 51 47)`);
    if (a.b2) a.b2.setAttribute("transform", `translate(0 ${-1.8 * 3.5}) rotate(-6 69 47)`);
  } else {
    if (a.b1) a.b1.setAttribute("transform", `translate(0 ${-up}) rotate(${sl} 51 47)`);
    if (a.b2) a.b2.setAttribute("transform", `translate(0 ${-up}) rotate(${-sl} 69 47)`);
  }
  if (a.fc) a.fc.setAttribute("transform", `translate(${n(a.lx * 2.2)} ${n(a.ly * 1.5)})`);
  if (a.ey) a.ey.setAttribute("transform", `translate(${n(a.lx * 1.8)} ${n(a.ly * 1.4)})`);
  if (a.hd) a.hd.setAttribute("transform", `translate(${n(a.hx.x)} ${n(a.hy.x)}) rotate(${n(a.hr.x * 57.3)} 60 82)`);
  if (a.hf) a.hf.setAttribute("transform", `rotate(${n((a.hs.x - a.hr.x) * 57.3)} 60 28)`);
  if (a.hb) a.hb.setAttribute("transform", `rotate(${n(a.hs.x * 57.3)} 60 40)`);

  const sy = 1 + a.sq.x;
  const sx = 1 - a.sq.x * 0.7;
  if (a.rt) {
    a.rt.setAttribute(
      "transform",
      `translate(${n(60 + shake)} ${n(112 - a.y)}) rotate(${n(a.ln.x * 57.3)}) scale(${(sx * Math.cos(fa)).toFixed(3)} ${sy.toFixed(3)}) translate(-60 -112)`
    );
  }
  if (a.gs) {
    a.gs.setAttribute("transform", `translate(60 119) scale(${n(Math.max(0.3, 1 - a.y / 110) * sx)} 1) translate(-60 -119)`);
    a.gs.setAttribute("opacity", n(0.2 * Math.max(0, 1 - a.y / 80)));
  }
  if (a.zz) {
    a.zz.setAttribute("opacity", asleep ? n(0.55 + 0.45 * Math.sin(now / 500)) : "0");
  }
}

/* ==========================================================================
   3. MAIN COMPONENT: READING X-RAY GAME (FIT TO SCREEN WITHOUT SCROLL)
   ========================================================================== */
interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
}

function calculateWordTimings(text: string, durationMs: number): WordTiming[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const weights = words.map((w) => {
    const letters = w.replace(/[^a-zA-Z0-9]/g, "").length;
    let weight = Math.max(2.2, letters);
    if (/[.,!?;:]$/.test(w)) {
      weight += 3.2; // Natural pause after punctuation
    }
    return weight;
  });

  const totalWeight = weights.reduce((acc, val) => acc + val, 0);
  let cur = 0;
  return words.map((word, i) => {
    const wDur = (weights[i] / totalWeight) * durationMs;
    const startMs = cur;
    cur += wDur;
    return {
      word,
      startMs,
      endMs: cur,
    };
  });
}

const INTRO_SPEECH = {
  en: "Welcome to X-Ray Reading! Scan the passage, identify keywords, and fill in the missing gaps accurately.",
  uz: "X-Ray Reading mashg'ulotiga xush kelibsiz! Matnni rentgen qiling, kalit so'zlarni toping va bo'shliqlarni to'g'ri to'ldiring.",
};

const PRE_RECORDED_AUDIO: Record<string, string> = {
  // Intro
  "welcome to x-ray reading! scan the passage, identify keywords, and fill in the missing gaps accurately.":
    "/audio/xray/intro.mp3",
  "welcome to x-ray reading! read the mars text carefully and type the missing words into each gap to win!":
    "/audio/xray/intro.mp3",

  // Tutorial Steps (Interactive Onboarding)
  "step one: type your answer into the active gap!":
    "/audio/xray/tutorial_step_1.mp3",
  "step two: if you're right, prove it by finding the clue in the text!":
    "/audio/xray/tutorial_step_2.mp3",
  "step three: if it's wrong, don't worry, try again!":
    "/audio/xray/tutorial_step_3.mp3",

  // Teasing Gap Challenges (triggered on input click/focus)
  "let's see if you can answer this question... or not!":
    "/audio/xray/focus_gap_1.mp3",
  "can you figure this one out, or are you stuck?":
    "/audio/xray/focus_gap_2.mp3",
  "let's see if you can crack this one... or not!":
    "/audio/xray/focus_gap_3.mp3",
  "think you can get this right? let's see!":
    "/audio/xray/focus_gap_4.mp3",
  "can you solve this question, or will you give up?":
    "/audio/xray/focus_gap_5.mp3",
  "final round! can you answer this one... or not?":
    "/audio/xray/focus_gap_6.mp3",

  // Idle warning (5s before sleep) & Wake up
  "uh, hello? are you still there?":
    "/audio/xray/idle_warning.mp3",
  "oh, you're back! that's so good! come on, you can do it!":
    "/audio/xray/wake_up.mp3",

  // Feedback, Evidence Challenge, and Wrong Answers
  "no, that's not quite right. take another look at the clues!":
    "/audio/xray/wrong_answer.mp3",
  "great! now prove it: highlight the sentence in the text that gives the clue!":
    "/audio/xray/prove_evidence.mp3",
  "spot on! you found the exact evidence in the text!":
    "/audio/xray/evidence_found.mp3",
  "time's up! you couldn't find the evidence in time. look here!":
    "/audio/xray/freeze_timeout.mp3",

  // Initial Gaps & Hints
  "look at gap 1. focus on the red dust blowing across mars. what covers the planet?":
    "/audio/xray/gap_1.mp3",
  "welcome to reading part 1! read the mars text and type the missing word for gap 1.":
    "/audio/xray/welcome_gap1.mp3",
  "gap 2: what are scientists hoping to find signs of on mars?":
    "/audio/xray/gap_2.mp3",
  "gap 3: what once flowed on the surface of the planet?":
    "/audio/xray/gap_3.mp3",
  "gap 4: what do rovers explore on mars?":
    "/audio/xray/gap_4.mp3",
  "gap 5: what might humans build on mars in the future?":
    "/audio/xray/gap_5.mp3",
  "gap 6: what is very thin and composed mostly of carbon dioxide?":
    "/audio/xray/gap_6.mp3",

  // Feedback & Completion
  "some answers need a little revision. take a closer look at the text!":
    "/audio/xray/revision.mp3",
  "congratulations! you have completed all six gaps in the mystery of mars passage!":
    "/audio/xray/completed.mp3",
};

const AUDIO_DURATIONS: Record<string, number> = {
  "/audio/xray/intro.mp3": 5.8,
  "/audio/xray/focus_gap_1.mp3": 2.8,
  "/audio/xray/focus_gap_2.mp3": 2.2,
  "/audio/xray/focus_gap_3.mp3": 2.0,
  "/audio/xray/focus_gap_4.mp3": 2.4,
  "/audio/xray/focus_gap_5.mp3": 2.0,
  "/audio/xray/focus_gap_6.mp3": 2.7,
  "/audio/xray/idle_warning.mp3": 1.7,
  "/audio/xray/wake_up.mp3": 3.1,
  "/audio/xray/wrong_answer.mp3": 2.9,
  "/audio/xray/prove_evidence.mp3": 3.9,
  "/audio/xray/evidence_found.mp3": 3.8,
  "/audio/xray/freeze_timeout.mp3": 3.4,
  "/audio/xray/correct_1.mp3": 3.1,
  "/audio/xray/correct_2.mp3": 2.3,
  "/audio/xray/correct_3.mp3": 2.6,
  "/audio/xray/correct_4.mp3": 2.6,
  "/audio/xray/correct_5.mp3": 2.8,
  "/audio/xray/correct_6.mp3": 2.9,
  "/audio/xray/welcome_gap1.mp3": 4.2,
  "/audio/xray/revision.mp3": 3.3,
  "/audio/xray/completed.mp3": 4.3,
  "/audio/xray/tutorial_step_1.mp3": 3.3,
  "/audio/xray/tutorial_step_2.mp3": 3.2,
  "/audio/xray/tutorial_step_3.mp3": 4.4,
};

const TUTORIAL_SEEN_KEY = "cefr_xray_tutorial_seen";

export default function ReadingXrayGame({ onNavigate }: PageProps) {
  // Intro / Tutorial states — the walkthrough auto-opens only for first-time visitors
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return localStorage.getItem(TUTORIAL_SEEN_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [gameStarted, setGameStarted] = useState(false);

  // Game states
  const [activeGapIdx, setActiveGapIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [activeCharIdx, setActiveCharIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentSpeech, setCurrentSpeech] = useState<{ en: string; uz: string }>({
    en: STEP_LINES[0].en,
    uz: STEP_LINES[0].uz,
  });
  const [activeWordIdx, setActiveWordIdx] = useState<number>(-1);
  const [isGameCompleted, setIsGameCompleted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Game Mode: "voice" (Azure Speech Speaking Proof) vs "default" (Highlight Text Proof)
  const [gameMode, setGameMode] = useState<"voice" | "default">(() => {
    try {
      return (localStorage.getItem("cefr_xray_mode") as "voice" | "default") || "voice";
    } catch {
      return "voice";
    }
  });
  const [showModeModal, setShowModeModal] = useState<boolean>(() => {
    try {
      return !localStorage.getItem("cefr_xray_mode");
    } catch {
      return false;
    }
  });

  // Azure Speech Voice Proof States
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceLiveInterim, setVoiceLiveInterim] = useState("");
  const [voicePronResult, setVoicePronResult] = useState<PronunciationResult | null>(null);
  const [voiceEvaluationStatus, setVoiceEvaluationStatus] = useState<"listening" | "correct" | "close" | "far" | null>(null);
  const [voiceFeedbackText, setVoiceFeedbackText] = useState<{ en: string; uz: string } | null>(null);

  // Evidence Challenge (X-Ray Proof + 15s Edge Frost)
  const [evidenceModeGap, setEvidenceModeGap] = useState<number | null>(null);
  const [evidenceMeltQuickly, setEvidenceMeltQuickly] = useState(false);
  const [verifiedSentences, setVerifiedSentences] = useState<Record<number, boolean>>({});
  const [flashingSentenceIdx, setFlashingSentenceIdx] = useState<number | null>(null);

  // ElevenLabs & Voice Provider states
  const [elevenApiKey, setElevenApiKey] = useState<string>(() => {
    return (
      (import.meta.env.VITE_ELEVENLABS_API_KEY as string) ||
      (typeof window !== "undefined" ? localStorage.getItem("cefr_elevenlabs_api_key") || "" : "")
    );
  });
  const [activeVoiceProvider, setActiveVoiceProvider] = useState<"elevenlabs" | "deepgram">("deepgram");
  const [showVoiceKeyModal, setShowVoiceKeyModal] = useState(false);
  const [inputKeyVal, setInputKeyVal] = useState("");

  // References
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const introAvaMountRef = useRef<HTMLDivElement>(null);
  const avaMountRef = useRef<HTMLDivElement>(null);
  const coachCardRef = useRef<HTMLElement>(null);
  const activeAvaRef = useRef<AvaState | null>(null);
  const curSpeakRef = useRef<SpeakState | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const toastTimeoutRef = useRef<any>(null);
  const lastMoveRef = useRef<number>(performance.now());
  const rafIdRef = useRef<number | null>(null);
  const timingsRef = useRef<WordTiming[]>([]);
  const currentActiveWordRef = useRef<number>(-1);
  const isFinishingIntroRef = useRef(false);
  const idleWarningSpokenRef = useRef(false);
  const isSleepingRef = useRef(false);
  const isAutoAdvancingRef = useRef(false);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 2500);
  };

  // Evaluate candidate's spoken proof sentence with Azure speech transcription
  const evaluateSpokenProof = (gapNum: number, spokenText: string) => {
    const normSpoken = spokenText.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
    const spokenWords = normSpoken.split(/\s+/).filter(Boolean);
    const hintData = EVIDENCE_HINTS[gapNum];
    const targetWord = GAPS_DATA[gapNum - 1]?.targetDisplay?.toLowerCase() || "";

    if (!hintData) {
      return {
        status: "correct" as const,
        feedbackEn: "Spot on! You spoke the exact evidence from the text!",
        feedbackUz: "Aynan to'g'ri! Matndan to'g'ri isbotni aytib berdingiz!",
      };
    }

    const matchedKeywords = hintData.keywords.filter((kw) => normSpoken.includes(kw));
    const matchedClosePhrases = hintData.closeKeywords.filter((phrase) => normSpoken.includes(phrase));

    // Correct: matches a key phrase OR 2+ keywords OR target gap word with explanation
    if (
      matchedClosePhrases.length >= 1 ||
      matchedKeywords.length >= 2 ||
      (targetWord && normSpoken.includes(targetWord) && spokenWords.length >= 2)
    ) {
      return {
        status: "correct" as const,
        feedbackEn: "Spot on! You spoke the exact evidence from the text! Outstanding speaking!",
        feedbackUz: "Aynan to'g'ri! Matndan to'g'ri isbotni aytib berdingiz! Ajoyib talaffuz!",
      };
    }

    // Close: Candidate spoke at least 1 keyword or 3+ words (close attempt)
    if (matchedKeywords.length === 1 || spokenWords.length >= 3) {
      return {
        status: "close" as const,
        feedbackEn: `You're very close! Try to include: ${hintData.hintEn}`,
        feedbackUz: `Juda yaqin keldingiz! Gapda quyidagilarni ham ayting: ${hintData.hintUz}`,
      };
    }

    // Far: candidate spoke off-topic or too brief
    return {
      status: "far" as const,
      feedbackEn: `Not quite yet. Look for the sentence about: ${hintData.hintEn}`,
      feedbackUz: `Biroz uzoq ketdingiz. Matndagi ishoraga qarang: ${hintData.hintUz}`,
    };
  };

  // 1. ElevenLabs Ultra-Realistic TTS Fetcher
  const fetchElevenLabsAudioUrl = async (text: string, voiceId: string): Promise<string> => {
    const key =
      elevenApiKey ||
      import.meta.env.VITE_ELEVENLABS_API_KEY ||
      (typeof window !== "undefined" ? localStorage.getItem("cefr_elevenlabs_api_key") || "" : "");

    if (!key || !key.trim()) {
      throw new Error("ELEVENLABS_API_KEY_NOT_FOUND");
    }

    const cacheKey = `eleven:${voiceId}:${text}`;
    if (audioCacheRef.current.has(cacheKey)) {
      return audioCacheRef.current.get(cacheKey)!;
    }

    let res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": key.trim(),
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2", // Top-tier realism with human breath, emotion & cadence
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.85,
          style: 0.2,
          use_speaker_boost: true,
        },
      }),
    });

    if (!res.ok) {
      // Fallback to eleven_turbo_v2_5 if multilingual_v2 has rate limit or latency constraint
      res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: "POST",
        headers: {
          "xi-api-key": key.trim(),
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_turbo_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.85,
            style: 0.15,
            use_speaker_boost: true,
          },
        }),
      });
    }

    if (!res.ok) {
      const err = await res.text().catch(() => "");
      throw new Error(`ElevenLabs TTS failed (${res.status}): ${err}`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    audioCacheRef.current.set(cacheKey, url);
    return url;
  };

  // 2. Deepgram TTS Audio Fetcher (Supports Deepgram Flux v2 with Expressivity)
  const fetchDeepgramAudioUrl = async (text: string, voiceModel: string, expressivity = 2): Promise<string> => {
    const apiKey = import.meta.env.VITE_DEEPGRAM_API_KEY || "f0c06bd30571ef46d98c081d527c8cf2da4ffe49";
    const isFlux = voiceModel.startsWith("flux-") || voiceModel.includes("kelsey");
    const modelParam = isFlux ? (voiceModel.startsWith("flux-") ? voiceModel : `flux-${voiceModel}-en`) : voiceModel;
    const endpoint = isFlux
      ? `https://api.deepgram.com/v2/speak?model=${modelParam}&expressivity=${expressivity}`
      : `https://api.deepgram.com/v1/speak?model=${modelParam}`;

    const cacheKey = `deepgram:${modelParam}:${isFlux ? expressivity : ""}:${text}`;
    if (audioCacheRef.current.has(cacheKey)) {
      return audioCacheRef.current.get(cacheKey)!;
    }

    const resFallback = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Token ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });

    if (!resFallback.ok) {
      const errText = await resFallback.text().catch(() => "");
      throw new Error(`Deepgram TTS failed (${resFallback.status}): ${errText}`);
    }
    const blob = await resFallback.blob();
    const url = URL.createObjectURL(blob);
    audioCacheRef.current.set(cacheKey, url);
    return url;
  };

  // Stop speaking handler
  const stopSpeak = (S: SpeakState | null) => {
    if (!S || curSpeakRef.current !== S) return;
    curSpeakRef.current = null;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    const a = S.a;
    a.speak = null;
    a.el.dataset.mode = a.mode = "idle";
    if (coachCardRef.current) {
      coachCardRef.current.classList.remove("talk");
    }
    setIsSpeaking(false);
    setActiveWordIdx(-1);
    currentActiveWordRef.current = -1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    a.mood = { e: "happy", m: "smile", b: 0, until: performance.now() + 700 };

    if (S.onComplete) {
      const cb = S.onComplete;
      S.onComplete = undefined;
      setTimeout(cb, 200);
    }
  };

  // Coach Say (Pre-recorded Instant Audio with Deepgram Flux Kelsey fallback)
  const coachSay = async (
    enText: string,
    uzText: string,
    celebrate = false,
    onComplete?: () => void
  ) => {
    const a = activeAvaRef.current;
    if (!a) return;

    setCurrentSpeech({ en: enText, uz: uzText });
    setActiveWordIdx(-1);
    currentActiveWordRef.current = -1;

    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }

    if (curSpeakRef.current) {
      stopSpeak(curSpeakRef.current);
    } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    lastMoveRef.current = performance.now();

    if (celebrate) {
      hop(a, 24, { n: 8, mood: laugh, dur: 1000 });
    }

    const pl = planVisemes(enText);
    const S: SpeakState = {
      a,
      segs: pl.segs,
      total: pl.total,
      wi: pl.wi,
      words: [],
      k: 0,
      f: 1,
      t0: performance.now(),
      started: false,
      lw: -1,
      silent: false,
      onComplete,
    };

    curSpeakRef.current = S;
    a.speak = S;
    setIsSpeaking(true);
    if (coachCardRef.current) {
      coachCardRef.current.classList.add("talk");
    }

    const currentChar = CHARACTERS[activeCharIdx];
    const elevenVoiceId = currentChar.elevenVoice;

    try {
      let audioUrl = "";
      let provider: "elevenlabs" | "deepgram" = "deepgram";

      // 1. Instant Local Pre-recorded Audio check (0ms latency, zero wait!)
      const norm = enText.trim().toLowerCase();
      if (PRE_RECORDED_AUDIO[norm]) {
        audioUrl = PRE_RECORDED_AUDIO[norm];
        provider = "deepgram";
      } else {
        // Match gap correct answers or hints
        const gapMatch = norm.match(/gap (\d+)/i);
        if (gapMatch) {
          const gNum = gapMatch[1];
          if (norm.includes("correct") || norm.includes("great job") || norm.includes("barakalla")) {
            audioUrl = `/audio/xray/correct_${gNum}.mp3`;
            provider = "deepgram";
          } else if (norm.includes("hint")) {
            audioUrl = `/audio/xray/hint_${gNum}.mp3`;
            provider = "deepgram";
          }
        }
      }

      // 2. Fallback to live Deepgram Flux Kelsey if not pre-recorded
      if (!audioUrl) {
        try {
          const targetVoice = currentChar.voice || "flux-kelsey-en";
          audioUrl = await fetchDeepgramAudioUrl(enText, targetVoice, 2);
          provider = "deepgram";
        } catch (dgErr) {
          console.warn("Deepgram Flux TTS failed, trying ElevenLabs fallback:", dgErr);
          const effectiveElevenKey =
            elevenApiKey ||
            import.meta.env.VITE_ELEVENLABS_API_KEY ||
            (typeof window !== "undefined" ? localStorage.getItem("cefr_elevenlabs_api_key") : null);

          // Fallback to ElevenLabs if key exists
          if (elevenVoiceId && effectiveElevenKey) {
            try {
              audioUrl = await fetchElevenLabsAudioUrl(enText, elevenVoiceId);
              provider = "elevenlabs";
            } catch (elevenErr) {
              console.warn("ElevenLabs TTS failed:", elevenErr);
            }
          }
        }
      }

      if (curSpeakRef.current !== S) return;
      if (!audioUrl) {
        throw new Error("No audio URL generated from TTS provider");
      }
      setActiveVoiceProvider(provider);

      const audio = new Audio(audioUrl);
      activeAudioRef.current = audio;

      const knownDur = AUDIO_DURATIONS[audioUrl] || 3.0;
      const setupTimings = () => {
        const durMs = (audio.duration && !isNaN(audio.duration) && audio.duration > 0 ? audio.duration : knownDur) * 1000;
        timingsRef.current = calculateWordTimings(enText, durMs);
        if (curSpeakRef.current === S) {
          S.f = pl.total / durMs;
        }
      };

      // Calibrate timings immediately with known duration!
      setupTimings();

      audio.onloadedmetadata = setupTimings;
      audio.ondurationchange = setupTimings;

      audio.onplay = () => {
        if (curSpeakRef.current === S) {
          S.started = true;
          S.t0 = performance.now();
          setupTimings();
          setActiveWordIdx(0);
          currentActiveWordRef.current = 0;
        }
      };

      audio.ontimeupdate = () => {
        if (curSpeakRef.current === S) {
          const playedMs = audio.currentTime * 1000;
          S.t0 = performance.now() - playedMs;
          const timings = timingsRef.current;
          if (timings.length > 0) {
            let found = -1;
            for (let i = 0; i < timings.length; i++) {
              if (playedMs >= timings[i].startMs && playedMs < timings[i].endMs) {
                found = i;
                break;
              }
            }
            if (found === -1 && playedMs >= timings[timings.length - 1].startMs) {
              found = timings.length - 1;
            }
            if (found !== -1 && found !== currentActiveWordRef.current) {
              currentActiveWordRef.current = found;
              setActiveWordIdx(found);
            }
          }
        }
      };

      audio.onended = () => {
        if (curSpeakRef.current === S) {
          stopSpeak(S);
        }
      };

      audio.onerror = (e) => {
        console.warn("Audio playback error:", e);
        if (curSpeakRef.current === S) {
          stopSpeak(S);
        }
      };

      try {
        await audio.play();
      } catch (playErr: any) {
        if (playErr?.name !== "AbortError") {
          console.warn("Audio play error:", playErr);
        }
      }
    } catch (err) {
      console.warn("TTS processing notice:", err);
      // NEVER use robotic Microsoft SpeechSynthesis! Animate mouth gracefully
      if (curSpeakRef.current === S) {
        S.started = true;
        S.silent = true;
        S.t0 = performance.now();
      }
    }
  };

  // Mount avatar character into any container
  const mountAvatar = (targetEl: HTMLElement | null, p: CharConfig, size = "130px"): AvaState | null => {
    if (!targetEl) return null;
    targetEl.innerHTML = "";

    const btn = document.createElement("button");
    btn.className = "ava";
    btn.dataset.mode = "idle";
    btn.dataset.m = "smile";
    btn.setAttribute("aria-label", `${p.n} AI Coach`);
    btn.style.setProperty("--s", size);

    const uid = ++globalAvatarUid;
    btn.innerHTML = buildFullAvatarSVG(p, uid);

    const q = <T extends Element>(s: string) => btn.querySelector<T>(s);
    const now = performance.now();

    const a: AvaState = {
      el: btn,
      name: p.n,
      g: p.g,
      rt: q<SVGGElement>(".rt"),
      hd: q<SVGGElement>(".hd"),
      hb: q<SVGGElement>(".hb"),
      hf: q<SVGGElement>(".hf"),
      fc: q<SVGGElement>(".fc"),
      ey: q<SVGGElement>(".ey"),
      b1: q<SVGGElement>(".br1"),
      b2: q<SVGGElement>(".br2"),
      gs: q<SVGEllipseElement>(".gs"),
      zz: q<SVGGElement>(".zz"),
      mp: q<SVGPathElement>(".mp"),
      mcp: q<SVGPathElement>(".mcp"),
      ms: q<SVGPathElement>(".ms"),
      tt: q<SVGRectElement>(".tt"),
      tg: q<SVGEllipseElement>(".tg"),
      bl: Array.from(btn.querySelectorAll<SVGGElement>(".bl")),
      ck: Array.from(btn.querySelectorAll<SVGCircleElement>(".ck")),
      mw: 6.2,
      mo: 0,
      ms_: 3,
      sq: { x: 0, v: 0 },
      hr: { x: 0, v: 0 },
      hs: { x: 0, v: 0 },
      hx: { x: 0, v: 0 },
      hy: { x: 0, v: 0 },
      ln: { x: 0, v: 0 },
      lx: 0,
      ly: 0,
      tx: 0,
      ty: 0,
      y: 0,
      vy: 0,
      air: 0,
      crouch: 0,
      fp: null,
      hold: 0,
      holdT: 0,
      charge: 0,
      hover: 0,
      bsh: 0,
      mood: null,
      wob: null,
      q: [],
      e: "open",
      m: "smile",
      mode: "idle",
      ci: -1,
      near: false,
      speak: null,
      sd: Math.random(),
      nb: now + Math.random() * 3000,
      b0: 0,
      nh: now + 5000,
      nw: 0,
      emo: null,
      fxThink: q<SVGGElement>(".x-think"),
    };

    const release = (cancel: boolean) => {
      if (!a.hold) return;
      a.hold = 0;
      const t = a.holdT;
      const c = a.charge;
      a.charge = 0;
      if (!cancel && !a.speak) {
        if (t < 0.2) {
          clickReact(a);
        } else {
          hop(a, 26 + c * 35, { turns: 1, n: 10, mood: laugh, dur: 1100 });
        }
      }
    };

    btn.onpointerdown = (e) => {
      if (e.button !== 0) return;
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
      a.hold = 1;
      a.holdT = 0;
    };
    btn.onpointerup = () => release(false);
    btn.onpointercancel = () => release(true);

    btn.onpointerenter = () => {
      a.hover = 1;
      if (!a.speak) {
        a.mood = { e: "open", m: "grin", b: 1, until: performance.now() + 650 };
        a.sq.v += 3.5;
      }
    };
    btn.onpointerleave = () => {
      a.hover = 0;
    };

    targetEl.append(btn);
    activeAvaRef.current = a;
    return a;
  };

  const markTutorialSeen = () => {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
    } catch {
      /* localStorage unavailable — tutorial will just re-open next visit */
    }
  };

  // Finish intro and transition to game with staggered paper entrance animation
  const finishIntro = () => {
    if (isFinishingIntroRef.current) return;
    isFinishingIntroRef.current = true;
    markTutorialSeen();

    if (curSpeakRef.current) {
      stopSpeak(curSpeakRef.current);
    }

    setTimeout(() => {
      setShowIntro(false);
      setGameStarted(true);

      // Greet the player once the avatar is mounted in the in-game coach card
      setTimeout(() => {
        coachSay(GAPS_DATA[0].coachSpeech.initial.en, GAPS_DATA[0].coachSpeech.initial.uz);
      }, 250);
    }, 350);
  };

  // Tutorial close: first time → start the game; re-opened mid-game → just keep playing
  const handleTutorialClose = () => {
    markTutorialSeen();
    if (!gameStarted) {
      finishIntro();
      return;
    }
    if (curSpeakRef.current) {
      stopSpeak(curSpeakRef.current);
    }
    setShowIntro(false);
  };

  // Keep the live avatar mounted wherever it is currently needed:
  // inside the tutorial stage while it is open, otherwise in the in-game coach card.
  useEffect(() => {
    if (showIntro) {
      mountAvatar(introAvaMountRef.current, CHARACTERS[activeCharIdx], "150px");
    } else if (gameStarted) {
      mountAvatar(avaMountRef.current, CHARACTERS[activeCharIdx], "125px");
    }
  }, [showIntro, gameStarted, activeCharIdx]);

  // Returning visitors (tutorial already seen) dive straight into the game
  useEffect(() => {
    if (showIntro || gameStarted) return;
    setGameStarted(true);
    const t = setTimeout(() => {
      coachSay(GAPS_DATA[0].coachSpeech.initial.en, GAPS_DATA[0].coachSpeech.initial.uz);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Warm the Deepgram audio cache for every tutorial line so replays are zero-lag
  useEffect(() => {
    if (!showIntro) return;
    const voice = CHARACTERS[activeCharIdx].voice || "flux-kelsey-en";
    STEP_LINES.forEach((line) => {
      fetchDeepgramAudioUrl(line.en, voice, 2).catch(() => {});
    });
  }, [showIntro, activeCharIdx]);

  // Main animation frame loop
  useEffect(() => {
    let last = performance.now();

    const loop = (now: number) => {
      const dt = cl((now - last) / 1000, 0, 0.033);
      last = now;

      if (activeAvaRef.current) {
        stepAva(activeAvaRef.current, now, dt, lastMoveRef.current, (S) => stopSpeak(S));
      }

      // Check idle warning: 5 seconds before 25s sleep (at 20s idle)
      if (
        !showIntro &&
        gameStarted &&
        !idleWarningSpokenRef.current &&
        !curSpeakRef.current &&
        now - lastMoveRef.current > 20000 &&
        now - lastMoveRef.current < 25000
      ) {
        idleWarningSpokenRef.current = true;
        coachSay("Uh, hello? Are you still there?", "Hoy, eshityapsanmi? Shu yerdamisan?");
      }

      if (now - lastMoveRef.current > 25000) {
        isSleepingRef.current = true;
      }

      // High-frequency subtitle word timing synchronizer
      if (activeAudioRef.current && !activeAudioRef.current.paused && activeAudioRef.current.duration) {
        const playedMs = activeAudioRef.current.currentTime * 1000;
        const timings = timingsRef.current;
        if (timings.length > 0) {
          let found = -1;
          for (let i = 0; i < timings.length; i++) {
            if (playedMs >= timings[i].startMs && playedMs < timings[i].endMs) {
              found = i;
              break;
            }
          }
          if (found === -1 && playedMs >= timings[timings.length - 1].startMs) {
            found = timings.length - 1;
          }
          if (found !== -1 && found !== currentActiveWordRef.current) {
            currentActiveWordRef.current = found;
            setActiveWordIdx(found);
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(loop);
    };

    rafIdRef.current = requestAnimationFrame(loop);

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const wasAsleep = isSleepingRef.current || now - lastMoveRef.current > 25000;
      lastMoveRef.current = now;

      const a = activeAvaRef.current;
      if (!a) return;

      const r = a.el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.42);
      const d = Math.hypot(dx, dy);
      a.near = d < 560;

      if (a.near) {
        const mg = cl(d / 120, 0, 1);
        a.tx = (dx / (d || 1)) * mg;
        a.ty = (dy / (d || 1)) * mg * 0.85;
      }

      // Wake up from sleep: celebrate and say playful welcome back phrase
      if (wasAsleep) {
        isSleepingRef.current = false;
        idleWarningSpokenRef.current = false;
        hop(a, 24, { n: 8, mood: laugh, dur: 1000 });
        coachSay(
          "Oh, you're back! That's so good! Come on, you can do it!",
          "O, qaytibsan! Juda zo'r! Qani, sen buni uddalay olasan!",
          true
        );
      } else {
        idleWarningSpokenRef.current = false;
      }
    };

    window.addEventListener("pointermove", onPointerMove);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [showIntro, gameStarted]);

  // Teasing gap focus: triggers playful challenge in English
  const handleGapFocus = (gapNum: number) => {
    if (isAutoAdvancingRef.current) return;
    if (curSpeakRef.current && curSpeakRef.current.started) return;
    if (evidenceModeGap !== null) return;
    if (gapNum !== currentActiveGapNum) return;
    const idx = gapNum - 1;
    setActiveGapIdx(idx);
    const gap = GAPS_DATA[idx];
    if (gap) {
      coachSay(gap.coachSpeech.challenge.en, gap.coachSpeech.challenge.uz);
    }
  };

  const isGapCorrect = (gapNum: number) => {
    const val = (userAnswers[gapNum] || "").trim().toLowerCase();
    if (!val) return false;
    const gap = GAPS_DATA[gapNum - 1];
    if (!gap) return false;
    return gap.correctAnswers.some((ans) => val === ans.toLowerCase());
  };

  // Complete evidence proof (Voice or Highlight) with guaranteed audio completion
  const completeEvidenceProof = (provenGap: number, _spokenResult?: PronunciationResult) => {
    setEvidenceMeltQuickly(true);
    setVerifiedSentences((prev) => ({ ...prev, [provenGap]: true }));
    if (activeAvaRef.current) activeAvaRef.current.emo = null;

    // Stop Azure speech listening
    azureSpeechInstance.stop();
    setVoiceListening(false);

    const isVoice = gameMode === "voice";
    const proofSuccessEn = isVoice
      ? "Spot on! You spoke the exact evidence from the text! Outstanding speaking!"
      : "Spot on! You found the exact evidence in the text!";
    const proofSuccessUz = isVoice
      ? "Aynan to'g'ri! Matndan to'g'ri isbotni aytib berdingiz! Ajoyib talaffuz!"
      : "Aynan to'g'ri! Matndan aniq isbotni topdingiz!";

    coachSay(
      proofSuccessEn,
      proofSuccessUz,
      true,
      () => {
        // Audio is 100% finished before closing proof challenge & opening next gap
        setEvidenceModeGap(null);
        setVoiceEvaluationStatus(null);
        setVoiceLiveInterim("");
        setVoicePronResult(null);

        const nextGap = provenGap < 6 ? provenGap + 1 : null;
        if (nextGap) {
          isAutoAdvancingRef.current = true;
          setActiveGapIdx(nextGap - 1);
          setTimeout(() => {
            inputRefs.current[nextGap]?.focus();
            setTimeout(() => {
              isAutoAdvancingRef.current = false;
            }, 400);
          }, 200);
        }
      }
    );
  };

  // Start continuous Azure Speech Pronunciation Assessment for spoken proof
  const startAzureVoiceRecognition = (gapNum: number) => {
    setVoiceListening(true);
    setVoiceEvaluationStatus("listening");
    setVoiceLiveInterim("");
    setVoiceFeedbackText(null);

    const targetSentence = PASSAGE_SENTENCES[GAPS_DATA[gapNum - 1].evidenceSentenceIdx];

    azureSpeechInstance.startPronunciationAssessment({
      referenceText: targetSentence,
      onInterim: (text) => {
        setVoiceLiveInterim(text);
      },
      onRecognized: (res) => {
        setVoicePronResult(res);
        setVoiceLiveInterim(res.transcript);

        const evaluation = evaluateSpokenProof(gapNum, res.transcript);
        setVoiceEvaluationStatus(evaluation.status);
        setVoiceFeedbackText({ en: evaluation.feedbackEn, uz: evaluation.feedbackUz });

        if (evaluation.status === "correct") {
          completeEvidenceProof(gapNum, res);
        } else if (evaluation.status === "close") {
          coachSay(evaluation.feedbackEn, evaluation.feedbackUz, false);
        } else {
          coachSay(evaluation.feedbackEn, evaluation.feedbackUz, false);
        }
      },
      onError: (err) => {
        console.warn("Azure Speech recognition error:", err);
        setVoiceListening(false);
      },
    });
  };

  // Launch X-Ray Evidence Challenge (Voice mode or Default mode)
  const startEvidenceChallenge = (gapNum: number) => {
    setEvidenceModeGap(gapNum);
    setEvidenceMeltQuickly(false);
    setVoiceLiveInterim("");
    setVoicePronResult(null);
    setVoiceEvaluationStatus(null);

    if (gameMode === "voice") {
      coachSay(
        "Great! Now prove it with your voice: say the sentence from the text that gives the clue!",
        "Ajoyib! Endi buni ovoz chiqarib isbotlang: matnda bunga ishora qiluvchi gapni ayting!",
        false,
        () => {
          startAzureVoiceRecognition(gapNum);
        }
      );
    } else {
      coachSay(
        "Great! Now prove it: highlight the sentence in the text that gives the clue!",
        "Ajoyib! Endi buni isbotlang: matnda bunga ishora qiluvchi gapni belgilang!"
      );
    }
  };

  const checkAndSubmitAnswer = (gapNum: number, value: string) => {
    const val = value.trim().toLowerCase();
    if (!val) return;

    const gap = GAPS_DATA[gapNum - 1];
    if (!gap) return;

    const isCorrect = gap.correctAnswers.some((ans) => val === ans.toLowerCase());

    if (isCorrect) {
      if (activeAvaRef.current) activeAvaRef.current.emo = null;

      coachSay(
        `Great job! '${value.trim()}' is correct for Gap ${gapNum}!`,
        `Barakalla! ${gapNum}-bo'shliq uchun '${value.trim()}' to'g'ri javob!`,
        true,
        () => {
          // Immediately start X-Ray Evidence Challenge (Voice or Default)
          startEvidenceChallenge(gapNum);
        }
      );

      // Check all 6 gaps
      const updated = { ...userAnswers, [gapNum]: value };
      const allDone = GAPS_DATA.every((g) => {
        const a = (gapNum === g.gapNum ? value : updated[g.gapNum] || "").trim().toLowerCase();
        return g.correctAnswers.some((ca) => a === ca.toLowerCase());
      });

      if (allDone) {
        setIsGameCompleted(true);
      }
    } else {
      // Wrong answer: Avatar switches to "o'ylangan" (think) feeling and gives feedback
      if (activeAvaRef.current) activeAvaRef.current.emo = "think";
      coachSay(
        "No, that's not quite right. Take another look at the clues!",
        "Yo'q, bu unchalik to'g'ri emas. Matndagi kalit so'zlarga yana bir qarang!"
      );
    }
  };

  const handleAnswerChange = (gapNum: number, value: string) => {
    const updated = { ...userAnswers, [gapNum]: value };
    setUserAnswers(updated);

    const gap = GAPS_DATA[gapNum - 1];
    if (gap && gap.correctAnswers.some((ans) => value.trim().toLowerCase() === ans.toLowerCase())) {
      checkAndSubmitAnswer(gapNum, value);
    }
  };

  const handleAnswerBlur = (gapNum: number) => {
    const val = (userAnswers[gapNum] || "").trim();
    if (val && !isGapCorrect(gapNum)) {
      checkAndSubmitAnswer(gapNum, val);
    }
  };

  const handleAnswerKeyDown = (gapNum: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const val = (userAnswers[gapNum] || "").trim();
      if (val) {
        checkAndSubmitAnswer(gapNum, val);
      }
    }
  };

  // Handle sentence click in X-Ray Evidence Challenge
  const handleEvidenceSentenceClick = (sentenceIdx: number) => {
    if (evidenceModeGap === null) return;
    const gap = GAPS_DATA[evidenceModeGap - 1];
    if (!gap) return;

    if (sentenceIdx === gap.evidenceSentenceIdx) {
      completeEvidenceProof(evidenceModeGap);
    } else {
      // Wrong sentence clicked: Avatar enters thinking feeling, modal stays open
      if (activeAvaRef.current) activeAvaRef.current.emo = "think";
      coachSay(
        "No, that's not quite right. Take another look at the clues!",
        "Yo'q, bu gapda emas. Diqqat bilan kalit so'zlarni qidiring!"
      );
    }
  };

  // 15-second Edge Frost timeout handler
  const handleEvidenceTimeout = () => {
    if (evidenceModeGap === null) return;
    const gap = GAPS_DATA[evidenceModeGap - 1];
    const targetIdx = gap ? gap.evidenceSentenceIdx : null;
    const timedOutGap = evidenceModeGap;

    azureSpeechInstance.stop();
    setVoiceListening(false);
    setEvidenceMeltQuickly(true);
    setFlashingSentenceIdx(targetIdx);

    coachSay(
      "Time's up! You couldn't find the evidence in time. Look here!",
      "Vaqt tugadi! O'z vaqtida isbotni topa olmadingiz. Mana bu yerga qarang!",
      false,
      () => {
        setVerifiedSentences((prev) => ({ ...prev, [timedOutGap]: true }));
        setFlashingSentenceIdx(null);
        setEvidenceModeGap(null);
        setVoiceEvaluationStatus(null);
        const nextGap = timedOutGap < 6 ? timedOutGap + 1 : null;
        if (nextGap) {
          isAutoAdvancingRef.current = true;
          setActiveGapIdx(nextGap - 1);
          setTimeout(() => {
            inputRefs.current[nextGap]?.focus();
            setTimeout(() => {
              isAutoAdvancingRef.current = false;
            }, 400);
          }, 200);
        }
      }
    );
  };

  // Progress metrics
  const answeredCount = [1, 2, 3, 4, 5, 6].filter((n) => (userAnswers[n] || "").trim() !== "").length;
  const progressPct = Math.round((answeredCount / 6) * 100);

  // Sequential flow: earliest gap not yet verified
  const currentActiveGapNum = [1, 2, 3, 4, 5, 6].find((g) => !verifiedSentences[g]) || 6;

  // Exact Cloze Slot Renderer (Strict Sequential Flow & Proof Blocking)
  const renderClozeSlot = (num: number) => {
    const val = userAnswers[num] || "";
    const isVerified = !!verifiedSentences[num];
    const isActive = num === currentActiveGapNum;
    const isDisabled = !isActive || evidenceModeGap !== null;
    const isFocused = activeGapIdx === num - 1 && !isDisabled;
    const isFilled = val.trim() !== "";
    const isCorrect = isGapCorrect(num);

    return (
      <span
        key={num}
        onClick={(e) => {
          e.stopPropagation();
          if (!isDisabled && !isVerified) {
            inputRefs.current[num]?.focus();
          }
        }}
        className={`cloze-slot ${isVerified ? "is-completed" : ""} ${
          isDisabled && !isVerified ? "is-disabled" : ""
        } ${isFilled ? "is-filled" : ""} ${isFocused ? "is-focused" : ""} ${
          isCorrect && !isVerified ? "!border-[#2e7d32] !bg-[#edfbd8]" : ""
        }`}
      >
        <span
          className={`cloze-badge ${
            isVerified
              ? "!bg-[#2e7d32] !text-white"
              : isFilled
              ? "!bg-[#b6ef88] !text-[#1a1a1a]"
              : ""
          }`}
        >
          {isVerified ? "✓" : num}
        </span>
        <span className="cloze-inp-wrap">
          <input
            ref={(el) => {
              inputRefs.current[num] = el;
            }}
            type="text"
            className="cloze-input"
            value={val}
            disabled={isDisabled || isVerified}
            readOnly={isVerified}
            onChange={(e) => {
              if (!isDisabled && !isVerified) handleAnswerChange(num, e.target.value);
            }}
            onFocus={() => {
              if (!isDisabled && !isVerified) handleGapFocus(num);
            }}
            onBlur={() => {
              if (!isDisabled && !isVerified) handleAnswerBlur(num);
            }}
            onKeyDown={(e) => {
              if (!isDisabled && !isVerified) handleAnswerKeyDown(num, e);
            }}
            placeholder={
              isVerified
                ? "isbotlandi"
                : isActive
                ? "so'z yozing..."
                : "bloklangan..."
            }
            aria-label={`Bo'sh joy ${num}`}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="cloze-icon-end">
            {isVerified ? (
              <span className="text-xs font-black text-[#2e7d32]">✓</span>
            ) : isActive ? (
              <BilimIcon name="pencil" size={15} />
            ) : (
              <BilimIcon name="lock" size={13} className="opacity-70" />
            )}
          </span>
          {isActive && isFilled && !isVerified && evidenceModeGap === null && (
            <button
              type="button"
              className="cloze-clear"
              onClick={(e) => {
                e.stopPropagation();
                handleAnswerChange(num, "");
                inputRefs.current[num]?.focus();
              }}
              title="Tozalash"
            >
              ×
            </button>
          )}
        </span>
      </span>
    );
  };

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-[var(--paper)] text-[var(--paper-ink)] flex flex-col font-sans select-none [background-image:radial-gradient(var(--paper-line,#d6d1c0)_1px,transparent_1px)] [background-size:24px_24px] relative">
      {/* 0. IMMERSIVE FULLSCREEN NEO-BRUTALIST INTERACTIVE TUTORIAL */}
      <NeoBrutalistInteractiveTutorial
        isOpen={showIntro}
        onClose={handleTutorialClose}
        onPlaySpeech={(en, uz) => coachSay(en, uz)}
        avatarMountRef={introAvaMountRef}
        speechEn={currentSpeech.en}
        speechUz={currentSpeech.uz}
        activeWordIdx={activeWordIdx}
        isSpeaking={isSpeaking}
      />

      {/* 1. TOP NAVBAR (COMPACT 52px) */}
      <header
        className={`h-[52px] flex-shrink-0 bg-[var(--paper)] border-b-[3px] border-[#1a1a1a] flex items-center justify-between px-4 sm:px-6 xl:px-10 z-20 ${
          gameStarted ? "anim-paper-header" : "opacity-0"
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="cursor-pointer border-0 bg-transparent p-0 flex items-center"
            title="Bosh sahifaga qaytish"
          >
            <MockAiLogo size={34} withText={true} textSize="sm" />
          </button>
          <span className="badge by font-black text-xs sm:text-sm px-2.5 py-0.5 border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a] flex items-center gap-1.5">
            <BilimIcon name="search" size={14} />
            <span>X-Ray Reading Trenajyori</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mode Switcher Pill */}
          <button
            type="button"
            onClick={() => {
              const nextMode = gameMode === "voice" ? "default" : "voice";
              setGameMode(nextMode);
              try {
                localStorage.setItem("cefr_xray_mode", nextMode);
              } catch {}
              showToast(
                nextMode === "voice"
                  ? "🎙️ Ovozli rejim (Voice Mode) yoqildi!"
                  : "🎯 Standart rejim (Default Mode) yoqildi!"
              );
            }}
            className={`btn sm font-black py-1 px-3 text-xs sm:text-sm flex items-center gap-1.5 border-2 border-[#1a1a1a] shadow-[2px_2px_0_#1a1a1a] cursor-pointer ${
              gameMode === "voice"
                ? "bg-[#b6ef88] text-[#1a1a1a] hover:bg-[#a5e670]"
                : "bg-[#FFE600] text-[#1a1a1a] hover:bg-[#fedb00]"
            }`}
            title="Rejimni almashtirish: Voice Mode yoki Default Mode"
          >
            <span>{gameMode === "voice" ? "🎙️ Voice Mode" : "🎯 Default Mode"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModeModal(true)}
            className="btn out sm font-black py-1 px-2.5 text-xs sm:text-sm flex items-center gap-1 border-2 border-[#1a1a1a] bg-white shadow-[2px_2px_0_#1a1a1a]"
            title="O'yin rejimini tanlash"
          >
            <BilimIcon name="filter" size={14} />
            <span className="hidden sm:inline">Rejim</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (curSpeakRef.current) stopSpeak(curSpeakRef.current);
              setShowIntro(true);
            }}
            className="btn blue sm font-black py-1 px-3 text-xs sm:text-sm flex items-center gap-1.5"
            title="O'yin qo'llanmasini qayta ochish"
          >
            <BilimIcon name="quiz" size={15} />
            <span>Qo'llanma</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("reading")}
            className="btn gold sm font-black py-1 px-3 text-xs sm:text-sm flex items-center gap-1.5 shadow-[2px_2px_0_#1a1a1a]"
            title="To'liq Reading Mock Testga o'tish"
          >
            <span>Mock Test</span>
            <BilimIcon name="next" size={14} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="btn out sm font-black py-1 px-3 text-xs sm:text-sm hover:bg-[#ff9a90] flex items-center gap-1.5 shadow-[2px_2px_0_#1a1a1a]"
            title="Dashboardga qaytish"
          >
            <span>Chiqish</span>
            <BilimIcon name="close" size={13} />
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE: FITS SCREEN PERFECTLY WITH NO SCROLLBAR */}
      {evidenceModeGap !== null && (
        <div className="fixed inset-0 z-10 bg-black/15 pointer-events-none transition-opacity duration-200" />
      )}
      <main className="flex-1 min-h-0 overflow-hidden w-full max-w-[1780px] mx-auto px-4 sm:px-6 xl:px-10 py-3 lg:py-4 flex flex-col lg:flex-row gap-4 xl:gap-6 items-stretch justify-center relative z-20">
        {/* LEFT / MIDDLE: LARGE READING PASSAGE CONTAINER */}
        <div
          className={`flex-1 min-w-0 h-full max-h-full flex flex-col justify-between overflow-hidden ${
            gameStarted ? "anim-paper-passage" : "opacity-0"
          }`}
        >
          <div
            className={`paper-box bg-[#FFFDF5] border-[3.5px] border-[#000000] rounded-xl shadow-[6px_6px_0px_#000000] p-4 sm:p-6 md:p-8 flex flex-col justify-between h-full max-h-full overflow-hidden transition-all ${
              evidenceModeGap !== null
                ? "ring-4 ring-[#0284c7] shadow-[8px_8px_0px_#000000]"
                : ""
            }`}
          >
            {/* Header Bar */}
            <div className="passage-hero flex-shrink-0 flex items-center justify-between gap-3 pb-3 mb-2 border-b-[2.5px] border-dashed border-[#000000]/25 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="badge bg font-black text-xs sm:text-sm px-3 py-1 flex items-center gap-1.5 border-2 border-[#000000] bg-[#A7F3D0] shadow-[2px_2px_0px_#000000]">
                  <BilimIcon name="book" size={16} />
                  <span>Asosiy Matn</span>
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#000000] m-0 tracking-tight">
                  The Mystery of Mars
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <span className="badge by font-black text-xs sm:text-sm px-3 py-1 flex items-center gap-1.5 border-2 border-[#000000] bg-[#FFE600] shadow-[2px_2px_0px_#000000]">
                  <BilimIcon name="pencil" size={14} />
                  <span>Bo'sh joylarni to'ldiring (1–6)</span>
                </span>
                <span className="badge bg font-black text-xs px-2.5 py-1 border-2 border-[#000000] bg-white shadow-[2px_2px_0px_#000000]">
                  {answeredCount}/6 yozildi
                </span>
              </div>
            </div>

            {/* X-Ray Evidence Challenge Notification Banner / Verification Modal */}
            {evidenceModeGap !== null && (
              <div
                className={`flex-shrink-0 mb-3 border-[3px] border-[#000000] rounded-xl p-3 sm:p-4 shadow-[5px_5px_0px_#000000] flex flex-col gap-2 animate-scale-in ${
                  gameMode === "voice" ? "bg-[#dcfce7]" : "bg-[#A3E7FC]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-white border-2 border-[#000000] shadow-[2px_2px_0px_#000000] ${
                        gameMode === "voice" ? "bg-[#16a34a]" : "bg-[#0284c7]"
                      }`}
                    >
                      <BilimIcon name={gameMode === "voice" ? "mic" : "target"} size={20} />
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-[#000000] uppercase tracking-wide m-0 flex items-center gap-2">
                        <span>
                          {gameMode === "voice"
                            ? `🎙️ OVOZLI ISBOTLASH (VOICE PROOF) · ${evidenceModeGap}-SAVOL`
                            : `ISBOTLASH SINOVI (PROOF) · ${evidenceModeGap}-SAVOL`}
                        </span>
                        {gameMode === "voice" && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FFE600] border border-[#000000]">
                            Azure Speech AI
                          </span>
                        )}
                      </h4>
                      <p className="text-xs font-bold text-[#1f2937] leading-snug m-0 mt-0.5">
                        {gameMode === "voice" ? (
                          <>
                            Siz &ldquo;<strong>{userAnswers[evidenceModeGap]}</strong>&rdquo; deb to'g'ri topdingiz! Endi matndan bunga ishora qiluvchi gapni <strong>ovoz chiqarib ayting</strong>! (Matn belgilanmaydi — gapirib isbotlang)
                          </>
                        ) : (
                          <>
                            Siz &ldquo;<strong>{userAnswers[evidenceModeGap]}</strong>&rdquo; deb to'g'ri yozdingiz! Endi matndan aynan shu javobga dalil bo'lgan gapni bosing.
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {gameMode === "voice" && (
                      <button
                        type="button"
                        onClick={() => startAzureVoiceRecognition(evidenceModeGap)}
                        className="btn sm font-black py-1 px-2.5 text-xs bg-white hover:bg-[#FFE600] border-2 border-[#000000] rounded-lg shadow-[2px_2px_0px_#000000] flex items-center gap-1 cursor-pointer"
                        title="Mikrofonni qayta ishga tushirish"
                      >
                        <BilimIcon name="mic" size={13} />
                        <span>Qayta eshitish</span>
                      </button>
                    )}
                    <span className="text-xs font-black px-3 py-1 bg-[#FFE600] text-[#000000] border-2 border-[#000000] rounded-lg shadow-[2px_2px_0px_#000000] flex items-center gap-1.5">
                      <BilimIcon name="clock" size={14} />
                      <span>15 soniya</span>
                    </span>
                  </div>
                </div>

                {/* Azure Speech Diagnostics Card in Voice Mode */}
                {gameMode === "voice" && (
                  <div className="mt-1 p-2.5 bg-[#FFFDF5] border-2 border-[#000000] rounded-lg shadow-[3px_3px_0px_#000000] flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-black">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block w-2.5 h-2.5 rounded-full ${
                            voiceListening ? "bg-[#16a34a] animate-ping" : "bg-gray-400"
                          }`}
                        />
                        <span className="text-[#1a1a1a]">
                          {voiceListening ? "Mikrofon eshitmoqda (Speak now!)..." : "Mikrofon tayyor"}
                        </span>
                      </div>

                      {voicePronResult && (
                        <div className="flex items-center gap-2 flex-wrap text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-[#edfbd8] border border-[#2e7d32] text-[#2e7d32]">
                            🎯 Talaffuz: <strong>{voicePronResult.pronScore}%</strong>
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#e0f2fe] border border-[#0284c7] text-[#0284c7]">
                            ⚡ Ravonlik: <strong>{voicePronResult.fluencyScore}%</strong>
                          </span>
                          {voicePronResult.prosodyScore != null && (
                            <span className="px-2 py-0.5 rounded bg-[#fef3c7] border border-[#d97706] text-[#d97706]">
                              🎶 Aksent: <strong>{voicePronResult.prosodyScore}%</strong>
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded bg-[#f3e8ff] border border-[#9333ea] text-[#9333ea]">
                            🔤 Aniqlik: <strong>{voicePronResult.accuracyScore}%</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Live transcription & words */}
                    <div className="text-xs sm:text-sm font-bold text-[#1f2937] italic bg-white p-2 rounded border border-[#000000]/20 flex flex-wrap gap-1.5 items-center">
                      <span>🗣️ Aytilgan gap:</span>
                      {voicePronResult && voicePronResult.words && voicePronResult.words.length > 0 ? (
                        voicePronResult.words.map((w, idx) => (
                          <span
                            key={idx}
                            className={`px-1.5 py-0.5 rounded font-black text-xs border ${
                              w.accuracyScore >= 80
                                ? "bg-[#dcfce7] text-[#166534] border-[#16a34a]"
                                : w.accuracyScore >= 50
                                ? "bg-[#fef9c3] text-[#854d0e] border-[#ca8a04]"
                                : "bg-[#fee2e2] text-[#991b1b] border-[#dc2626]"
                            }`}
                            title={`Aniqlik: ${w.accuracyScore}% ${
                              w.errorType && w.errorType !== "None" ? `(${w.errorType})` : ""
                            }`}
                          >
                            {w.word}
                          </span>
                        ))
                      ) : (
                        <span className="text-[#6b7280]">
                          {voiceLiveInterim || "Matndagi gapni ovoz chiqarib ayting..."}
                        </span>
                      )}
                    </div>

                    {/* Feedback hint for candidates if close or far */}
                    {voiceFeedbackText && (
                      <div
                        className={`text-xs font-black p-2 rounded border ${
                          voiceEvaluationStatus === "correct"
                            ? "bg-[#dcfce7] border-[#16a34a] text-[#166534]"
                            : voiceEvaluationStatus === "close"
                            ? "bg-[#fef9c3] border-[#ca8a04] text-[#854d0e]"
                            : "bg-[#fee2e2] border-[#dc2626] text-[#991b1b]"
                        }`}
                      >
                        {voiceFeedbackText.uz}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Passage Text with Interactive Sentence Evidence Targets */}
            <div className="passage-text flex-1 min-h-0 overflow-y-auto pr-2 text-base sm:text-[18px] md:text-[20px] leading-[3.0] font-extrabold text-[#1a1a1a] tracking-normal select-text">
              <p>
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(0)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""}`}
                >
                  Mars is the fourth planet from the Sun and is often called the Red Planet.
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(1)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[1] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 1 ? "sentence-flash" : ""}`}
                >
                  The {renderClozeSlot(1)} is covered in iron oxide, which gives it a reddish appearance.
                  {verifiedSentences[1] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 1 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(2)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[2] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 2 ? "sentence-flash" : ""}`}
                >
                  Scientists have been studying Mars for many years, hoping to find signs of {renderClozeSlot(2)}.
                  {verifiedSentences[2] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 2 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(3)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[3] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 3 ? "sentence-flash" : ""}`}
                >
                  Although no living creatures have been discovered yet, there is evidence that {renderClozeSlot(3)} once
                  flowed on the planet.
                  {verifiedSentences[3] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 3 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(4)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[4] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 4 ? "sentence-flash" : ""}`}
                >
                  Several rovers have been sent to explore the {renderClozeSlot(4)} and take photographs.
                  {verifiedSentences[4] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 4 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(5)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[5] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 5 ? "sentence-flash" : ""}`}
                >
                  In the future, humans might even build a {renderClozeSlot(5)} on Mars.
                  {verifiedSentences[5] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 5 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>{" "}
                <span
                  onClick={() => gameMode === "default" && handleEvidenceSentenceClick(6)}
                  className={`passage-sentence ${evidenceModeGap !== null && gameMode === "default" ? "evidence-target" : ""} ${
                    verifiedSentences[6] ? "sentence-verified" : ""
                  } ${flashingSentenceIdx === 6 ? "sentence-flash" : ""}`}
                >
                  However, surviving there will be difficult because the {renderClozeSlot(6)} is very thin and composed
                  mostly of carbon dioxide.
                  {verifiedSentences[6] && <span className="evidence-badge"><BilimIcon name="target" size={13} /> Isbotlandi!</span>}
                  {flashingSentenceIdx === 6 && <span className="evidence-badge-flash"><BilimIcon name="bolt" size={13} /> Isbot shu yerda!</span>}
                </span>
              </p>
            </div>

            {/* Passage Bottom Action Bar */}
            <div className="flex-shrink-0 pt-3 mt-2 border-t-[2.5px] border-dashed border-[#000000]/20 flex items-center justify-end flex-wrap gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const curGap = GAPS_DATA[activeGapIdx];
                    if (curGap) {
                      coachSay(`Here is a hint for Gap ${curGap.gapNum}: ${curGap.hint}`, curGap.hint);
                    }
                  }}
                  className="btn out sm font-black py-1.5 px-3 text-xs sm:text-sm flex items-center gap-1.5 border-2 border-[#000000] bg-white shadow-[2px_2px_0px_#000000] hover:bg-[#FFFDF5] cursor-pointer"
                >
                  <BilimIcon name="bulb" size={14} />
                  <span>Yordam</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (answeredCount === 6) {
                      const allOk = GAPS_DATA.every((g) => isGapCorrect(g.gapNum));
                      if (allOk) {
                        setIsGameCompleted(true);
                      } else {
                        coachSay(
                          "Some answers need a little revision. Take a closer look at the text!",
                          "Ayrim so'zlarni qayta ko'rib chiqing. Matnga yana bir bor diqqat qiling!"
                        );
                      }
                    } else {
                      coachSay(
                        `Please complete the active gap first. ${answeredCount} of 6 completed so far.`,
                        `Iltimos, avval aktiv bo'shliqni to'ldiring. Hozirgacha 6 tadan ${answeredCount} tasi to'ldirildi.`
                      );
                    }
                  }}
                  className="btn green sm font-black py-1.5 px-3.5 text-xs sm:text-sm flex items-center gap-1.5 border-2 border-[#000000] bg-[#A7F3D0] text-[#000000] shadow-[2.5px_2.5px_0px_#000000] cursor-pointer"
                >
                  <BilimIcon name="check" size={14} />
                  <span>Tekshirish</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: AI COACH + PROGRESS CARD (NO QAYTA ESHITISH BUTTON) */}
        <aside
          className={`w-full lg:w-[380px] xl:w-[410px] shrink-0 h-full max-h-full flex flex-col justify-between gap-3 overflow-hidden ${
            gameStarted ? "anim-paper-aside" : "opacity-0"
          }`}
        >
          {/* A. AVATAR COACH CARD */}
          <div
            ref={coachCardRef as any}
            className="coach-card p-3.5 sm:p-4 rounded-xl border-[3.5px] border-[#000000] bg-[#FFFDF5] shadow-[5px_5px_0px_#000000] flex flex-col items-center gap-2.5 shrink-0 transition-all"
          >
            {/* Top State Bar: Neutral Header */}
            <div className="w-full flex items-center justify-between gap-2 pb-1.5 border-b-2 border-dashed border-[#000000]/20">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#FFE600] border-2 border-[#000000] flex items-center justify-center shadow-[1.5px_1.5px_0px_#000000]">
                  <BilimIcon name="sparkles" size={14} />
                </span>
                <span className="text-xs sm:text-sm font-black text-[#000000]">
                  AI Assistant
                </span>
              </div>
            </div>

            {/* Coach Character Switcher Chips */}
            <div className="flex items-center gap-1.5 w-full justify-center">
              {CHARACTERS.map((char, idx) => (
                <button
                  key={char.n}
                  type="button"
                  onClick={() => {
                    setActiveCharIdx(idx);
                    coachSay(
                      `Hi! I am ${char.n}. Let's master this reading together!`,
                      `Salom! Men ${char.n}. Keling, bu matnni birgalikda o'rganamiz!`,
                      true
                    );
                  }}
                  className={`px-2.5 py-0.5 text-xs font-black rounded-lg border-2 transition-all cursor-pointer ${
                    activeCharIdx === idx
                      ? "bg-[#FFE600] text-black border-[#000000] shadow-[2px_2px_0px_#000000] scale-105"
                      : "bg-white border-[#000000]/40 text-[#4B5563] hover:border-[#000000]"
                  }`}
                >
                  {char.n}
                </button>
              ))}
            </div>

            {/* Avatar Character Stage (125px) */}
            <div
              className="ava-stage flex-shrink-0 flex items-center justify-center my-0.5"
              ref={avaMountRef}
              title={`${CHARACTERS[activeCharIdx].n} ustiga bosing: sakraydi va reaksiya beradi!`}
            />

            {/* Neo-Brutalist Karaoke Subtitle Paper Card */}
            <div className="w-full min-h-[72px] max-h-[120px] overflow-y-auto p-3 bg-[#FFFDF5] border-[3px] border-[#000000] rounded-xl shadow-[4px_4px_0px_#000000] flex flex-col justify-center">
              <p className="subt text-xs sm:text-[13.5px] font-extrabold text-[#000000] leading-relaxed m-0 flex flex-wrap gap-1.5 items-center">
                {currentSpeech.en.split(/\s+/).map((word, idx) => {
                  const isCurrent = idx === activeWordIdx;
                  const isPast = idx < activeWordIdx;
                  return (
                    <span
                      key={idx}
                      className={`inline-block px-1.5 py-0.5 rounded transition-all duration-150 ${
                        isCurrent
                          ? "bg-[#FFE600] text-[#000000] font-black border-[1.5px] border-[#000000] shadow-[2px_2px_0px_#000000] scale-105"
                          : isPast
                          ? "text-[#000000] font-bold"
                          : "text-[#374151] font-semibold opacity-70"
                      }`}
                    >
                      {word}
                    </span>
                  );
                })}
              </p>
              {currentSpeech.uz && (
                <p className="subt-uz text-[11.5px] font-bold text-[#4B5563] leading-snug mt-2 pt-2 border-t-[2px] border-dashed border-[#000000]/20 m-0">
                  {currentSpeech.uz}
                </p>
              )}
            </div>
            {/* Note: "Qayta eshitish" button is intentionally removed per user specification */}
          </div>

          {/* B. SAVOLLAR PROGRESSI CARD */}
          <div className="paper-box bg-[#FFFDF5] border-[3.5px] border-[#000000] rounded-xl shadow-[5px_5px_0px_#000000] p-3.5 sm:p-4 flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-dashed border-[#000000]/20">
              <div className="flex items-center gap-2">
                <BilimIcon name="bar" size={17} />
                <span className="text-xs sm:text-sm font-black text-[#000000]">Savollar progressi</span>
              </div>
              <span className="badge by font-black text-xs px-2.5 py-0.5 border-2 border-[#000000] bg-[#FFE600] shadow-[1.5px_1.5px_0px_#000000]">
                {answeredCount} / 6
              </span>
            </div>

            {/* Statement text */}
            <div>
              <div className="text-sm sm:text-base font-black text-[#000000] tracking-tight">
                {answeredCount === 0
                  ? "6 ta savoldan hech biriga hali yozmadingiz"
                  : `6 tadan ${answeredCount} tasiga yozdingiz`}
              </div>
              <div className="text-xs font-bold text-[#4B5563] mt-0.5">
                {answeredCount === 6
                  ? "Barcha 6 ta savolga javob yozildi!"
                  : "Bo'shliqlarga mos so'zlarni kiritishda davom eting."}
              </div>
            </div>

            {/* Neobrutalist Progress Bar */}
            <div className="w-full space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-xs font-black text-[#000000]">
                <span>To'ldirilish darajasi</span>
                <span className="font-mono text-xs">{progressPct}%</span>
              </div>
              <div className="bar" style={{ height: 16 }}>
                <i
                  style={{
                    width: `${Math.max(answeredCount > 0 ? 8 : 0, progressPct)}%`,
                    background: "#b6ef88",
                  }}
                />
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* 3. GAME COMPLETED MODAL */}
      {isGameCompleted && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="paper-box max-w-md w-full p-6 sm:p-7 bg-[#fffef8] text-center space-y-4 rounded-3xl border-[4px] border-[#1a1a1a] shadow-[8px_8px_0_#1a1a1a] animate-scale-in">
            <div className="w-16 h-16 mx-auto bg-[#ffd84d] border-[3px] border-[#1a1a1a] rounded-full flex items-center justify-center shadow-[4px_4px_0_#1a1a1a]">
              <BilimIcon name="trophy" size={36} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1a1a1a] tracking-tight">
              Ajoyib natija!
            </h2>
            <p className="text-sm font-extrabold text-[var(--paper-mut,#706f64)]">
              Siz "The Mystery of Mars" bo'yicha barcha 6 ta savolga to'liq javob berdingiz!
            </p>

            <div className="p-3 bg-[var(--paper)] border-[2.5px] border-[#1a1a1a] rounded-2xl">
              <div className="text-xs font-black text-[var(--paper-mut,#706f64)] uppercase">Holat</div>
              <div className="text-2xl font-black text-[#2e7d32]">100% To'g'ri</div>
            </div>

            <div className="flex gap-2.5 justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setUserAnswers({});
                  setIsGameCompleted(false);
                  coachSay(GAPS_DATA[0].coachSpeech.initial.en, GAPS_DATA[0].coachSpeech.initial.uz, true);
                }}
                className="btn out sm font-black text-xs py-2 px-4 shadow-[2px_2px_0_#1a1a1a]"
              >
                Qaytadan ishlash
              </button>
              <button
                type="button"
                onClick={() => onNavigate("reading")}
                className="btn gold sm font-black text-xs py-2 px-4 shadow-[2px_2px_0_#1a1a1a]"
              >
                Mock Testga o'tish →
              </button>
              <button
                type="button"
                onClick={() => onNavigate("dashboard")}
                className="btn green sm font-black text-xs py-2 px-4 shadow-[2px_2px_0_#1a1a1a]"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. TOAST NOTIFICATIONS */}
      {toastMessage && (
        <div id="toasts" aria-live="polite">
          <div className="toast font-black flex items-center gap-2">
            <BilimIcon name="check" size={16} />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* 5. ELEVENLABS API KEY MODAL */}
      {showVoiceKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="paper-box max-w-md w-full p-6 sm:p-7 bg-[#fffef8] space-y-4 rounded-3xl border-[4px] border-[#1a1a1a] shadow-[8px_8px_0_#1a1a1a] animate-scale-in text-left">
            <div className="flex items-center justify-between pb-2 border-b-2 border-dashed border-[#1a1a1a]/20">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#d9c3ff] border-2 border-[#1a1a1a] flex items-center justify-center shadow-[1.5px_1.5px_0_#1a1a1a]">
                  <BilimIcon name="sparkles" size={16} />
                </span>
                <h3 className="text-lg font-black text-[#1a1a1a] m-0">ElevenLabs Ultra HD Voice</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVoiceKeyModal(false)}
                className="w-7 h-7 rounded-lg border-2 border-[#1a1a1a] bg-[#ff9a90] font-black text-xs flex items-center justify-center cursor-pointer shadow-[1px_1px_0_#1a1a1a]"
              >
                ✕
              </button>
            </div>

            <p className="text-xs font-bold text-[var(--paper-mut,#706f64)] leading-relaxed m-0">
              ElevenLabs inson ovozidan farq qilmaydigan (hyper-realistic) jonli ovozni taqdim etadi. O'z ElevenLabs API kalitingizni (xi-api-key) kiriting:
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-[#1a1a1a]">ElevenLabs API Kaliti (xi-api-key):</label>
              <input
                type="password"
                value={inputKeyVal}
                onChange={(e) => setInputKeyVal(e.target.value)}
                placeholder="sk_..."
                className="w-full px-3 py-2 text-xs font-mono font-bold bg-[#fdfcf0] border-2 border-[#1a1a1a] rounded-xl shadow-[2px_2px_0_#1a1a1a] outline-none"
              />
              <p className="text-[11px] text-[var(--paper-mut,#706f64)] font-medium m-0">
                Kalit brauzeringiz xotirasida (localStorage) yoki <code className="font-mono bg-black/5 px-1 rounded">.env</code> faylida saqlanadi.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowVoiceKeyModal(false)}
                className="btn out sm font-black text-xs py-1.5 px-3 shadow-[1.5px_1.5px_0_#1a1a1a]"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={() => {
                  if (inputKeyVal.trim()) {
                    localStorage.setItem("cefr_elevenlabs_api_key", inputKeyVal.trim());
                    setElevenApiKey(inputKeyVal.trim());
                    setShowVoiceKeyModal(false);
                    showToast("✨ ElevenLabs ultra ovozi faollashtirildi!");
                    coachSay(
                      "Hi! ElevenLabs ultra-realistic voice is now activated!",
                      "Salom! ElevenLabs ultra-realistik ovozi muvaffaqiyatli yoqildi!",
                      true
                    );
                  }
                }}
                className="btn gold sm font-black text-xs py-1.5 px-4 shadow-[2px_2px_0_#1a1a1a]"
              >
                Saqlash va Yoqish ✨
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. GAME MODE SELECTOR MODAL (VOICE MODE vs DEFAULT MODE) */}
      {showModeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="paper-box max-w-xl w-full p-6 sm:p-8 bg-[#fffef8] space-y-5 rounded-3xl border-[4px] border-[#1a1a1a] shadow-[8px_8px_0_#1a1a1a] animate-scale-in text-left">
            <div className="flex items-center justify-between pb-3 border-b-2 border-dashed border-[#1a1a1a]/25">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#FFE600] border-2 border-[#1a1a1a] flex items-center justify-center shadow-[2px_2px_0_#1a1a1a]">
                  <BilimIcon name="filter" size={18} />
                </span>
                <div>
                  <h3 className="text-xl font-black text-[#1a1a1a] m-0">O'yin Rejimini Tanlang</h3>
                  <p className="text-xs font-bold text-[var(--paper-mut,#706f64)] m-0">
                    X-Ray Reading va Speaking mashg'uloti uchun qulay uslubni tanlang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModeModal(false)}
                className="w-8 h-8 rounded-lg border-2 border-[#1a1a1a] bg-[#ff9a90] font-black text-xs flex items-center justify-center cursor-pointer shadow-[1.5px_1.5px_0_#1a1a1a] hover:bg-[#ff7b6e]"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Option 1: Voice Mode */}
              <div
                onClick={() => {
                  setGameMode("voice");
                  try {
                    localStorage.setItem("cefr_xray_mode", "voice");
                  } catch {}
                  setShowModeModal(false);
                  showToast("🎙️ Ovozli rejim (Voice Mode) tanlandi!");
                }}
                className={`p-5 rounded-2xl border-[3.5px] cursor-pointer transition-all flex flex-col justify-between gap-4 ${
                  gameMode === "voice"
                    ? "border-[#16a34a] bg-[#f0fdf4] shadow-[5px_5px_0_#16a34a] scale-[1.02]"
                    : "border-[#1a1a1a] bg-white shadow-[4px_4px_0_#1a1a1a] hover:bg-[#f0fdf4]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="w-10 h-10 rounded-xl bg-[#b6ef88] border-2 border-[#1a1a1a] flex items-center justify-center shadow-[2px_2px_0_#1a1a1a] text-lg font-black">
                      🎙️
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FFE600] border border-[#1a1a1a]">
                      Tavsiya etiladi ✨
                    </span>
                  </div>
                  <h4 className="text-base font-black text-[#1a1a1a] m-0">Voice Mode (Ovozli)</h4>
                  <p className="text-xs font-bold text-[#374151] mt-1.5 leading-relaxed m-0">
                    Proofni ovoz orqali amalga oshirasiz. Matn highlight qilinmaydi — dalil bo'lgan gapni o'zingiz topib gapirasiz!
                  </p>
                  <div className="mt-3 text-[11px] font-bold text-[#15803d] bg-[#dcfce7] p-2 rounded-lg border border-[#86efac]">
                    ✦ Azure Speech orqali talaffuz, aksent, ravonlik va har bir harf tahlil qilinadi. Yaqin kelsangiz AI yo'l ko'rsatadi!
                  </div>
                </div>

                <button
                  type="button"
                  className="btn green sm font-black py-2 text-xs w-full shadow-[2px_2px_0_#1a1a1a]"
                >
                  Voice Modeni Tanlash 🎙️
                </button>
              </div>

              {/* Option 2: Default Mode */}
              <div
                onClick={() => {
                  setGameMode("default");
                  try {
                    localStorage.setItem("cefr_xray_mode", "default");
                  } catch {}
                  setShowModeModal(false);
                  showToast("🎯 Standart rejim (Default Mode) tanlandi!");
                }}
                className={`p-5 rounded-2xl border-[3.5px] cursor-pointer transition-all flex flex-col justify-between gap-4 ${
                  gameMode === "default"
                    ? "border-[#0284c7] bg-[#f0f9ff] shadow-[5px_5px_0_#0284c7] scale-[1.02]"
                    : "border-[#1a1a1a] bg-white shadow-[4px_4px_0_#1a1a1a] hover:bg-[#f0f9ff]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="w-10 h-10 rounded-xl bg-[#a8d9ff] border-2 border-[#1a1a1a] flex items-center justify-center shadow-[2px_2px_0_#1a1a1a] text-lg font-black">
                      🎯
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white border border-[#1a1a1a]">
                      Klassik
                    </span>
                  </div>
                  <h4 className="text-base font-black text-[#1a1a1a] m-0">Default Mode (Matndan)</h4>
                  <p className="text-xs font-bold text-[#374151] mt-1.5 leading-relaxed m-0">
                    Matndan bosish orqali isbotlash. Javobni yozgach, matndagi isbot jumlasi ustiga bosasiz (15 soniyalik muzlash bilan).
                  </p>
                  <div className="mt-3 text-[11px] font-bold text-[#0369a1] bg-[#e0f2fe] p-2 rounded-lg border border-[#7dd3fc]">
                    ✦ Klassik vizual x-ray trenajyori. Tezkor matn tahlili va diqqatni jamlash uchun qulay.
                  </div>
                </div>

                <button
                  type="button"
                  className="btn blue sm font-black py-2 text-xs w-full shadow-[2px_2px_0_#1a1a1a]"
                >
                  Standart Rejimni Tanlash 🎯
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. WEBGL 3D CRYSTALLINE EDGE FROST SHADER OVERLAY */}
      <EdgeFrostCanvas
        isActive={evidenceModeGap !== null}
        isSuccessMelt={evidenceMeltQuickly}
        onTimeout={handleEvidenceTimeout}
        targetGapNum={evidenceModeGap || undefined}
      />
    </div>
  );
}
