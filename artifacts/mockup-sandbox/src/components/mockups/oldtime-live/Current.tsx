import { useState } from "react";
import {
  ChevronDown,
  Hand,
  Mic,
  MicOff,
  MessageCircle,
  Pin,
  SendHorizontal,
  Share2,
  Smile,
  Users,
} from "lucide-react";
import "./_group.css";

const speakers = [
  { id: "james", name: "James Ophin", role: "host", muted: false, speaking: true },
  { id: "nia", name: "Nia K.", role: "speaker", muted: false, speaking: false },
  { id: "marco", name: "Marco Ellis", role: "speaker", muted: true, speaking: false },
];

const listeners = [
  { name: "Tasha", handRaised: true },
  { name: "Andre", handRaised: false },
  { name: "Riley", handRaised: true },
  { name: "Mina", handRaised: false },
  { name: "Devon", handRaised: false },
  { name: "Leah", handRaised: false },
  { name: "Omar", handRaised: true },
  { name: "Casey", handRaised: false },
];

const comments = [
  ["Nia K.", "That studio story is wild. The room tone alone takes me back."],
  ["Marco Ellis", "Bring one of the listeners up next."],
  ["Tasha", "This is the song that got me into records 🔥"],
];

const reactions = [
  ["🔥", "Heat"],
  ["👏", "Applause"],
  ["💯", "Real"],
  ["🎤", "Mic Drop"],
];

const spectrum = Array.from({ length: 40 }, (_, i) =>
  Number((0.22 + 0.68 * Math.abs(Math.sin(i * 0.48 + 0.8))).toFixed(2)),
);

function initialsOf(name: string) {
  return name.trim().split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
}

const noop = () => {};

