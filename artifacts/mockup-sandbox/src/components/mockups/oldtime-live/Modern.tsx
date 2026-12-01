import { useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  Headphones,
  Mic,
  MicOff,
  Send,
  Users,
  X,
} from "lucide-react";
import "./_group.css";
import "./_modern.css";

type ListenerRequest = { id: string; name: string; note: string };
type Comment = { id: number; name: string; text: string; initials: string; tone: string };

const initialRequests: ListenerRequest[] = [
  { id: "tasha", name: "Tasha Reed", note: "I have a story about that record" },
  { id: "omar", name: "Omar J.", note: "Would love to add something" },
];

const initialComments: Comment[] = [
  { id: 1, name: "Nia K.", text: "That room tone takes me right back.", initials: "NK", tone: "rose" },
  { id: 2, name: "Marco Ellis", text: "Pulling this one off the shelf tomorrow.", initials: "ME", tone: "blue" },
  { id: 3, name: "Leah M.", text: "The crackle before the chorus. Perfect.", initials: "LM", tone: "green" },
];

const reactions = [
  { glyph: "♥", label: "Love" },
  { glyph: "👏", label: "Clap" },
  { glyph: "🔥", label: "Heat" },
  { glyph: "100", label: "Real" },
];

const speakers = [
  { id: "james", initials: "JO", name: "James Ophin", role: "Host", tone: "amber", active: true },
  { id: "nia", initials: "NK", name: "Nia K.", role: "Speaking", tone: "rose", active: true },
  { id: "marco", initials: "ME", name: "Marco Ellis", role: "Listening", tone: "blue", active: false },
];

