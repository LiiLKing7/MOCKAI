import React from "react";

// =========================================================================
// HIGH-IMPACT NEO-BRUTALIST CUSTOM SVG HERO VISUALS
// Inspired by second.html, iconic.html, and kerak.html paper art style
// Thick 3.5px black strokes, vibrant flat fills, and hard offset drop shadows
// =========================================================================

/**
 * Reading Hero Graphic:
 * Stylized open book + magnifying glass with scanning crosshair & sparkles
 */
export function ReadingHeroVisual({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`select-none overflow-visible ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hard Offset Drop Shadow Layer */}
      <g transform="translate(4, 4)" opacity="0.95">
        <path
          d="M14 42 C32 36, 52 40, 58 44 L58 92 C52 87, 32 83, 14 89 Z"
          fill="#1a1a1a"
          stroke="#1a1a1a"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M58 44 C64 40, 84 36, 102 42 L102 89 C84 83, 64 87, 58 92 Z"
          fill="#1a1a1a"
          stroke="#1a1a1a"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="78" cy="46" r="23" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="4" />
        <path d="M95 63 L113 81" stroke="#1a1a1a" strokeWidth="9" strokeLinecap="round" />
      </g>

      {/* Floating Sparkle Stars */}
      <path
        d="M20 20 L23 28 L31 31 L23 34 L20 42 L17 34 L9 31 L17 28 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M102 16 L104 21 L109 23 L104 25 L102 30 L100 25 L95 23 L100 21 Z"
        fill="#ff5722"
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Open Book Left Page */}
      <path
        d="M14 42 C32 36, 52 40, 58 44 L58 92 C52 87, 32 83, 14 89 Z"
        fill="#fffef8"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M22 55 H48 M22 65 H44 M22 75 H46" stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />

      {/* Open Book Right Page */}
      <path
        d="M58 44 C64 40, 84 36, 102 42 L102 89 C84 83, 64 87, 58 92 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Bookmark Ribbon */}
      <path
        d="M54 44 V97 L58 93 L62 97 V44 Z"
        fill="#ff5722"
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Big Chunky Magnifying Glass */}
      <path d="M95 63 L113 81" stroke="#1a1a1a" strokeWidth="9" strokeLinecap="round" />
      <path d="M96 64 L110 78" stroke="#ff5722" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="78" cy="46" r="23" fill="#a8d9ff" stroke="#1a1a1a" strokeWidth="3.5" />
      {/* Glare */}
      <path
        d="M65 37 A 16 16 0 0 1 87 33"
        stroke="#ffffff"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Radar lines & target */}
      <path
        d="M78 32 V60 M64 46 H92"
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeDasharray="2 3"
        strokeLinecap="round"
        opacity="0.6"
      />
      <circle cx="78" cy="46" r="3" fill="#ff5722" stroke="#1a1a1a" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Listening Hero Graphic:
 * Retro DJ Headphones with pulsing dynamic equalizer bars & sound ripples
 */
export function ListeningHeroVisual({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`select-none overflow-visible ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hard Offset Drop Shadow Layer */}
      <g transform="translate(4, 4)" opacity="0.95">
        <path
          d="M26 62 C26 26, 94 26, 94 62"
          stroke="#1a1a1a"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
        />
        <rect x="14" y="52" width="22" height="36" rx="10" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="3.5" />
        <rect x="84" y="52" width="22" height="36" rx="10" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="3.5" />
      </g>

      {/* Floating Sparkles & Sound Waves */}
      <path
        d="M98 18 L100 24 L106 26 L100 28 L98 34 L96 28 L90 26 L96 24 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9 58 C5 66, 5 74, 9 82"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M111 58 C115 66, 115 74, 111 82"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Headband */}
      <path
        d="M26 62 C26 26, 94 26, 94 62"
        stroke="#1a1a1a"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M40 33 C50 28, 70 28, 80 33"
        stroke="#ffd84d"
        strokeWidth="5.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Center Equalizer Bars */}
      <rect x="42" y="66" width="6" height="18" rx="3" fill="#ff5722" stroke="#1a1a1a" strokeWidth="2.5" />
      <rect x="52" y="52" width="6" height="32" rx="3" fill="#ffd84d" stroke="#1a1a1a" strokeWidth="2.5" />
      <rect x="62" y="44" width="6" height="40" rx="3" fill="#b6ef88" stroke="#1a1a1a" strokeWidth="2.5" />
      <rect x="72" y="58" width="6" height="26" rx="3" fill="#fffef8" stroke="#1a1a1a" strokeWidth="2.5" />

      {/* Left Ear Cup */}
      <rect
        x="14"
        y="52"
        width="22"
        height="36"
        rx="10"
        fill="#b6ef88"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="22" y="60" width="6" height="20" rx="3" fill="#1a1a1a" />

      {/* Right Ear Cup */}
      <rect
        x="84"
        y="52"
        width="22"
        height="36"
        rx="10"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="92" y="60" width="6" height="20" rx="3" fill="#1a1a1a" />
    </svg>
  );
}

/**
 * Writing Hero Graphic:
 * Golden Fountain Pen with magical level-up badge & sparkle burst
 */