export function Current() {
  const [muted, setMuted] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [handRaised, setHandRaised] = useState(false);

  return (
    <div className="ot-radio-deck" role="dialog" aria-modal="true" aria-label="Late night frequencies">
      <img
        className="ot-radio-deck-backdrop"
        src={`${import.meta.env.BASE_URL}radio-covers/midnight-fm.jpg`}
        alt=""
        aria-hidden="true"
      />
      <div className="ot-radio-deck-scrim" aria-hidden="true" />

      <div className="ot-radio-deck-inner">
        <header className="ot-radio-deck-header">
          <button type="button" className="ot-radio-icon-btn" aria-label="Minimize radio player" onClick={noop}>
            <ChevronDown size={20} />
          </button>

          <div className="ot-radio-deck-meta-center">
            <h1 className="ot-radio-deck-station-title">Late night frequencies</h1>
            <div className="ot-radio-deck-subline">
              <span className="ot-radio-live-dot" aria-hidden="true" />
              <span>Audio live</span>
              <span aria-hidden="true">·</span>
              <span>Public</span>
              <span aria-hidden="true">·</span>
              <span>131 listening</span>
              <span aria-hidden="true">·</span>
              <span className="ot-radio-rec-pill">REC</span>
            </div>
          </div>

          <div className="ot-radio-header-actions">
            <button type="button" className="ot-radio-icon-btn is-compact" aria-label="Share broadcast" onClick={noop}>
              <Share2 size={17} />
            </button>
            <button type="button" className="ot-radio-header-leave is-danger" onClick={noop}>End</button>
          </div>
        </header>

        <div className="ot-radio-airtime-bar">
          <span>18:42 left today</span>
          <button type="button" className="ot-radio-airtime-cta" onClick={noop}>Get Verified</button>
        </div>

        <div className="ot-radio-topic-card">
          <span className="ot-radio-topic-icon" aria-hidden="true"><Pin size={14} /></span>
          <div className="ot-radio-topic-copy">
            <span className="ot-radio-topic-label">Pinned topic · James</span>
            <p className="ot-radio-topic-text">What song takes you straight back?</p>
          </div>
          <div className="ot-radio-topic-controls">
            <button type="button" className="ot-radio-mini-action">Edit</button>
          </div>
        </div>

        <div className="ot-radio-visualizer-wrap" aria-hidden="true">
          {spectrum.map((amp, index) => (
            <span
              key={index}
              className="ot-radio-vis-bar"
              style={{
                height: "100%",
                transform: `scaleY(${Math.max(0.1, Math.min(1, amp))})`,
                opacity: 0.35 + amp * 0.65,
              }}
            />
          ))}
        </div>

        <section className="ot-radio-live-chat" aria-label="Live broadcast comments">
          <div className="ot-radio-live-chat-heading">
            <span><MessageCircle size={14} /> Live comments</span>
            <span className="ot-radio-live-chat-count">{comments.length}</span>
          </div>
          <div className="ot-radio-live-comments" aria-live="polite">
            {comments.map(([name, text]) => (
              <div className="ot-radio-live-comment" key={name}>
                <strong>{name}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>
          <form
            className="ot-radio-live-chat-composer"
            onSubmit={event => {
              event.preventDefault();
              setChatInput("");
            }}
          >
            <input
              type="text"
              maxLength={280}
              placeholder="Add a comment…"
              value={chatInput}
              onChange={event => setChatInput(event.target.value)}
              aria-label="Write a live broadcast comment"
            />
            <button type="submit" disabled={!chatInput.trim()} aria-label="Send comment">
              <SendHorizontal size={17} />
            </button>
          </form>
          <div className="ot-radio-live-reactions" role="group" aria-label="Send a live reaction">
            {reactions.map(([glyph, label]) => (
              <button key={label} type="button" aria-label={`Send ${label} reaction`} title={label} onClick={noop}>
                <span aria-hidden="true">{glyph}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <div className="ot-radio-stage">
          <div className="ot-radio-stage-grid">
            {speakers.map(speaker => {
              const isMuted = speaker.id === "james" ? muted : speaker.muted;
              return (
                <div
                  key={speaker.id}
                  className={`ot-radio-speaker-card${speaker.role === "host" ? " is-host" : ""}${speaker.speaking ? " is-speaking" : ""}`}
                >
                  <div className="ot-radio-speaker-media">
                    <div className="ot-radio-speaker-avatar-ring">
                      <span className="ot-radio-avatar-fallback">{initialsOf(speaker.name)}</span>
                    </div>
                    <span className={`ot-radio-mic-badge${isMuted ? " is-muted" : " is-live"}`}>
                      {isMuted ? <MicOff size={12} /> : <Mic size={12} />}
                    </span>
                  </div>
                  <div className="ot-radio-speaker-copy">
                    <div className="ot-radio-speaker-name">{speaker.name}</div>
                    <div className="ot-radio-speaker-role">
                      {speaker.speaking && (
                        <span className="ot-radio-speaking-eq" aria-hidden="true">
                          <span /><span /><span />
                        </span>
                      )}
                      {speaker.role === "host" ? "Host" : "Speaker"}
                      {speaker.speaking ? " · Speaking" : isMuted ? " · Muted" : ""}
                    </div>
                    {speaker.role === "speaker" && (
                      <div className="ot-radio-speaker-actions">
                        <button type="button" className="ot-radio-mini-action" onClick={noop}>{isMuted ? "Unmute" : "Mute"}</button>
                        <button type="button" className="ot-radio-mini-action" onClick={noop}>Move off</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <section className="ot-radio-listeners-section" aria-label="Listeners">
            <div className="ot-radio-listeners-head">
              <span className="ot-radio-listeners-heading">
                Listeners (128)
                <strong className="ot-radio-hand-pill">3 hands raised</strong>
              </span>
              <button type="button" className="ot-radio-listeners-all-btn">See all</button>
            </div>
            <div className="ot-radio-listeners-grid">
              {listeners.map(listener => (
                <button
                  key={listener.name}
                  type="button"
                  className={`ot-radio-listener-tile${listener.handRaised ? " is-raised" : ""}`}
                  title={`Tap to bring ${listener.name} to stage`}
                  onClick={noop}
                >
                  <span className="ot-radio-listener-avatar">
                    <span>{initialsOf(listener.name)}</span>
                    {listener.handRaised && <span className="ot-radio-listener-hand" aria-label="Hand raised">✋</span>}
                  </span>
                  <span className="ot-radio-listener-name">{listener.name}</span>
                  <span className="ot-radio-listener-sub">{listener.handRaised ? "Wants mic" : "Listener"}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="ot-radio-dock">
          <button
            type="button"
            className={`ot-radio-dock-primary${muted ? " is-muted" : ""}`}
            onClick={() => setMuted(value => !value)}
          >
            {muted ? <MicOff size={18} /> : <Mic size={18} />}
            {muted ? "Unmute" : "Mic Live"}
          </button>
          <button type="button" className="ot-radio-dock-btn ot-radio-chat-btn" aria-label="Open live chat" onClick={noop}>
            <MessageCircle size={18} /><span>Chat</span>
          </button>
          <button type="button" className="ot-radio-dock-btn" aria-label="Toggle sticker reactions" onClick={noop}>
            <Smile size={18} /><span className="ot-radio-dock-label-sm">React</span>
          </button>
          <button type="button" className="ot-radio-dock-btn" aria-label="Open crowd and hand-raise requests" onClick={noop}>
            <Users size={18} /><span>3</span>
          </button>
          <button
            type="button"
            className={`ot-radio-dock-btn${handRaised ? " is-active" : ""}`}
            aria-label={handRaised ? "Lower hand" : "Raise hand"}
            onClick={() => setHandRaised(value => !value)}
          >
            <Hand size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