function initials(name: string) {
  return name.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

export function Modern() {
  const [viewRole, setViewRole] = useState<"host" | "listener">("host");
  const [muted, setMuted] = useState(false);
  const [requested, setRequested] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [comments, setComments] = useState(initialComments);
  const [requests, setRequests] = useState(initialRequests);
  const [stage, setStage] = useState(speakers);
  const [reactionNotice, setReactionNotice] = useState("");
  const [ended, setEnded] = useState(false);

  const sendComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = commentDraft.trim();
    if (!text) return;
    setComments((current) => [
      ...current,
      { id: Date.now(), name: "You", text, initials: "YO", tone: "orange" },
    ]);
    setCommentDraft("");
  };

  const sendReaction = (label: string) => {
    setReactionNotice(`${label} sent`);
    window.setTimeout(() => setReactionNotice(""), 1500);
  };

  const handleRequest = (id: string, accept: boolean) => {
    const person = requests.find((request) => request.id === id);
    if (accept && stage.length >= 4) return;
    setRequests((current) => current.filter((request) => request.id !== id));
    if (accept && person) {
      setStage((current) => [...current, {
        id: person.id,
        initials: initials(person.name),
        name: person.name,
        role: "Speaking",
        tone: person.id === "tasha" ? "green" : "blue",
        active: false,
      }]);
      setReactionNotice(`${person.name.split(" ")[0]} is invited to the stage`);
      window.setTimeout(() => setReactionNotice(""), 1800);
    }
  };

  if (ended) {
    return (
      <main className="otm-shell otm-ended">
        <div className="otm-end-mark">O.</div>
        <p className="otm-kicker">BROADCAST ENDED</p>
        <h1>That was a good listen.</h1>
        <p className="otm-end-copy">Your room is closed. The stories keep going.</p>
        <button type="button" className="otm-return" onClick={() => setEnded(false)}>
          Back to the room
        </button>
      </main>
    );
  }

  return (
    <main className="otm-shell" aria-label="Oldtime live broadcast">
      <div className="otm-page">
        <header className="otm-topbar">
          <button className="otm-back" type="button" aria-label="Collapse broadcast panel" onClick={() => setReactionNotice("Broadcast stays live in the background")}>
            <ChevronDown size={19} />
          </button>
          <div className="otm-brand-lockup" aria-label="Oldtime">
            <span className="otm-brand-mark">o</span>
            <span>oldtime</span>
          </div>
          <button
            className="otm-role-toggle"
            type="button"
            onClick={() => setViewRole((role) => role === "host" ? "listener" : "host")}
            aria-label={viewRole === "host" ? "Switch to listener preview" : "Switch to host view"}
          >
            {viewRole === "host" ? "Host view" : "Listener preview"}
          </button>
        </header>

        <section className="otm-broadcast">
          <div className="otm-live-line"><span className="otm-live-pulse" /> ON AIR <span className="otm-live-divider">/</span> OPEN ROOM</div>
          <h1>Late night<br className="otm-mobile-break" /> frequencies</h1>
          <div className="otm-hostline">
            <span className="otm-host-avatar">JO</span>
            <span>Hosted by <strong>James Ophin</strong></span>
            <span className="otm-host-separator">·</span>
            <span className="otm-host-category">Records &amp; memories</span>
          </div>
          <div className="otm-audience"><Headphones size={15} /><strong>1,284</strong><span>listening along</span></div>
        </section>

        <section className="otm-stage" aria-label="On stage">
          <div className="otm-section-head">
            <span className="otm-section-label">ON THE MIC</span>
            <span className="otm-stage-count">{String(stage.length).padStart(2, "0")} <i>/ 04</i> stage spots</span>
          </div>
          <div className="otm-speaker-row">
            {stage.map((speaker) => (
              <div className={`otm-speaker ${speaker.active ? "is-active" : ""}`} key={speaker.name}>
                <div className={`otm-avatar otm-avatar-${speaker.tone}`}>
                  {speaker.initials}
                  {speaker.active && <span className="otm-sound-bars" aria-label="Speaking"><i /><i /><i /></span>}
                </div>
                <div className="otm-speaker-meta">
                  <strong>{speaker.name}</strong>
                  <span>{speaker.role === "Host" ? "HOST · " : ""}{speaker.role === "Speaking" ? "ON MIC" : speaker.role === "Listening" ? "MIC MUTED" : "LIVE NOW"}</span>
                </div>
                {speaker.role === "Host" && <span className="otm-host-tag">YOU</span>}
              </div>
            ))}
            {stage.length < 4 && <div className="otm-open-slot"><span>+</span><small>OPEN<br />SPOT</small></div>}
          </div>
        </section>

        {viewRole === "host" && (
          <section className="otm-requests" aria-label="Requests to speak">
            <div className="otm-request-heading">
              <div>
                <span className="otm-section-label">WANT TO JOIN IN</span>
                <strong>Speaker requests <b>{requests.length}</b></strong>
              </div>
              <span className="otm-queue-note">Your call</span>
            </div>
            {requests.length ? requests.map((request) => (
              <div className="otm-request" key={request.id}>
                <span className={`otm-request-avatar otm-request-${request.id}`}>{initials(request.name)}</span>
                <div className="otm-request-copy"><strong>{request.name}</strong><span>{request.note}</span></div>
                <div className="otm-request-actions">
                  <button type="button" className="otm-decline" onClick={() => handleRequest(request.id, false)} aria-label={`Decline ${request.name}`}><X size={16} /></button>
                  <button type="button" className="otm-accept" onClick={() => handleRequest(request.id, true)} disabled={stage.length >= 4} aria-label={`Accept ${request.name}`}><Check size={16} /></button>
                </div>
              </div>
            )) : <p className="otm-queue-empty">All caught up. More requests will show here.</p>}
          </section>
        )}

        <section className="otm-conversation" aria-label="Live comments">
          <div className="otm-conversation-title">
            <span className="otm-section-label">IN THE ROOM</span>
            <span className="otm-comment-total">{comments.length} comments</span>
          </div>
          <div className="otm-comment-list" aria-live="polite">
            {comments.slice(-4).map((comment) => (
              <article className="otm-comment" key={comment.id}>
                <span className={`otm-comment-avatar otm-avatar-${comment.tone}`}>{comment.initials}</span>
                <p><strong>{comment.name}</strong><span>{comment.text}</span></p>
              </article>
            ))}
          </div>
          <form className="otm-composer" onSubmit={sendComment}>
            <input value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} maxLength={280} placeholder="Add to the conversation…" aria-label="Write a live comment" />
            <button type="submit" aria-label="Send comment" disabled={!commentDraft.trim()}><Send size={17} /></button>
          </form>
          <div className="otm-reactions" role="group" aria-label="Send a reaction">
            <span>REACT</span>
            {reactions.map((reaction) => (
              <button type="button" key={reaction.label} onClick={() => sendReaction(reaction.label)} aria-label={`Send ${reaction.label} reaction`}>
                <span className={reaction.label === "Real" ? "otm-hundred" : ""}>{reaction.glyph}</span>
              </button>
            ))}
            {reactionNotice && <span className="otm-notice" role="status">{reactionNotice}</span>}
          </div>
        </section>

        <footer className={`otm-controls otm-controls-${viewRole}`}>
          {viewRole === "host" ? (
            <>
              <div className="otm-listen-status"><Users size={16} /><span>HOST CONTROLS · Room is open</span></div>
              <div className="otm-host-controls">
                <button type="button" className={`otm-mic-control ${muted ? "is-muted" : ""}`} onClick={() => setMuted((value) => !value)} aria-label={muted ? "Unmute microphone" : "Mute microphone"}>
                  {muted ? <MicOff size={18} /> : <Mic size={18} />}
                  <span>{muted ? "Mic off" : "Mute mic"}</span>
                </button>
                <button type="button" className="otm-end-control" onClick={() => setEnded(true)}>End broadcast</button>
              </div>
            </>
          ) : (
            <>
              <div className="otm-listen-status"><Users size={16} /><span>LISTENER PREVIEW · Room is open</span></div>
              <button type="button" className={`otm-request-button ${requested ? "is-requested" : ""}`} onClick={() => setRequested((value) => !value)}>
                {requested ? <><Check size={17} /> Request sent <span>· Withdraw</span></> : <>Request to speak <span className="otm-request-arrow">↗</span></>}
              </button>
            </>
          )}
        </footer>
      </div>
    </main>
  );
}
