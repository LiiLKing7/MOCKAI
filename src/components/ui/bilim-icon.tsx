import React from "react";

// Icon definition palette
const COLOR_MAP: Record<string, string> = {
  w: "#fffef8",
  r: "#ff8f85",
  y: "#ffd84d",
  g: "#b6ef88",
  b: "#a8d9ff",
  p: "#d9c3ff",
  o: "#ff5722",
  k: "#1a1a1a",
  n: "#d6d1c0",
};

export const ICON_DEFINITIONS: Record<string, { name: string; colors: string; svg: string }> = {
  book: {
    name: "Darslar",
    colors: "bw",
    svg: `<path class="a" d="M4 12c7-2 14-1 20 3 6-4 13-5 20-3v26c-7-2-14-1-20 3-6-4-13-5-20-3z"/><path class="b" d="M8 15c6-1 12 0 16 3 4-3 10-4 16-3v20c-6-1-12 0-16 3-4-3-10-4-16-3z"/><path class="d" d="M24 18v20"/>`,
  },
  clock: {
    name: "Vaqt",
    colors: "bw",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><circle class="b" cx="24" cy="24" r="13.5"/><path class="d" d="M24 15v10l7 4"/>`,
  },
  check: {
    name: "Tayyor",
    colors: "g",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="l" d="M14 25l7 7 13-15"/>`,
  },
  close: {
    name: "Yopish",
    colors: "r",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="l" d="M16 16l16 16M32 16L16 32"/>`,
  },
  next: {
    name: "Keyingi",
    colors: "b",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="l" d="M14 24h19M25 15l9 9-9 9"/>`,
  },
  back: {
    name: "Orqaga",
    colors: "b",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="l" d="M34 24H15M23 15l-9 9 9 9"/>`,
  },
  trophy: {
    name: "Kubok",
    colors: "yo",
    svg: `<path class="d" d="M14 11H7c0 7 3 11 8 12M34 11h7c0 7-3 11-8 12"/><path class="a" d="M12 6h24v13c0 7-5 12-12 12S12 26 12 19z"/><rect class="b" x="20" y="30" width="8" height="7"/><rect class="b" x="13" y="36" width="22" height="7" rx="3"/><path class="l" d="M18 12v7"/>`,
  },
  podium: {
    name: "Reyting",
    colors: "ybo",
    svg: `<rect class="b" x="4" y="22" width="13" height="21" rx="3"/><rect class="a" x="17" y="11" width="14" height="32" rx="3"/><rect class="c" x="31" y="28" width="13" height="15" rx="3"/><path class="l" d="M21 19l3-3v12"/>`,
  },
  star: {
    name: "Yulduz",
    colors: "y",
    svg: `<path class="a q" transform="translate(24 24) scale(.88) translate(-24 -24)" d="M24 4l6.3 13.3 14.2 2-10.2 9.9 2.4 14.1L24 36.7 11.3 43.3l2.4-14.1L3.5 19.3l14.2-2z"/>`,
  },
  bulb: {
    name: "Maslahat",
    colors: "yn",
    svg: `<path class="a" d="M24 4c-8.5 0-15 6.5-15 14 0 5 3 8 5.5 11V34h19v-5c2.5-3 5.5-6 5.5-11 0-7.5-6.5-14-15-14z"/><rect class="b" x="17" y="37" width="14" height="6" rx="3"/><path class="l" d="M16 18c1-4 4-7 8-7"/>`,
  },
  pencil: {
    name: "Yozish",
    colors: "ywr",
    svg: `<g transform="rotate(45 24 24)"><rect class="a" x="18" y="3" width="12" height="30"/><path class="b" d="M18 33h12l-6 12z"/><rect class="c" x="18" y="3" width="12" height="7" rx="2"/><path class="g" d="M22.5 41.5 24 45l1.5-3.5z"/></g>`,
  },
  quiz: {
    name: "Savol",
    colors: "p",
    svg: `<path class="a" d="M8 6h32a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H27l-9 8v-8H8a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z"/><path class="l" d="M19 16c0-3 2-5 5-5s5 2 5 5c0 4-5 4-5 7"/><circle class="dt" cx="24" cy="29" r="2"/>`,
  },
  target: {
    name: "Maqsad",
    colors: "rw",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><circle class="b" cx="24" cy="24" r="12.5"/><circle class="a" cx="24" cy="24" r="6"/><path class="d" d="M24 24L38 10M32 9l1 7 7 1"/>`,
  },
  home: {
    name: "Bosh sahifa",
    colors: "yro",
    svg: `<path class="a" d="M9 23v16a3 3 0 0 0 3 3h24a3 3 0 0 0 3-3V23L24 11z"/><path class="b q" d="M5 26 24 8l19 18-3 3L24 14 8 29z"/><rect class="c" x="19" y="29" width="10" height="13" rx="3"/>`,
  },
  user: {
    name: "Profil",
    colors: "b",
    svg: `<circle class="a" cx="24" cy="15" r="10"/><path class="a" d="M6 43c0-10 8-17 18-17s18 7 18 17z"/>`,
  },
  flame: {
    name: "Seriya",
    colors: "oy",
    svg: `<path class="a" d="M24 3c1 8 10 12 10 23 0 8-4 15-10 15s-10-7-10-15c0-4 2-7 3-10 1 3 3 5 5 5 0-6-1-11 2-18z"/><path class="b" d="M24 24c3 4 6 6 6 10.5 0 3.5-2.5 5-6 5s-6-1.5-6-5c0-3 2-5 3-7 1 1 2 2 3 2z"/>`,
  },
  flag: {
    name: "Bayroq",
    colors: "gwn",
    svg: `<rect class="c" x="9" y="5" width="6" height="38" rx="3"/><path class="a" d="M15 8c8-4 12 4 20 0 3-1 5-1 7 0v18c-2-1-4-1-7 0-8 4-12-4-20 0z"/>`,
  },
  cap: {
    name: "Ta'lim",
    colors: "bw",
    svg: `<path class="a q" d="M24 7 3 17.5 24 28l21-10.5z"/><path class="b" d="M11 24v9c0 3.5 6 7 13 7s13-3.5 13-7v-9l-13 6z"/><path class="d" d="M43 20v13"/>`,
  },
  eye: {
    name: "Ko'z",
    colors: "bw",
    svg: `<path class="a" d="M3 24C8 15 15 11 24 11s16 4 21 13c-5 9-12 13-21 13S8 33 3 24z"/><circle class="b" cx="24" cy="24" r="9"/><circle class="g" cx="24" cy="24" r="4"/><circle class="dt" cx="21.5" cy="21.5" r="1.8"/>`,
  },
  search: {
    name: "Qidiruv",
    colors: "bw",
    svg: `<rect class="a" x="29" y="25" width="19" height="9" rx="4.5" transform="rotate(45 29 29)"/><circle class="a" cx="20" cy="20" r="15"/><circle class="b" cx="20" cy="20" r="9.5"/>`,
  },
  shield: {
    name: "Himoya",
    colors: "b",
    svg: `<path class="a q" d="M24 4l16 6v12c0 10-7 17-16 22C15 39 8 32 8 22V10z"/><path class="l" d="M16 24l6 6 11-12"/>`,
  },
  bolt: {
    name: "XP",
    colors: "y",
    svg: `<path class="a q" d="M28 4 10 27h12l-4 17 20-25H26z"/>`,
  },
  gem: {
    name: "Olmos",
    colors: "bw",
    svg: `<path class="a q" d="M14 8h20l9 11-19 22L5 19z"/><path class="b" style="opacity:.5" d="M14 8h20l9 11H5z"/><path class="l" d="M19 19l5 20 5-20"/>`,
  },
  crown: {
    name: "Toj",
    colors: "yo",
    svg: `<path class="a q" d="M6 15l9 9 9-14 9 14 9-9-4 22H10z"/><rect class="b" x="10" y="35" width="28" height="7" rx="3"/>`,
  },
  bar: {
    name: "Ustunli",
    colors: "bgo",
    svg: `<rect class="a" x="6" y="26" width="10" height="17" rx="3"/><rect class="b" x="19" y="15" width="10" height="28" rx="3"/><rect class="c" x="32" y="5" width="10" height="38" rx="3"/>`,
  },
  headphones: {
    name: "Quloqchin",
    colors: "b",
    svg: `<path class="d" style="stroke-width:5px" d="M10.5 30v-6a13.5 13.5 0 0 1 27 0v6"/><rect class="a" x="4.5" y="26" width="11" height="16" rx="5"/><rect class="a" x="32.5" y="26" width="11" height="16" rx="5"/>`,
  },
  mic: {
    name: "Mikrofon",
    colors: "r",
    svg: `<path class="d" d="M9 22c0 8 6 14 15 14s15-6 15-14M24 36v7M17 43h14"/><rect class="a" x="16" y="4" width="16" height="28" rx="8"/><path class="l" d="M21 12h6M21 19h6"/>`,
  },
  sparkles: {
    name: "AI tahlil",
    colors: "yo",
    svg: `<path class="a" d="M22 5c1.5 9 5.5 13 14 14.5-8.5 1.5-12.5 5.5-14 14.5-1.5-9-5.5-13-14-14.5C16.5 18 20.5 14 22 5z"/><path class="b" d="M37 27c.7 4.5 2.5 6.5 7 7.2-4.5.7-6.3 2.7-7 7.2-.7-4.5-2.5-6.5-7-7.2 4.5-.7 6.3-2.7 7-7.2z"/><path class="b" d="M9 31c.5 3 1.8 4.3 4.8 4.8-3 .5-4.3 1.8-4.8 4.8-.5-3-1.8-4.3-4.8-4.8 3-.5 4.3-1.8 4.8-4.8z"/>`,
  },
  waveform: {
    name: "To'lqin",
    colors: "obp",
    svg: `<rect class="a" x="4" y="19" width="6" height="10" rx="3"/><rect class="b" x="13" y="11" width="6" height="26" rx="3"/><rect class="c" x="22" y="4" width="6" height="40" rx="3"/><rect class="b" x="31" y="13" width="6" height="22" rx="3"/><rect class="a" x="40" y="19" width="6" height="10" rx="3"/>`,
  },
  filetext: {
    name: "Hujjat",
    colors: "wy",
    svg: `<path class="a" d="M10 4h19l11 11v26a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><path class="b" d="M29 4v8a3 3 0 0 0 3 3h8z"/><path class="l" d="M14 25h20M14 32h20M14 39h11"/>`,
  },
  spellcheck: {
    name: "Imlo",
    colors: "gw",
    svg: `<rect class="b" x="4" y="6" width="40" height="30" rx="8"/><path class="l" d="M11 28l5-13 5 13M13 23h6M26 15v13M26 15h6a3.5 3.5 0 0 1 0 7h-6M26 22h7a3.5 3.5 0 0 1 0 7h-7"/><circle class="a" cx="35" cy="37" r="9"/><path class="l" d="M30.5 37l3.5 3.5 6-7.5"/>`,
  },
  translate: {
    name: "Tarjima",
    colors: "bw",
    svg: `<path class="a" d="M7 5h20a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H16l-6 5v-5H7a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z"/><path class="l" d="M10 21l5.5-12L21 21M12 17h7"/><path class="b" d="M21 20h20a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-3v5l-6-5H21a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4z"/><path class="l" d="M24 28h14M31 26v2M26 38c4-2 7-5 8-10M27 30c1 4 4 7 8 8"/>`,
  },
  play: {
    name: "Boshlash",
    colors: "g",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="dt" style="stroke-width:4px" d="M19 14.5 35 24 19 33.5z"/>`,
  },
  pause: {
    name: "Pauza",
    colors: "y",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><rect class="dt" x="16" y="15" width="5.5" height="18" rx="2"/><rect class="dt" x="26.5" y="15" width="5.5" height="18" rx="2"/>`,
  },
  mockai: {
    name: "MockSI logo",
    colors: "ow",
    svg: `<path class="a" d="M24 4c8.5 0 17 5.5 17 15.5 0 5.5-3.5 8.5-1.5 14C37 40 31 44 23.5 44 13 44 5 37 5 26 5 13 12 4 24 4z"/><path class="b" d="M24 12c1 7 4 10 11 12-7 2-10 5-11 12-1-7-4-10-11-12 7-2 10-5 11-12z"/>`,
  },
  filter: {
    name: "Filtr",
    colors: "ypb",
    svg: `<path class="d" d="M6 13h36M6 24h36M6 35h36"/><circle class="a" cx="17" cy="13" r="5.5"/><circle class="b" cx="32" cy="24" r="5.5"/><circle class="c" cx="21" cy="35" r="5.5"/>`,
  },
  trend: {
    name: "O'sish",
    colors: "g",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><path class="l" d="M12 31l8-8 6 6 10-12M29 16h8v8"/>`,
  },
  volume: {
    name: "Ovoz",
    colors: "b",
    svg: `<path class="a q" d="M6 18h8l10-9v30l-10-9H6z"/><path class="d" d="M31 17c3 4 3 10 0 14M37 12c6 7 6 17 0 24"/>`,
  },
  mute: {
    name: "Ovozsiz",
    colors: "n",
    svg: `<path class="a q" d="M5 18h8l10-9v30l-10-9H5z"/><path class="d" d="M30 18l12 12M42 18L30 30"/>`,
  },
  stop: {
    name: "To'xtatish",
    colors: "r",
    svg: `<circle class="a" cx="24" cy="24" r="19"/><rect class="dt" style="stroke-width:3px" x="16.5" y="16.5" width="15" height="15" rx="3"/>`,
  },
  lock: {
    name: "Qulf",
    colors: "y",
    svg: `<path class="d" d="M16 22v-6a8 8 0 0 1 16 0v6"/><rect class="a" x="9" y="21" width="30" height="22" rx="6"/><circle class="dt" cx="24" cy="30" r="3.2"/><path class="l" d="M24 31v5"/>`,
  },
  replay: {
    name: "Qaytadan",
    colors: "b",
    svg: `<path class="l" style="stroke-width:4px" d="M9 24a15 15 0 1 0 4.4-10.6L9 18"/><path class="l" style="stroke-width:4px" d="M9 7v11h11"/>`,
  },
  snow: {
    name: "Qor",
    colors: "b",
    svg: `<path class="l" d="M24 5v38M7.5 14.5l33 19M40.5 14.5l-33 19"/><path class="l" d="M19 9l5 5 5-5M19 39l5-5 5 5"/>`,
  },
  heart: {
    name: "Jon",
    colors: "r",
    svg: `<path class="a q" d="M24 41C10 31 5 24 5 16c0-6 4-10 9-10 4 0 8 2 10 6 2-4 6-6 10-6 5 0 9 4 9 10 0 8-5 15-19 25z"/><path class="l" d="M12 16c0-3 1-5 4-6"/>`,
  },
  puzzle: {
    name: "Mantiq",
    colors: "g",
    svg: `<path class="a" d="M6 16h10a5 5 0 1 1 10 0h10v9a5 5 0 1 1 0 10v9H6z"/><circle class="b" cx="17" cy="31" r="3"/>`,
  },
  pie: {
    name: "Doira",
    colors: "bo",
    svg: `<circle class="a" cx="22" cy="26" r="17"/><path class="b" d="M26 22V5A17 17 0 0 1 43 22z"/>`,
  },
  line: {
    name: "Chiziqli",
    colors: "b",
    svg: `<rect class="a" x="5" y="5" width="38" height="38" rx="10"/><path class="l" d="M11 33l9-10 7 6 11-14"/><circle class="dt" cx="11" cy="33" r="2.5"/><circle class="dt" cx="20" cy="23" r="2.5"/><circle class="dt" cx="27" cy="29" r="2.5"/><circle class="dt" cx="38" cy="15" r="2.5"/>`,
  },
};

export type BilimIconName = keyof typeof ICON_DEFINITIONS;

interface BilimIconProps {
  name: BilimIconName | string;
  size?: number | string;
  className?: string;
  overrideColors?: string;
}

export function BilimIcon({ name, size = 32, className = "", overrideColors }: BilimIconProps) {
  const def = ICON_DEFINITIONS[name] || ICON_DEFINITIONS["book"];
  const colorStr = overrideColors || def.colors;
  const chars = colorStr.split("");

  // Build paper style SVG parts:
  // Ink stroke: #1a1a1a, stroke width: 2.2px
  // Shadow offset: (2.5px, 2.5px) with ink fill
  const ink = "#1a1a1a";

  const renderSvgContent = (isShadow: boolean) => {
    return def.svg.replace(/class="([^"]+)"/g, (_, cl) => {
      const parts = cl.split(" ");
      const tag = parts[0];
      const idx = "abceh".indexOf(tag);

      if (idx >= 0) {
        const fill = isShadow ? ink : COLOR_MAP[chars[idx]] || COLOR_MAP.w;
        const strokeAttr = isShadow ? ` stroke="${ink}" stroke-width="2.2"` : ` stroke="${ink}" stroke-width="2.2"`;
        return `fill="${fill}"${strokeAttr} stroke-linejoin="round"`;
      }
      if (tag === "dt" || tag === "g") {
        return `fill="${ink}"`;
      }
      // 'l' or 'd' lines
      return `fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
    });
  };

  const shadowContent = renderSvgContent(true);
  const mainContent = renderSvgContent(false);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`inline-block shrink-0 select-none ${className}`}
      style={{ overflow: "visible" }}
      aria-hidden="true"
    >
      {/* Offset drop shadow layer */}
      <g transform="translate(2.5, 2.5)" opacity="0.9" dangerouslySetInnerHTML={{ __html: shadowContent }} />
      {/* Front colored layer */}
      <g dangerouslySetInnerHTML={{ __html: mainContent }} />
    </svg>
  );
}
