import React, { useState, useEffect, useRef } from "react";

interface UnifiedIntroOverlayProps {
  targetLogoId: string;
  onComplete: () => void;
}

// Stage 1 Morphing Shapes Sequence centered at (50, 49) inside MockSI organic blob
const MORPH_SHAPES = [
  // 0. Geometric Circle
  `<circle cx="50" cy="49" r="23" fill="#ffffff" stroke="#1a1a1a" stroke-width="3.5" />`,
  // 1. Rotated Cube / Diamond
  `<rect x="27" y="26" width="46" height="46" rx="10" transform="rotate(15 50 49)" fill="#ffffff" stroke="#1a1a1a" stroke-width="3.5" />`,
  // 2. Vector Triangle
  `<polygon points="50,22 76,71 24,71" fill="#ffffff" stroke="#1a1a1a" stroke-width="3.5" stroke-linejoin="round" />`,
  // 3. AI Lightning Spark
  `<polygon points="54,18 28,51 49,51 44,78 74,45 52,45" fill="#ffffff" stroke="#1a1a1a" stroke-width="3.5" stroke-linejoin="round" />`,
  // 4. Exact Authentic MockSI 4-Pointed Sparkle Star
  `<path d="M50 20 C50 37 38 49 20 49 C38 49 50 61 50 78 C50 61 62 49 80 49 C62 49 50 37 50 20 Z" fill="#ffffff" stroke="#1a1a1a" stroke-width="3" stroke-linejoin="round" />`,
];

