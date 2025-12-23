import { useState, useCallback, useEffect, useMemo } from "react";
import { audioManager } from "../utils/audioManager";

// Overloads
export function useAudio(name: string): {
  play: () => void;
  pause: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
  setLoop: (v: boolean) => void;
  isPlaying: boolean;
  currentName: string | null;
  volume: number;
  loop: boolean;
};

export function useAudio(names: string[]): {
  play: (name: string) => void;
  pause: () => void;
  stop: () => void;
  setVolume: (v: number) => void;
  setLoop: (v: boolean) => void;
  isPlaying: boolean;
  currentName: string | null;
  volume: number;
  loop: boolean;
};

// Implementation
export function useAudio(names: string | string[]) {
  const allowedNames = useMemo(
    () => (Array.isArray(names) ? names : [names]),
    [names]
  );

  const [currentName, setCurrentName] = useState<string | null>(
    Array.isArray(names) ? null : names
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [loop, setLoop] = useState(false);

  // Sync volume + loop
  useEffect(() => {
    allowedNames.forEach((n) => {
      const a = audioManager.get(n);
      if (a) {
        a.volume = volume;
        a.loop = loop;
      }
    });
  }, [allowedNames, volume, loop]);

  const play = useCallback(
    (name?: string) => {
      const target = name ?? currentName;
      if (!target || !allowedNames.includes(target)) return;

      if (currentName && currentName !== target) {
        const prev = audioManager.get(currentName);
        if (prev) {
          prev.pause();
          prev.currentTime = 0;
        }
      }

      const audio = audioManager.get(target);
      if (!audio) return;

      const playPromise = audio.play();
      if (playPromise) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setCurrentName(target);
            audio.onended = () => {
              setIsPlaying(false);
              setCurrentName(Array.isArray(names) ? null : target);
            };
          })
          .catch(() => {
            setIsPlaying(false);
            setCurrentName(null);
          });
      }
    },
    [allowedNames, currentName, names]
  );

  const pause = useCallback(() => {
    if (currentName) {
      const audio = audioManager.get(currentName);
      if (audio) {
        audio.pause();
        setIsPlaying(false);
      }
    }
  }, [currentName]);

  const stop = useCallback(() => {
    if (currentName) {
      const audio = audioManager.get(currentName);
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
        setCurrentName(Array.isArray(names) ? null : currentName);
      }
    }
  }, [currentName, names]);

  const updateVolume = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      allowedNames.forEach((n) => {
        const a = audioManager.get(n);
        if (a) a.volume = clamped;
      });
      setVolume(clamped);
    },
    [allowedNames]
  );

  const updateLoop = useCallback(
    (v: boolean) => {
      allowedNames.forEach((n) => {
        const a = audioManager.get(n);
        if (a) a.loop = v;
      });
      setLoop(v);
    },
    [allowedNames]
  );

  return {
    play,
    pause,
    stop,
    setVolume: updateVolume,
    setLoop: updateLoop,
    isPlaying,
    currentName,
    volume,
    loop,
  };
}
