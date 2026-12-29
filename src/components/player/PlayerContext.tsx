import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";

export type Track = {
  id: string; // unique, e.g. `${packageId}-${index}`
  title: string;
  url: string;
  cover?: string;
  peaks?: number[];
};

type PlayerContextType = {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number; // 0 to 1, the slider position
  play: (track: Track) => void;
  toggle: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
};

const PlayerContext = createContext<PlayerContextType | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.min(Math.max(next, 0), 1);
    setVolumeState(clamped);
    try {
      window.localStorage.setItem("volume", String(clamped));
    } catch {
      // ignore
    }
  }, []);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("volume");
      if (saved !== null) {
        const v = parseFloat(saved);
        if (!Number.isNaN(v)) setVolume(Math.min(Math.max(v, 0), 1));
      }
    } catch {
      // storage can be blocked; the default volume is fine
    }
  }, [setVolume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume * volume;
  }, [volume]);

  const play = useCallback(
    (next: Track) => {
      const audio = audioRef.current;
      if (!audio) return;

      // Same track: act as play/pause toggle
      if (track?.id === next.id) {
        if (audio.paused) {
          audio.play().catch(console.error);
        } else {
          audio.pause();
        }
        return;
      }

      setTrack(next);
      setCurrentTime(0);
      audio.src = next.url;
      audio.play().catch(console.error);
    },
    [track],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (audio.paused) {
      audio.play().catch(console.error);
    } else {
      audio.pause();
    }
  }, [track]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) audioRef.current.currentTime = time;
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        track,
        isPlaying,
        currentTime,
        duration,
        volume,
        play,
        toggle,
        seek,
        setVolume,
      }}
    >
      {children}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />
    </PlayerContext.Provider>
  );
}
