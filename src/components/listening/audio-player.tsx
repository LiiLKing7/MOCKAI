import { useState, useRef, useEffect } from "react";
import { BilimIcon } from "@/components/ui/bilim-icon";

interface AudioPlayerProps {
  src: string;
  script?: string;
  variant?: "card" | "bar";
}

export function AudioPlayer({ src, script, variant = "card" }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const usingSpeechFallback = !src && Boolean(script?.trim());

  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [src, script]);

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (usingSpeechFallback) return;
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / (audio.duration || 1)) * 100);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(100);
    };

    const handleError = () => {
      console.warn("Audio file could not be loaded:", src);
      setIsPlaying(false);
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [src, usingSpeechFallback]);

  const togglePlay = () => {
    if (usingSpeechFallback && script && "speechSynthesis" in window) {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(script);
        utt.lang = "en-US";
        utt.rate = 0.96;
        utt.onend = () => {
          setIsPlaying(false);
          setProgress(100);
        };
        utt.onerror = () => setIsPlaying(false);
        setProgress(10);
        setIsPlaying(true);
        window.speechSynthesis.speak(utt);
      }
      return;
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.error("Audio playback failed:", error);
            setIsPlaying(false);
          });
        }
      }
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (time: number) => {
    if (!Number.isFinite(time) || time < 0) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const seekOnClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!usingSpeechFallback && audioRef.current && duration) {
      const rect = e.currentTarget.getBoundingClientRect();
      const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      audioRef.current.currentTime = percent * duration;
    }
  };

  if (variant === "bar") {
    return (
      <div className="w-full flex items-center gap-4">
        {!usingSpeechFallback && <audio ref={audioRef} src={src} preload="metadata" />}

        <button
          type="button"
          onClick={togglePlay}
          className="shrink-0 bg-transparent border-0 p-0 cursor-pointer flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95"
          title={isPlaying ? "To'xtatish" : "Tinglash"}
        >
          <BilimIcon name={isPlaying ? "pause" : "play"} size={40} />
        </button>

        {/* Progress Bar */}
        <div
          className="paper-progress-bar flex-1 h-4 cursor-pointer"
          onClick={seekOnClick}
          title="Audioni o'tkazish"
        >
          <div className="paper-progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <span className="font-mono font-black text-base sm:text-lg text-[var(--paper-ink)] tabular-nums shrink-0">
          {usingSpeechFallback ? (isPlaying ? "Ijro etilmoqda" : "Tayyor") : `${formatTime(currentTime)} / ${formatTime(duration)}`}
        </span>
      </div>
    );
  }

  return (
    <div
      className="paper-box p-5 bg-[var(--paper-card)] flex flex-col gap-4 shadow-[5px_5px_0_var(--paper-ink)]"
      style={{ borderRadius: "var(--w1)" }}
    >
      {!usingSpeechFallback && <audio ref={audioRef} src={src} preload="metadata" />}

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={togglePlay}
          className="shrink-0 bg-transparent border-0 p-0 cursor-pointer flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95"
          title={isPlaying ? "To'xtatish" : "Tinglash"}
        >
          <BilimIcon name={isPlaying ? "pause" : "play"} size={44} />
        </button>

        <span className="font-mono font-black text-base sm:text-lg text-[var(--paper-ink)] tabular-nums">
          {usingSpeechFallback ? (isPlaying ? "Ijro etilmoqda" : "Tayyor") : `${formatTime(currentTime)} / ${formatTime(duration)}`}
        </span>
      </div>

      {/* Chunky Progress Bar */}
      <div className="paper-progress-bar w-full h-4 cursor-pointer" onClick={seekOnClick}>
        <div className="paper-progress-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