export function WritingHeroVisual({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`select-none overflow-visible ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hard Offset Drop Shadow Layer */}
      <g transform="translate(4, 4)" opacity="0.95">
        <path
          d="M80 14 L98 32 L48 82 L30 64 Z"
          fill="#1a1a1a"
          stroke="#1a1a1a"
          strokeWidth="3.5"
        />
        <path
          d="M48 82 L30 64 L22 72 L14 96 L38 88 Z"
          fill="#1a1a1a"
          stroke="#1a1a1a"
          strokeWidth="3.5"
        />
      </g>

      {/* Level Up Pill in Background */}
      <g transform="rotate(-6 30 35)">
        <rect
          x="10"
          y="22"
          width="44"
          height="22"
          rx="7"
          fill="#b6ef88"
          stroke="#1a1a1a"
          strokeWidth="3"
        />
        <text
          x="32"
          y="37"
          textAnchor="middle"
          fill="#1a1a1a"
          fontSize="11"
          fontWeight="900"
          fontFamily="ui-rounded, sans-serif"
        >
          C1 ⚡
        </text>
      </g>

      {/* Magic Stars */}
      <path
        d="M98 48 L100 54 L106 56 L100 58 L98 64 L96 58 L90 56 L96 54 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="2"
      />
      <path
        d="M20 78 L22 83 L27 85 L22 87 L20 92 L18 87 L13 85 L18 83 Z"
        fill="#a8d9ff"
        stroke="#1a1a1a"
        strokeWidth="2"
      />

      {/* Pen Body */}
      <path
        d="M80 14 L98 32 L48 82 L30 64 Z"
        fill="#ff5722"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M42 70 L90 22" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" />

      {/* Pen Grip */}
      <path
        d="M48 82 L30 64 L26 68 L44 86 Z"
        fill="#fffef8"
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Golden Metallic Nib */}
      <path
        d="M44 86 L26 68 L16 80 L12 98 L30 94 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="25" cy="85" r="2.5" fill="#1a1a1a" />
      <path d="M25 85 L14 96" stroke="#1a1a1a" strokeWidth="2.5" strokeLinecap="round" />

      <circle cx="8" cy="102" r="3" fill="#ff5722" stroke="#1a1a1a" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Speaking Hero Graphic:
 * Vintage stage/broadcast microphone with dynamic flame/speech soundwaves
 */
export function SpeakingHeroVisual({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`select-none overflow-visible ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Hard Offset Drop Shadow Layer */}
      <g transform="translate(4, 4)" opacity="0.95">
        <rect x="42" y="18" width="36" height="52" rx="18" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="3.5" />
        <path d="M30 46 C30 76, 90 76, 90 46" stroke="#1a1a1a" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M60 74 V96" stroke="#1a1a1a" strokeWidth="7" strokeLinecap="round" />
        <ellipse cx="60" cy="98" rx="28" ry="10" fill="#1a1a1a" stroke="#1a1a1a" strokeWidth="3.5" />
      </g>

      {/* Speech / Flame Sound Waves */}
      <path
        d="M18 36 C10 44, 10 56, 18 64"
        stroke="#ff5722"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M102 36 C110 44, 110 56, 102 64"
        stroke="#ff5722"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M24 18 L26 24 L32 26 L26 28 L24 34 L22 28 L16 26 L22 24 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="2"
      />
      <path
        d="M96 16 L98 22 L104 24 L98 26 L96 32 L94 26 L88 24 L94 22 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="2"
      />

      {/* Mic Stand */}
      <ellipse cx="60" cy="98" rx="28" ry="10" fill="#ffd84d" stroke="#1a1a1a" strokeWidth="3.5" />
      <path d="M60 74 V96" stroke="#1a1a1a" strokeWidth="7" strokeLinecap="round" />

      {/* U-Bracket */}
      <path
        d="M30 46 C30 76, 90 76, 90 46"
        stroke="#1a1a1a"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
      />

      {/* Capsule */}
      <rect
        x="42"
        y="18"
        width="36"
        height="52"
        rx="18"
        fill="#ff5722"
        stroke="#1a1a1a"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="48" y="24" width="6" height="40" rx="3" fill="#ffd84d" opacity="0.8" />
      <path d="M42 32 H78 M42 42 H78 M42 52 H78" stroke="#1a1a1a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Vocab Diamond Graphic:
 * Chunky Neo-Brutalist Diamond Gem
 */
export function VocabDiamondVisual({ className = "w-14 h-14" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`select-none overflow-visible ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Offset Shadow */}
      <path
        d="M18 14 H46 L58 28 L32 58 L6 28 Z"
        transform="translate(3, 3)"
        fill="#1a1a1a"
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Gem Body */}
      <path
        d="M18 14 H46 L58 28 L32 58 L6 28 Z"
        fill="#ffd84d"
        stroke="#1a1a1a"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Top Facet */}
      <path
        d="M18 14 L24 28 L40 28 L46 14"
        stroke="#1a1a1a"
        strokeWidth="2.5"
        fill="#fffef8"
        strokeLinejoin="round"
      />
      {/* Lower Facets */}
      <path
        d="M6 28 L24 28 L32 58 L40 28 L58 28"
        stroke="#1a1a1a"
        strokeWidth="2.5"
        fill="#ff5722"
        opacity="0.25"
        strokeLinejoin="round"
      />
      <path d="M24 28 L32 58 M40 28 L32 58" stroke="#1a1a1a" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