export function UnifiedIntroOverlay({ targetLogoId, onComplete }: UnifiedIntroOverlayProps) {
  const [currentShapeIdx, setCurrentShapeIdx] = useState(0);
  const [badgeClass, setBadgeClass] = useState<string>("");
  const [innerTransform, setInnerTransform] = useState<string>("scale(1) rotate(0deg)");
  const [isTextRevealed, setIsTextRevealed] = useState(false);
  const [isOverlayVisible, setIsOverlayVisible] = useState(true);
  const [backdropColor, setBackdropColor] = useState("#FDFBF4");

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const lockupRef = useRef<HTMLDivElement | null>(null);
  const wordWrapRef = useRef<HTMLDivElement | null>(null);
  const morphContainerRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const timeouts: Array<ReturnType<typeof setTimeout>> = [];

    // =========================================================================
    // STAGE 1: MORPHING SEQUENCE (~440ms interval for clear, graceful pacing)
    // =========================================================================
    const stepInterval = 440;

    for (let i = 1; i < MORPH_SHAPES.length; i++) {
      // Step A: compress and rotate inner shape + pulse badge
      timeouts.push(
        setTimeout(() => {
          setInnerTransform("scale(0.38) rotate(-35deg)");
          setBadgeClass("mockai-morph-pulse");

          // Step B: swap to new shape and expand
          timeouts.push(
            setTimeout(() => {
              setCurrentShapeIdx(i);
              setBadgeClass("");

              if (i === MORPH_SHAPES.length - 1) {
                // Final star settles proudly with slight pop
                setInnerTransform("scale(1.15) rotate(0deg)");
                setBadgeClass("mockai-morph-pop");

                timeouts.push(
                  setTimeout(() => {
                    setInnerTransform("scale(1) rotate(0deg)");
                    setBadgeClass("");
                  }, 200)
                );
              } else {
                setInnerTransform("scale(1.05) rotate(0deg)");
              }
            }, 130)
          );
        }, i * stepInterval)
      );
    }

    // =========================================================================
    // STAGE 2: TEXT REVEAL ("MockSI" slides and expands out)
    // =========================================================================
    const stage2StartTime = MORPH_SHAPES.length * stepInterval + 60; // ~1820ms
    timeouts.push(
      setTimeout(() => {
        setIsTextRevealed(true);
      }, stage2StartTime)
    );

    // =========================================================================
    // STAGE 3: FLIP FLIGHT TO NAVBAR TARGET (Starts after text fully expands)
    // =========================================================================
    const stage3StartTime = stage2StartTime + 900; // ~2720ms

    timeouts.push(
      setTimeout(() => {
        const lockup = lockupRef.current;
        const targetEl = document.getElementById(targetLogoId);

        if (!lockup || !targetEl) {
          // Fallback if target element not found
          setIsOverlayVisible(false);
          onComplete();
          return;
        }

        // Measure exact starting and target coordinates
        const startRect = lockup.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();

        const dx = targetRect.left - startRect.left;
        const dy = targetRect.top - startRect.top;
        const scale = targetRect.width / startRect.width;

        const flyDuration = 0.95; // 950ms smooth flight

        // Apply FLIP flight
        lockup.style.transition = `transform ${flyDuration}s cubic-bezier(0.76, 0, 0.24, 1)`;
        lockup.style.transform = `translate3d(${dx}px, ${dy}px, 0px) scale(${scale})`;

        // Fade backdrop background color to transparent
        setBackdropColor("rgba(253, 251, 244, 0)");

        // Seamless handoff when flight completes
        timeouts.push(
          setTimeout(() => {
            // Reveal real navbar target logo
            targetEl.style.opacity = "1";
            setIsOverlayVisible(false);
            onComplete();
          }, flyDuration * 1000 - 20)
        );
      }, stage3StartTime)
    );

    return () => {
      timeouts.forEach((t) => clearTimeout(t));
    };
  }, [targetLogoId, onComplete]);

  if (!isOverlayVisible) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center select-none overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: backdropColor }}
    >
      {/* Neo-brutalist subtle grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundSize: "36px 36px",
          backgroundImage:
            "linear-gradient(to right, rgba(26, 26, 26, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(26, 26, 26, 0.05) 1px, transparent 1px)",
        }}
      />

      {/* Center Unified Hero Lockup (transform-origin: 0 0 guarantees sub-pixel FLIP flight) */}
      <div
        ref={lockupRef}
        style={{ transformOrigin: "0 0" }}
        className="relative z-10 inline-flex items-center will-change-transform"
      >
        {/* 1. Authentic MockSI 3D Paper Blob Badge with Morphing Inner Shape */}
        <div
          style={{ width: "84px", height: "84px" }}
          className={`relative shrink-0 transition-transform duration-200 ${badgeClass}`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            className="w-full h-full overflow-visible"
          >
            {/* Paper-style 3D shadow offset */}
            <path
              d="M48 8 C76 6, 94 24, 94 48 C94 76, 76 94, 48 94 C20 94, 6 76, 6 48 C6 24, 20 10, 48 8 Z"
              transform="translate(4, 4)"
              fill="#1a1a1a"
              stroke="#1a1a1a"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Main bold organic paper blob */}
            <path
              d="M48 8 C76 6, 94 24, 94 48 C94 76, 76 94, 48 94 C20 94, 6 76, 6 48 C6 24, 20 10, 48 8 Z"
              fill="#ff5722"
              stroke="#1a1a1a"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            {/* Morphing Inner Shape */}
            <g
              ref={morphContainerRef}
              className="transition-transform duration-200"
              style={{
                transformOrigin: "50px 49px",
                transform: innerTransform,
              }}
              dangerouslySetInnerHTML={{ __html: MORPH_SHAPES[currentShapeIdx] }}
            />
          </svg>
        </div>

        {/* 2. Wordmark Wrapper ("MockSI" slides out gracefully) */}
        <div
          ref={wordWrapRef}
          className="overflow-hidden"
          style={{
            maxWidth: isTextRevealed ? "320px" : "0px",
            opacity: isTextRevealed ? 1 : 0,
            transform: isTextRevealed ? "translateX(0px)" : "translateX(-16px)",
            transition:
              "max-width 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease, transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)",
            display: "inline-flex",
            alignItems: "center",
            paddingLeft: isTextRevealed ? "16px" : "0px",
            paddingRight: "4px",
          }}
        >
          <span
            className="font-black tracking-tight leading-none text-[#1a1a1a] whitespace-nowrap"
            style={{
              fontFamily: 'ui-rounded, "Trebuchet MS", Arial, sans-serif',
              fontSize: "48px",
              letterSpacing: "-0.04em",
            }}
          >
            Mock<span style={{ color: "#ff5722" }}>SI</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default UnifiedIntroOverlay;
