import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, Pause, Play, Trash2, Users } from "lucide-react";
import type {
  RadioHostCallbacks,
  RadioStationSummary,
  RecordingVisibility,
} from "./types";

const REACTIONS = [
  { id: "heart", emoji: "❤️", label: "Love" },
  { id: "fire", emoji: "🔥", label: "Fire" },
  { id: "laugh", emoji: "😂", label: "Funny" },
  { id: "wow", emoji: "😮", label: "Wow" },
  { id: "clap", emoji: "👏", label: "Clap" },
] as const;

interface RecordingComment {
  id: string;
  body: string;
  createdAt: number;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar?: string;
  };
}

interface RecordingFacepop {
  id: string;
  emoji: string;
  imageUrl: string;
  author: { id: string; username: string; displayName: string };
}

interface RecordingInteractionState {
  comments: RecordingComment[];
  reactions: Array<{ reaction: string; count: number; mine: boolean }>;
  facepops: RecordingFacepop[];
}

const EMPTY_INTERACTIONS: RecordingInteractionState = {
  comments: [],
  reactions: [],
  facepops: [],
};

function formatClock(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function resolveCover(url: string): string {
  return url === "/radio-covers/midnight-fm.jpg" ? `${url}?v=2` : url;
}

export function RadioEpisodeCard({
  episode,
  callbacks,
  onChanged,
}: {
  episode: RadioStationSummary;
  callbacks: RadioHostCallbacks;
  onChanged: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;
  const audioObjectUrlRef = useRef("");
  const facepopObjectUrlsRef = useRef<string[]>([]);
  const [interactions, setInteractions] = useState(EMPTY_INTERACTIONS);
  const [facepopImages, setFacepopImages] = useState<Record<string, string>>({});
  const [playing, setPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Math.max(1, episode.recordingDurationSec || 1));
  const [showComments, setShowComments] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [savingComment, setSavingComment] = useState(false);
  const [savingAudience, setSavingAudience] = useState(false);
  const [savingReaction, setSavingReaction] = useState("");
  const [error, setError] = useState("");
  const [activeFacepop, setActiveFacepop] = useState<RecordingFacepop | null>(null);
  const bars = episode.waveform?.length >= 16
    ? episode.waveform.slice(0, 48)
    : Array.from({ length: 48 }, (_, i) => Number((0.22 + 0.68 * Math.abs(Math.sin(i * 0.48 + 0.8))).toFixed(2)));
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const currentUser = callbacks.getCurrentUser();
  const isOwner = currentUser?.id === episode.hostId;

  const apiRequest = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers || {});
    const token = callbacksRef.current.getAuthToken();
    if (token) headers.set("authorization", `Bearer ${token}`);
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const response = await fetch(path, { ...init, headers, credentials: "same-origin" });
    const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Could not update this recording.");
    return payload as T;
  }, []);

  const refreshInteractions = useCallback(async () => {
    try {
      const result = await apiRequest<RecordingInteractionState>(`/api/radio/stations/${episode.id}/interactions`);
      setInteractions({
        comments: Array.isArray(result.comments) ? result.comments : [],
        reactions: Array.isArray(result.reactions) ? result.reactions : [],
        facepops: Array.isArray(result.facepops) ? result.facepops : [],
      });
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load recording activity.");
    }
  }, [apiRequest, episode.id]);

  useEffect(() => {
    void refreshInteractions();
  }, [refreshInteractions]);

  useEffect(() => {
    let cancelled = false;
    facepopObjectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    facepopObjectUrlsRef.current = [];
    setFacepopImages({});
    const token = callbacksRef.current.getAuthToken();
    const headers = new Headers();
    if (token) headers.set("authorization", `Bearer ${token}`);
    void Promise.all(interactions.facepops.map(async item => {
      try {
        const response = await fetch(item.imageUrl, { headers, credentials: "same-origin" });
        if (!response.ok) return null;
        const objectUrl = URL.createObjectURL(await response.blob());
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return null;
        }
        facepopObjectUrlsRef.current.push(objectUrl);
        return [item.id, objectUrl] as const;
      } catch {
        return null;
      }
    })).then(results => {
      if (!cancelled) {
        setFacepopImages(Object.fromEntries(results.filter((item): item is readonly [string, string] => Boolean(item))));
      }
    });
    return () => {
      cancelled = true;
      facepopObjectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
      facepopObjectUrlsRef.current = [];
    };
  }, [interactions.facepops]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMetadata);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMetadata);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  useEffect(() => () => {
    audioRef.current?.pause();
    if (audioObjectUrlRef.current) URL.revokeObjectURL(audioObjectUrlRef.current);
    facepopObjectUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || audioLoading) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      if (!audioObjectUrlRef.current) {
        setAudioLoading(true);
        const token = callbacksRef.current.getAuthToken();
        const response = await fetch(episode.recordingUrl || `/api/radio/recordings/${episode.id}/audio`, {
          headers: token ? { authorization: `Bearer ${token}` } : {},
          credentials: "same-origin",
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({})) as { error?: string };
          throw new Error(payload.error || "Could not load this recording.");
        }
        const objectUrl = URL.createObjectURL(await response.blob());
        audioObjectUrlRef.current = objectUrl;
        audio.src = objectUrl;
        audio.load();
      }
      setAudioLoading(false);
      await audio.play();
      setPlaying(true);
      setError("");
    } catch (failure) {
      setAudioLoading(false);
      setError(failure instanceof Error ? failure.message : "Could not play this recording.");
      callbacksRef.current.onToast?.(failure instanceof Error ? failure.message : "Could not play this recording.");
    }
  };

  const seekAtClientX = (clientX: number, rect: DOMRect) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    audio.currentTime = ratio * duration;
    setCurrentTime(ratio * duration);
  };

  const toggleReaction = async (reaction: string) => {
    if (savingReaction) return;
    setSavingReaction(reaction);
    try {
      const result = await apiRequest<RecordingInteractionState>(`/api/radio/stations/${episode.id}/reactions`, {
        method: "PUT",
        body: JSON.stringify({ reaction }),
      });
      setInteractions(previous => ({ ...previous, reactions: result.reactions || previous.reactions }));
      setError("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your reaction.");
    } finally {
      setSavingReaction("");
    }
  };

  const submitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    const body = commentDraft.trim();
    if (!body || savingComment) return;
    setSavingComment(true);
    try {
      await apiRequest(`/api/radio/stations/${episode.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setCommentDraft("");
      await refreshInteractions();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not post your comment.");
    } finally {
      setSavingComment(false);
    }
  };

  const deleteComment = async (comment: RecordingComment) => {
    if (comment.author.id !== currentUser?.id) return;
    try {
      await apiRequest(`/api/radio/stations/${episode.id}/comments/${comment.id}`, { method: "DELETE" });
      await refreshInteractions();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not delete this comment.");
    }
  };

  const changeAudience = async () => {
    if (!isOwner || savingAudience) return;
    const next: RecordingVisibility = episode.recordingVisibility === "public" ? "private" : "public";
    if (next === "public" && !window.confirm("Anyone who can access Oldtime may play this recording and see its comments and Facepops. Share it publicly?")) return;
    setSavingAudience(true);
    try {
      await apiRequest(`/api/radio/stations/${episode.id}/recording-visibility`, {
        method: "PUT",
        body: JSON.stringify({ visibility: next }),
      });
      callbacksRef.current.onToast?.(next === "public" ? "Recording shared publicly" : "Recording is private again");
      onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update recording privacy.");
    } finally {
      setSavingAudience(false);
    }
  };

  const deleteRecording = async () => {
    if (!isOwner || !window.confirm("Delete this recording? Its comments, reactions, and Facepops will also be removed. This cannot be undone.")) return;
    try {
      await apiRequest(`/api/radio/stations/${episode.id}/recording`, { method: "DELETE" });
      callbacksRef.current.onToast?.("Recording deleted");
      onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not delete this recording.");
    }
  };

  const openFacepopCapture = () => {
    if (!callbacksRef.current.openFacepop) {
      callbacksRef.current.onToast?.("Facepop is unavailable right now.");
      return;
    }
    callbacksRef.current.openFacepop({
      stationId: episode.id,
      save: async entry => {
        await apiRequest(`/api/radio/stations/${episode.id}/facepops`, {
          method: "POST",
          body: JSON.stringify(entry),
        });
      },
      onSaved: () => { void refreshInteractions(); },
    });
  };

  const activeReaction = (reaction: string) => interactions.reactions.find(item => item.reaction === reaction);

  return (
    <article className="ot-radio-episode-card" aria-label={`Recorded radio episode ${episode.title}`}>
      <audio ref={audioRef} preload="none" />
      <div className="ot-radio-episode-top">
        <img
          src={resolveCover(episode.coverUrl)}
          alt=""
          referrerPolicy="no-referrer"
          className="ot-radio-episode-cover"
        />
        <div className="ot-radio-episode-info">
          <h3 className="ot-radio-episode-title">{episode.title}</h3>
          <div className="ot-radio-episode-meta">
            <span>{episode.host.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>{episode.recordingVisibility === "public" ? "Public Episode" : "Only you"}</span>
            <span aria-hidden="true">·</span>
            <span>{episode.tunedInCount} tuned in</span>
          </div>
        </div>
        <button
          type="button"
          className="ot-radio-play-btn"
          onClick={() => void togglePlay()}
          aria-label={playing ? "Pause radio episode" : audioLoading ? "Loading radio episode" : "Play radio episode"}
          disabled={audioLoading}
        >
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />}
        </button>
      </div>

      <div className="ot-radio-scrub-wrap">
        <div
          className="ot-radio-waveform-scrub"
          role="slider"
          aria-label="Scrub episode audio"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={event => seekAtClientX(event.clientX, event.currentTarget.getBoundingClientRect())}
          onPointerMove={event => {
            if (event.buttons === 1) seekAtClientX(event.clientX, event.currentTarget.getBoundingClientRect());
          }}
        >
          {bars.map((amp, index) => {
            const ratio = (index + 0.5) / bars.length;
            return (
              <span
                key={index}
                className={`ot-radio-wave-bar${ratio <= progress ? " is-played" : ""}`}
                style={{ height: `${Math.max(18, Math.round(amp * 100))}%` }}
              />
            );
          })}
        </div>
        <span className="ot-radio-time-readout">
          {formatClock(currentTime)} / {formatClock(duration)}
        </span>
      </div>

      <div className="ot-radio-episode-actions">
        <div className="ot-radio-reaction-row" role="group" aria-label="React to this recording">
          {REACTIONS.map(item => {
            const state = activeReaction(item.id);
            return (
              <button
                key={item.id}
                type="button"
                className={`ot-radio-reaction-btn${state?.mine ? " is-active" : ""}`}
                aria-label={`${item.label}, ${state?.count || 0}`}
                aria-pressed={Boolean(state?.mine)}
                disabled={savingReaction === item.id}
                onClick={() => void toggleReaction(item.id)}
              >
                <span aria-hidden="true">{item.emoji}</span>
                {state?.count ? <small>{state.count}</small> : null}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="ot-radio-episode-action"
          aria-expanded={showComments}
          onClick={() => setShowComments(value => !value)}
        >
          <MessageCircle size={16} />
          Comments <span>{interactions.comments.length}</span>
        </button>
        <button
          type="button"
          className="ot-radio-episode-action"
          onClick={openFacepopCapture}
          aria-label="Add a Facepop to this recording"
        >
          <Users size={16} />
          Facepop <span>{interactions.facepops.length}</span>
        </button>
      </div>

      {isOwner && (
        <div className="ot-radio-owner-actions">
          <button type="button" onClick={() => void changeAudience()} disabled={savingAudience}>
            {savingAudience ? "Saving…" : episode.recordingVisibility === "public" ? "Make private" : "Share publicly"}
          </button>
          <button type="button" className="is-danger" onClick={() => void deleteRecording()}>
            <Trash2 size={14} /> Delete recording
          </button>
        </div>
      )}

      {showComments && (
        <section className="ot-radio-comments" aria-label={`Comments on ${episode.title}`}>
          <form className="ot-radio-comment-form" onSubmit={event => void submitComment(event)}>
            <label className="sr-only" htmlFor={`radio-comment-${episode.id}`}>Write a comment</label>
            <input
              id={`radio-comment-${episode.id}`}
              value={commentDraft}
              maxLength={1000}
              onChange={event => setCommentDraft(event.target.value)}
              placeholder="Write a comment…"
            />
            <button type="submit" disabled={savingComment || !commentDraft.trim()}>
              {savingComment ? "Posting…" : "Post"}
            </button>
          </form>
          <div className="ot-radio-comment-list">
            {interactions.comments.length ? interactions.comments.map(comment => (
              <div className="ot-radio-comment" key={comment.id}>
                <div>
                  <strong>{comment.author.displayName}</strong>
                  <p>{comment.body}</p>
                </div>
                {comment.author.id === currentUser?.id && (
                  <button type="button" onClick={() => void deleteComment(comment)} aria-label="Delete your comment">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            )) : <p className="ot-radio-empty-comments">No comments yet. Start the conversation.</p>}
          </div>
        </section>
      )}

      {interactions.facepops.length > 0 && (
        <div className="ot-radio-facepops" aria-label="Facepops">
          {interactions.facepops.map(item => (
            <button key={item.id} type="button" onClick={() => setActiveFacepop(item)} aria-label={`View ${item.author.displayName}'s Facepop`}>
              {facepopImages[item.id] ? <img src={facepopImages[item.id]} alt="" /> : <span className="ot-radio-facepop-loading" />}
              <span>{item.emoji}</span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="ot-radio-card-error" role="status">{error}</p>}

      {activeFacepop && typeof document !== "undefined" && createPortal(
        <div className="ot-radio-facepop-viewer" role="dialog" aria-modal="true" aria-label={`${activeFacepop.author.displayName}'s Facepop`} onClick={() => setActiveFacepop(null)}>
          <div onClick={event => event.stopPropagation()}>
            <button type="button" onClick={() => setActiveFacepop(null)} aria-label="Close Facepop">Close</button>
            {facepopImages[activeFacepop.id] ? <img src={facepopImages[activeFacepop.id]} alt={`${activeFacepop.author.displayName}'s Facepop ${activeFacepop.emoji}`} /> : null}
            <strong>{activeFacepop.emoji} {activeFacepop.author.displayName}</strong>
          </div>
        </div>,
        document.body,
      )}
    </article>
  );
}
