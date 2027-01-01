import { useEffect, useRef } from "react";
import { usePlayer } from "@/lib/player-store";
import { useRoomSyncStore } from "@/lib/room-sync-store";
import { updateRoomPlaybackState } from "@/lib/services/harmony-rooms";

const DRIFT_THRESHOLD_SEC = 0.15; // 150ms drift correction threshold

// Global audio engine: single <audio> element synced with Zustand + Media Session API
// + keyboard shortcuts + sleep timer + Harmony Room <150ms drift correction.
export function PlayerEngine() {
  const ref = useRef<HTMLAudioElement | null>(null);
  const applyingRemoteRef = useRef(false);
  const lastTrackIdRef = useRef<string | null>(null);
  const lastPlayingRef = useRef<boolean>(false);

  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const playing = usePlayer((s) => s.playing);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const rate = usePlayer((s) => s.playbackRate);
  const currentTime = usePlayer((s) => s.currentTime);
  const sleepAt = usePlayer((s) => s.sleepAt);
  const setTime = usePlayer((s) => s.setTime);
  const setPlaying = usePlayer((s) => s.setPlaying);
  const playQueue = usePlayer((s) => s.playQueue);
  const next = usePlayer((s) => s.next);
  const prev = usePlayer((s) => s.prev);
  const toggle = usePlayer((s) => s.toggle);
  const seek = usePlayer((s) => s.seek);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);

  const roomId = useRoomSyncStore((s) => s.roomId);
  const isHost = useRoomSyncStore((s) => s.isHost);
  const incomingSeq = useRoomSyncStore((s) => s.incomingSeq);
  const incomingEvent = useRoomSyncStore((s) => s.incomingEvent);
  const setSyncMetrics = useRoomSyncStore((s) => s.setSyncMetrics);
  const broadcastHostPlayback = useRoomSyncStore((s) => s.broadcastHostPlayback);
  const triggerHostTrackEnded = useRoomSyncStore((s) => s.triggerHostTrackEnded);

  const track = queue[index];
  const src = track?.previewUrl ?? "";

  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    if (el.src !== src) {
      el.src = src;
      el.load();
    }
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    if (playing) el.play().catch(() => setPlaying(false));
    else el.pause();
  }, [playing, src, setPlaying]);

  useEffect(() => {
    if (ref.current) {
      ref.current.volume = volume;
      ref.current.muted = muted;
    }
  }, [volume, muted]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (Math.abs(el.currentTime - currentTime) > 0.75) {
      el.currentTime = currentTime;
      if (roomId && isHost && !applyingRemoteRef.current) {
        broadcastHostPlayback("SEEK", track ?? null, currentTime);
        void updateRoomPlaybackState(roomId, {
          track: track ?? null,
          isPlaying: playing,
          positionSec: currentTime,
        }).catch(() => {});
      }
    }
  }, [currentTime, roomId, isHost, playing, track, broadcastHostPlayback]);

  // Host: broadcast TRACK_CHANGE / PLAY / PAUSE when store state changes
  useEffect(() => {
    if (!roomId || !isHost || applyingRemoteRef.current) {
      lastTrackIdRef.current = track?.id ?? null;
      lastPlayingRef.current = playing;
      return;
    }
    const pos = ref.current?.currentTime ?? currentTime;
    const trackChanged = (track?.id ?? null) !== lastTrackIdRef.current;
    const playChanged = playing !== lastPlayingRef.current;

    if (trackChanged && track) {
      broadcastHostPlayback("TRACK_CHANGE", track, 0);
      void updateRoomPlaybackState(roomId, {
        track,
        isPlaying: playing,
        positionSec: 0,
      }).catch(() => {});
    } else if (playChanged) {
      broadcastHostPlayback(playing ? "PLAY" : "PAUSE", track ?? null, pos);
      void updateRoomPlaybackState(roomId, {
        track: track ?? null,
        isPlaying: playing,
        positionSec: pos,
      }).catch(() => {});
    }

    lastTrackIdRef.current = track?.id ?? null;
    lastPlayingRef.current = playing;
  }, [roomId, isHost, track, playing, currentTime, broadcastHostPlayback]);

  // Listener: apply incoming Harmony Room playback event with <150ms drift correction
  useEffect(() => {
    if (!roomId || isHost || !incomingEvent) return;
    const ev = incomingEvent;
    applyingRemoteRef.current = true;

    try {
      const currentState = usePlayer.getState();
      const activeTrack = currentState.queue[currentState.index];
      if (ev.track && activeTrack?.id !== ev.track.id) {
        playQueue([ev.track], 0);
      }

      const shouldPlay =
        ev.type === "PLAY" ||
        ev.type === "TRACK_CHANGE" ||
        (ev.type === "SEEK" && currentState.playing);
      if (ev.type === "PAUSE") setPlaying(false);
      else if (ev.type === "PLAY" || ev.type === "TRACK_CHANGE") setPlaying(true);

      const elapsedSec = shouldPlay ? Math.max(0, (Date.now() - ev.serverTimestamp) / 1000) : 0;
      const expectedSec = Math.max(0, ev.positionSec + elapsedSec);

      const el = ref.current;
      if (el) {
        const driftSec = Math.abs(el.currentTime - expectedSec);
        const driftMs = Math.round(driftSec * 1000);
        if (driftSec > DRIFT_THRESHOLD_SEC) {
          setSyncMetrics(driftMs, "resyncing");
          el.currentTime = expectedSec;
          setTime(expectedSec, el.duration || undefined);
          window.setTimeout(() => setSyncMetrics(driftMs, "synced"), 300);
        } else {
          setSyncMetrics(driftMs, "synced");
        }
      }
    } finally {
      window.setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 100);
    }
  }, [incomingSeq, incomingEvent, roomId, isHost, playQueue, setPlaying, setTime, setSyncMetrics]);

  // Sleep timer — pause when we hit the target time
  useEffect(() => {
    if (!sleepAt) return;
    const remaining = sleepAt - Date.now();
    if (remaining <= 0) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setPlaying(false), remaining);
    return () => clearTimeout(id);
  }, [sleepAt, setPlaying]);

  // Media Session API — lock-screen and headphone controls
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (!track) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: [
        { src: track.artwork, sizes: "100x100", type: "image/jpeg" },
        { src: track.artworkLarge, sizes: "600x600", type: "image/jpeg" },
      ],
    });
    const handlers: Array<[MediaSessionAction, () => void]> = [
      ["play", () => setPlaying(true)],
      ["pause", () => setPlaying(false)],
      ["previoustrack", () => prev()],
      ["nexttrack", () => next()],
    ];
    handlers.forEach(([a, h]) => {
      try {
        navigator.mediaSession.setActionHandler(a, h);
      } catch {
        /* unsupported action */
      }
    });
    return () =>
      handlers.forEach(([a]) => {
        try {
          navigator.mediaSession.setActionHandler(a, null);
        } catch {
          /* noop */
        }
      });
  }, [track, next, prev, setPlaying]);

  // Keyboard shortcuts (ignore when typing in inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const el = ref.current;
      switch (e.key) {
        case " ":
          e.preventDefault();
          toggle();
          break;
        case "ArrowRight":
          if (e.shiftKey) next();
          else if (el) seek(Math.min(el.duration || 0, el.currentTime + 5));
          break;
        case "ArrowLeft":
          if (e.shiftKey) prev();
          else if (el) seek(Math.max(0, el.currentTime - 5));
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.05));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.05));
          break;
        case "m":
        case "M":
          toggleMute();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, next, prev, seek, setVolume, toggleMute, volume]);

  const handleEnded = async () => {
    if (roomId && isHost) {
      const handled = await triggerHostTrackEnded();
      if (handled) return;
    }
    next();
  };

  return (
    <audio
      ref={ref}
      preload="metadata"
      onTimeUpdate={(e) =>
        setTime(e.currentTarget.currentTime, e.currentTarget.duration || undefined)
      }
      onLoadedMetadata={(e) => setTime(e.currentTarget.currentTime, e.currentTarget.duration)}
      onEnded={() => void handleEnded()}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
    />
  );
}
