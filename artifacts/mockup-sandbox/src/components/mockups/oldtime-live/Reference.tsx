import { useState, type CSSProperties, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  Headphones,
  Mic,
  MicOff,
  MoreHorizontal,
  Pin,
  Send,
  Share2,
  Volume2,
  X,
} from "lucide-react";

type Speaker = { id: string; name: string; initials: string; role: "Host" | "Speaker"; muted: boolean; active: boolean; tone: string };
type Comment = { id: number; name: string; text: string; initials: string; tone: string };
type Request = { id: string; name: string; note: string; initials: string };

const seedSpeakers: Speaker[] = [
  { id: "james", name: "James Ophin", initials: "JO", role: "Host", muted: false, active: true, tone: "amber" },
  { id: "nia", name: "Nia K.", initials: "NK", role: "Speaker", muted: false, active: false, tone: "coral" },
  { id: "marco", name: "Marco Ellis", initials: "ME", role: "Speaker", muted: true, active: false, tone: "blue" },
];

const seedComments: Comment[] = [
  { id: 1, name: "Nia K.", text: "That room tone takes me right back.", initials: "NK", tone: "coral" },
  { id: 2, name: "Leah M.", text: "The crackle before the chorus. Perfect.", initials: "LM", tone: "sage" },
];

const seedRequests: Request[] = [
  { id: "tasha", name: "Tasha Reed", note: "I have a story about that record", initials: "TR" },
  { id: "omar", name: "Omar J.", note: "Would love to add something", initials: "OJ" },
];

const bars = [22, 34, 28, 48, 62, 44, 74, 58, 36, 82, 54, 42, 68, 90, 58, 38, 72, 48, 30, 61, 84, 53, 35, 71, 45, 28, 60, 42, 76, 50, 34, 64, 42, 24];
const reactionSet = [
  { glyph: "♥", label: "Love" },
  { glyph: "👏", label: "Clap" },
  { glyph: "🔥", label: "Heat" },
  { glyph: "💯", label: "Real" },
];

export function Reference() {
  const [speakers, setSpeakers] = useState(seedSpeakers);
  const [comments, setComments] = useState(seedComments);
  const [requests, setRequests] = useState(seedRequests);
  const [draft, setDraft] = useState("");
  const [muted, setMuted] = useState(false);
  const [requested, setRequested] = useState(false);
  const [notice, setNotice] = useState("");
  const [ended, setEnded] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 1800);
  };

  const sendComment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setComments((items) => [...items, { id: Date.now(), name: "You", text, initials: "YO", tone: "gold" }]);
    setDraft("");
  };

  const manageRequest = (request: Request, accept: boolean) => {
    setRequests((items) => items.filter((item) => item.id !== request.id));
    if (accept && speakers.length < 4) {
      setSpeakers((items) => [...items, { id: request.id, name: request.name, initials: request.initials, role: "Speaker", muted: false, active: false, tone: "sage" }]);
      flash(`${request.name.split(" ")[0]} joined the stage`);
    } else if (!accept) flash("Request declined");
  };

  if (ended) {
    return (
      <main className="olr-shell olr-ended">
        <div className="olr-wordmark"><span className="olr-mark">o</span> oldtime</div>
        <div className="olr-ended-body"><span className="olr-ended-icon"><Headphones size={25} /></span><p className="olr-eyebrow">BROADCAST ENDED</p><h1>That was a good listen.</h1><p>The room is closed. The stories keep going.</p><button type="button" className="olr-primary" onClick={() => setEnded(false)}>Back to the room</button></div>
      </main>
    );
  }

  return (
    <main className={`olr-shell${collapsed ? " olr-collapsed" : ""}`} aria-label="Oldtime live audio broadcast">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700&display=swap');
        .olr-shell,.olr-shell *{box-sizing:border-box}
        .olr-shell{--ink:#241b1a;--muted:#a99a8f;--warm:#f8eee2;--accent:#ef744d;--gold:#eebd78;position:relative;width:100%;min-height:100dvh;height:100dvh;overflow:hidden;background:#211918;color:var(--warm);font-family:'DM Sans',sans-serif}
        .olr-shell:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 52% 28%,rgba(138,70,48,.38),transparent 48%),linear-gradient(165deg,#33221e 0%,#211918 56%,#171313 100%)}
        .olr-shell:after{content:"";position:fixed;inset:0;pointer-events:none;opacity:.08;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.4'/%3E%3C/svg%3E")}
        .olr-inner{position:relative;z-index:1;width:min(100%,520px);height:100%;margin:auto;display:flex;flex-direction:column;padding:max(12px,env(safe-area-inset-top)) 20px max(13px,env(safe-area-inset-bottom));}
        .olr-top{height:42px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
        .olr-round{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,239,220,.17);background:rgba(255,243,225,.07);color:#f8eee2;cursor:pointer}
        .olr-top-actions{display:flex;gap:8px}
        .olr-wordmark{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:800;letter-spacing:-.04em}
        .olr-mark{width:23px;height:23px;border-radius:50%;display:grid;place-items:center;background:#ef744d;color:#2b1b17;font:700 19px Georgia}
        .olr-live-pill{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:30px;background:rgba(239,116,77,.16);border:1px solid rgba(239,116,77,.32);font-size:9px;letter-spacing:.12em;font-weight:800;color:#ffad89}
        .olr-dot{width:6px;height:6px;background:#f17c58;border-radius:50%;box-shadow:0 0 0 4px rgba(241,124,88,.12)}
        .olr-broadcast{flex-shrink:0;text-align:center;padding:15px 4px 0}
        .olr-kicker{margin:0 0 6px;color:#d39a77;font-size:9px;letter-spacing:.2em;font-weight:800;text-transform:uppercase}
        .olr-title{margin:0;color:#fff3e5;font:700 clamp(30px,8vw,38px)/1.02 'Playfair Display',Georgia,serif;letter-spacing:-.04em}
        .olr-hostline{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:11px;color:#c2afa1;font-size:11px}
        .olr-host-avatar{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#bf8055;color:#271b17;font-size:9px;font-weight:800}
        .olr-hostline strong{color:#fff0e2;font-weight:700}
        .olr-listen-count{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:9px;color:#d0b7a4;font-size:10px}
        .olr-stage{position:relative;flex-shrink:0;margin:9px 0 10px;height:200px;border-radius:22px;overflow:hidden;border:1px solid rgba(246,205,164,.16);background:linear-gradient(135deg,rgba(111,62,45,.52),rgba(54,37,32,.8));display:flex;flex-direction:column;align-items:center;justify-content:center}
        .olr-stage:before,.olr-stage:after{content:"";position:absolute;width:226px;height:226px;border:1px solid rgba(239,181,130,.14);border-radius:50%;top:50%;left:50%;transform:translate(-50%,-50%)}
        .olr-stage:after{width:170px;height:170px;border-color:rgba(239,181,130,.12)}
        .olr-stage-label{position:absolute;top:15px;left:16px;color:#dbad8a;font-size:9px;font-weight:800;letter-spacing:.16em}
        .olr-stage-count{position:absolute;top:14px;right:15px;color:#c6aa95;font:600 10px 'DM Sans',sans-serif}
        .olr-stage-count b{color:#ffe0be}
        .olr-orbit{position:relative;z-index:1;width:104px;height:104px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 36% 28%,#b77a55,#704533 70%);box-shadow:0 0 0 8px rgba(237,163,111,.08),0 0 44px rgba(239,116,77,.15);border:1px solid rgba(255,214,173,.45)}
        .olr-orbit-inner{width:83px;height:83px;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(255,222,187,.43);color:#fff0dc;font:700 27px 'Playfair Display',serif;background:rgba(50,29,23,.2)}
        .olr-now{position:relative;z-index:1;margin-top:11px;display:flex;align-items:center;gap:6px;color:#ffe2cb;font-size:10px;font-weight:600}
        .olr-eq{height:12px;display:flex;align-items:center;gap:2px}
        .olr-eq i{width:2px;border-radius:2px;background:#f49a6b;animation:olr-eq .68s ease-in-out infinite alternate}
        .olr-eq i:nth-child(1){height:5px}.olr-eq i:nth-child(2){height:11px;animation-delay:.18s}.olr-eq i:nth-child(3){height:7px;animation-delay:.33s}
        @keyframes olr-eq{to{transform:scaleY(.42);opacity:.55}}
        .olr-wave{height:25px;display:flex;align-items:center;justify-content:center;gap:3px;margin-top:11px;width:58%;position:relative;z-index:1}
        .olr-wave i{width:3px;border-radius:4px;background:#e9a77b;opacity:.75;transform:scaleY(var(--level));height:100%;transform-origin:center}
        .olr-prompt{display:flex;align-items:center;gap:9px;margin:0 0 10px;padding:10px 12px;border-radius:13px;border:1px solid rgba(229,172,129,.2);background:rgba(178,105,69,.11);flex-shrink:0}
        .olr-pin{width:25px;height:25px;border-radius:8px;display:grid;place-items:center;color:#f5bb8e;background:rgba(231,145,98,.14)}
        .olr-prompt-copy{min-width:0;flex:1}.olr-prompt-label{font-size:8px;letter-spacing:.12em;text-transform:uppercase;color:#d8a77f;font-weight:800}.olr-prompt p{margin:2px 0 0;font:600 12px 'Playfair Display',Georgia,serif;color:#fff0df}
        .olr-speakers{flex-shrink:0}
        .olr-section-head{display:flex;align-items:center;justify-content:space-between;margin:0 1px 8px}
        .olr-section-head h2{margin:0;color:#f4d7be;font-size:9px;letter-spacing:.16em;text-transform:uppercase}
        .olr-open{font-size:9px;color:#bda491}
        .olr-speaker-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
        .olr-speaker{min-width:0;padding:9px 4px 8px;text-align:center;border-radius:14px;background:rgba(249,226,207,.055);border:1px solid rgba(249,226,207,.1)}
        .olr-speaker.is-active{background:rgba(238,139,91,.12);border-color:rgba(238,139,91,.48)}
        .olr-avatar{position:relative;margin:0 auto 6px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:#2d201b;font-size:12px;font-weight:800}
        .olr-tone-amber{background:#e4b37c}.olr-tone-coral{background:#dc9279}.olr-tone-blue{background:#91a3a3}.olr-tone-sage{background:#a5a982}.olr-tone-gold{background:#d6b079}
        .olr-speaker-name{display:block;color:#f8e9da;font-size:10px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .olr-speaker-role{display:flex;align-items:center;justify-content:center;gap:3px;margin-top:3px;color:#b9a394;font-size:8px}
        .olr-speaker-tools{display:flex;justify-content:center;gap:4px;margin-top:6px}
        .olr-tool{height:21px;padding:0 6px;border-radius:7px;border:1px solid rgba(255,237,218,.13);background:rgba(255,246,233,.07);color:#e6c6ad;font-size:8px;cursor:pointer}
        .olr-requests{flex-shrink:0;margin-top:10px;padding:10px 11px;border-radius:14px;background:rgba(249,226,207,.045);border:1px solid rgba(249,226,207,.1)}
        .olr-request-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
        .olr-request-heading strong{font-size:10px;color:#f3ddc7}.olr-request-heading span{font-size:9px;color:#c7a58c}
        .olr-request{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(249,226,207,.08)}
        .olr-req-avatar{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex:none;background:#7f6655;color:#f9e2c8;font-size:9px;font-weight:800}
        .olr-request-copy{flex:1;min-width:0}.olr-request-copy strong{display:block;color:#f5e5d4;font-size:9px}.olr-request-copy span{display:block;margin-top:2px;color:#b8a394;font-size:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .olr-request-actions{display:flex;gap:5px}.olr-request-actions button{width:27px;height:27px;border-radius:8px;display:grid;place-items:center;cursor:pointer}
        .olr-decline{border:1px solid rgba(255,235,216,.12);background:transparent;color:#c9a995}.olr-accept{border:0;background:#e9855b;color:#2b1c17}
        .olr-conversation{flex:1;min-height:112px;display:flex;flex-direction:column;padding:11px 12px 9px;margin-top:10px;border-radius:16px;background:rgba(15,12,11,.24);border:1px solid rgba(255,234,210,.1)}
        .olr-conv-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
        .olr-conv-head h2{margin:0;color:#ecc29d;font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
        .olr-comment-count{color:#9f8c7d;font-size:9px}
        .olr-comments{display:grid;gap:5px;overflow:auto;min-height:0;flex:1}
        .olr-comment{display:flex;align-items:flex-start;gap:7px}
        .olr-comment-avatar{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:none;color:#2c211b;font-size:7px;font-weight:800}
        .olr-comment p{margin:1px 0 0;color:#e8d8c8;font-size:10px;line-height:1.35}
        .olr-comment strong{color:#f3b991;margin-right:5px;font-size:9px}
        .olr-composer{height:35px;display:flex;align-items:center;gap:6px;padding:3px 3px 3px 11px;margin-top:7px;border-radius:10px;border:1px solid rgba(255,234,210,.13);background:rgba(7,6,6,.24)}
        .olr-composer input{flex:1;min-width:0;height:28px;border:0;outline:none;background:transparent;color:#fff0e1;font:inherit;font-size:10px}
        .olr-composer input::placeholder{color:#a18e7f}
        .olr-composer button{width:29px;height:29px;border:0;border-radius:8px;background:#e97c55;color:#291a16;display:grid;place-items:center;cursor:pointer}
        .olr-composer button:disabled{opacity:.45;cursor:not-allowed}
        .olr-reactions{display:flex;align-items:center;gap:6px;margin-top:7px}
        .olr-reactions-label{color:#a89280;font-size:8px;letter-spacing:.12em;font-weight:800;margin-right:1px}
        .olr-reaction{height:27px;min-width:38px;padding:0 8px;border-radius:15px;border:1px solid rgba(255,228,204,.13);background:rgba(255,240,225,.06);color:#ffdfc4;font-size:13px;cursor:pointer}
        .olr-footer{display:flex;align-items:center;gap:8px;padding-top:10px;margin-top:9px;border-top:1px solid rgba(255,234,210,.1);flex-shrink:0}
        .olr-mute{height:43px;flex:1;border-radius:13px;border:1px solid rgba(255,235,216,.16);background:rgba(255,243,227,.08);color:#fae7d3;display:flex;align-items:center;justify-content:center;gap:8px;font-size:11px;font-weight:700;cursor:pointer}
        .olr-mute.is-muted{background:rgba(236,123,84,.16);border-color:rgba(236,123,84,.4)}
        .olr-end{height:43px;padding:0 15px;border-radius:13px;border:1px solid rgba(239,121,89,.36);background:rgba(155,54,41,.16);color:#f39a7e;font-size:10px;font-weight:800;cursor:pointer}
        .olr-status{position:absolute;z-index:4;left:50%;bottom:74px;transform:translateX(-50%);padding:9px 13px;border:1px solid rgba(255,225,200,.15);border-radius:30px;background:#35251f;color:#ffe8d3;font-size:10px;white-space:nowrap}
        .olr-ended{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
        .olr-ended .olr-wordmark{position:absolute;top:24px;left:24px}
        .olr-ended-body{text-align:center;max-width:300px}.olr-ended-icon{width:58px;height:58px;border:1px solid rgba(255,222,190,.22);border-radius:50%;display:grid;place-items:center;margin:0 auto 22px;color:#edaa7c}
        .olr-ended-body .olr-eyebrow{color:#e89970;font-size:9px;letter-spacing:.18em;font-weight:800}.olr-ended-body h1{font:700 34px/1.05 'Playfair Display',Georgia,serif;color:#fff0df;margin:10px 0}.olr-ended-body>p:last-of-type{font-size:12px;color:#bda898}
        .olr-primary{margin-top:18px;padding:12px 19px;border:0;border-radius:12px;background:#e98258;color:#2a1b17;font-size:12px;font-weight:800}
        .olr-collapsed{height:auto;min-height:100dvh;display:flex;align-items:flex-end;background:transparent;overflow:visible}
        .olr-collapsed .olr-inner{height:auto;min-height:76px;border-radius:22px 22px 0 0;border:1px solid rgba(246,205,164,.22);background:#30211d;padding-bottom:max(12px,env(safe-area-inset-bottom));}
        .olr-collapsed .olr-top{height:50px}.olr-collapsed .olr-broadcast,.olr-collapsed .olr-stage,.olr-collapsed .olr-prompt,.olr-collapsed .olr-speakers,.olr-collapsed .olr-requests,.olr-collapsed .olr-conversation,.olr-collapsed .olr-footer{display:none}
        .olr-shell button:focus-visible,.olr-shell input:focus-visible{outline:2px solid #ffd0a3;outline-offset:3px}
        @media(max-height:780px){.olr-broadcast{padding-top:7px}.olr-stage{height:165px;margin:6px 0 8px}.olr-orbit{width:82px;height:82px}.olr-orbit-inner{width:66px;height:66px;font-size:22px}.olr-wave{height:18px;margin-top:7px}.olr-prompt{padding:8px 10px;margin-bottom:7px}.olr-conversation{margin-top:7px;min-height:95px}.olr-requests{margin-top:7px;padding:8px 10px}.olr-avatar{width:34px;height:34px}}
        @media(max-height:900px){.olr-inner{padding-top:max(9px,env(safe-area-inset-top));padding-bottom:max(0px,env(safe-area-inset-bottom))}.olr-broadcast{padding-top:9px}.olr-title{font-size:32px}.olr-hostline{margin-top:8px}.olr-listen-count{margin-top:6px}.olr-stage{height:145px;margin:7px 0 8px}.olr-orbit{width:82px;height:82px}.olr-orbit-inner{width:66px;height:66px;font-size:22px}.olr-wave{height:19px;margin-top:7px}.olr-prompt{padding:8px 10px;margin-bottom:7px}.olr-speaker{padding:7px 3px 6px}.olr-avatar{width:34px;height:34px;margin-bottom:4px}.olr-speaker-tools{margin-top:4px}.olr-tool{height:18px;padding:0 5px;font-size:7px}.olr-requests{margin-top:7px;padding:7px 10px}.olr-request{padding:4px 0}.olr-req-avatar{width:24px;height:24px}.olr-request-actions button{width:24px;height:24px}.olr-conversation{margin-top:7px;padding:8px 10px 7px;min-height:123px}.olr-comments{min-height:17px}.olr-composer{margin-top:5px}.olr-reactions{margin-top:5px}.olr-footer{padding-top:7px;margin-top:6px}.olr-mute,.olr-end{height:39px}}
        @media(max-width:360px){.olr-inner{padding-left:13px;padding-right:13px}.olr-title{font-size:30px}.olr-stage{height:178px}.olr-speaker-name{font-size:9px}.olr-reaction{min-width:34px;padding:0 6px}}
        @media(prefers-reduced-motion:reduce){.olr-eq i{animation:none}}
      `}</style>
      <div className="olr-inner">
        <header className="olr-top">
          <button type="button" className="olr-round" aria-label={collapsed ? "Expand broadcast" : "Collapse broadcast"} onClick={() => setCollapsed((value) => !value)}><ChevronDown size={18} /></button>
          <div className="olr-wordmark" aria-label="Oldtime"><span className="olr-mark">o</span> oldtime</div>
          <div className="olr-top-actions">
            <button type="button" className="olr-round" aria-label="Share broadcast" onClick={() => { if (navigator.share) void navigator.share({ title: "Late night frequencies", text: "Listen live on Oldtime" }).catch(() => flash("Broadcast link copied")); else flash("Broadcast link copied"); }}><Share2 size={16} /></button>
            <span className="olr-live-pill"><i className="olr-dot" /> LIVE</span>
          </div>
        </header>

        <section className="olr-broadcast" aria-label="Broadcast details">
          <p className="olr-kicker">OPEN ROOM · AUDIO ONLY</p>
          <h1 className="olr-title">Late night<br />frequencies</h1>
          <div className="olr-hostline"><span className="olr-host-avatar">JO</span><span>Hosted by <strong>James Ophin</strong></span><span>·</span><span>Records &amp; memories</span></div>
          <div className="olr-listen-count"><Headphones size={13} /><strong>1,284</strong> listening along</div>
        </section>

        <section className="olr-stage" aria-label="Audio stage">
          <span className="olr-stage-label">ON AIR</span><span className="olr-stage-count"><b>{speakers.length}</b> / 04 mics</span>
          <div className="olr-orbit" aria-hidden="true"><div className="olr-orbit-inner">O.</div></div>
          <div className="olr-now"><span className="olr-eq" aria-hidden="true"><i /><i /><i /></span> James is speaking</div>
          <div className="olr-wave" aria-label="Live audio waveform">{bars.map((value, index) => <i key={index} style={{ "--level": value / 100 } as CSSProperties} />)}</div>
        </section>

        <div className="olr-prompt"><span className="olr-pin"><Pin size={13} /></span><div className="olr-prompt-copy"><span className="olr-prompt-label">Pinned by James</span><p>What song takes you straight back?</p></div><MoreHorizontal size={17} color="#d5a27e" aria-hidden="true" /></div>

        <section className="olr-speakers" aria-label="Audio speakers">
          <div className="olr-section-head"><h2>On the mic</h2><span className="olr-open">Up to four voices, together</span></div>
          <div className="olr-speaker-row">
            {speakers.map((speaker) => {
              const isMuted = speaker.id === "james" ? muted : speaker.muted;
              return <article className={`olr-speaker${speaker.active ? " is-active" : ""}`} key={speaker.id}>
                <div className={`olr-avatar olr-tone-${speaker.tone}`}>{speaker.initials}</div>
                <strong className="olr-speaker-name">{speaker.name}</strong>
                <span className="olr-speaker-role">{speaker.active && <span className="olr-eq" aria-label="Speaking"><i /><i /><i /></span>}{speaker.role}{speaker.active ? " · Live" : isMuted ? " · Muted" : ""}</span>
                {speaker.role === "Speaker" && <div className="olr-speaker-tools"><button type="button" className="olr-tool" onClick={() => setSpeakers((items) => items.map((item) => item.id === speaker.id ? { ...item, muted: !item.muted } : item))}>{isMuted ? "Unmute" : "Mute"}</button><button type="button" className="olr-tool" onClick={() => { setSpeakers((items) => items.filter((item) => item.id !== speaker.id)); flash(`${speaker.name} moved off mic`); }}>Move off</button></div>}
              </article>;
            })}
          </div>
        </section>

        {requests.length > 0 && <section className="olr-requests" aria-label="Listener requests to speak">
          <div className="olr-request-heading"><strong>Speaker requests <span style={{ color: "#efa077" }}>{requests.length}</span></strong><span>Your call</span></div>
          {requests.slice(0, 2).map((request) => <div className="olr-request" key={request.id}>
            <span className="olr-req-avatar">{request.initials}</span><div className="olr-request-copy"><strong>{request.name}</strong><span>{request.note}</span></div>
            <div className="olr-request-actions"><button type="button" className="olr-decline" aria-label={`Decline ${request.name}`} onClick={() => manageRequest(request, false)}><X size={13} /></button><button type="button" className="olr-accept" aria-label={`Invite ${request.name} to speak`} disabled={speakers.length >= 4} onClick={() => manageRequest(request, true)}><Check size={14} /></button></div>
          </div>)}
        </section>}

        <section className="olr-conversation" aria-label="Live comments">
          <div className="olr-conv-head"><h2>In the room</h2><span className="olr-comment-count">{comments.length} comments</span></div>
          <div className="olr-comments" aria-live="polite" aria-relevant="additions">
            {comments.slice(-3).map((comment) => <article className="olr-comment" key={comment.id}><span className={`olr-comment-avatar olr-tone-${comment.tone}`}>{comment.initials}</span><p><strong>{comment.name}</strong>{comment.text}</p></article>)}
          </div>
          <form className="olr-composer" onSubmit={sendComment}><input aria-label="Write a live comment" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={280} placeholder="Add to the conversation…" /><button type="submit" aria-label="Send comment" disabled={!draft.trim()}><Send size={14} /></button></form>
          <div className="olr-reactions" role="group" aria-label="Send a live reaction"><span className="olr-reactions-label">REACT</span>{reactionSet.map((reaction) => <button type="button" className="olr-reaction" key={reaction.label} aria-label={`Send ${reaction.label} reaction`} title={reaction.label} onClick={() => flash(`${reaction.label} sent`)}>{reaction.glyph}</button>)}</div>
        </section>

        <footer className="olr-footer">
          <button type="button" className={`olr-mute${muted ? " is-muted" : ""}`} onClick={() => setMuted((value) => !value)} aria-pressed={muted}>{muted ? <MicOff size={16} /> : <Mic size={16} />}{muted ? "Mic off" : "Mute mic"}</button>
          <button type="button" className="olr-mute" aria-pressed={requested} onClick={() => { setRequested((value) => !value); flash(requested ? "Speaker request withdrawn" : "Request sent to James"); }}>{requested ? <Check size={16} /> : <Volume2 size={16} />}{requested ? "Requested" : "Ask to speak"}</button>
          <button type="button" className="olr-end" onClick={() => setEnded(true)}>End live</button>
        </footer>
      </div>
      {notice && <div className="olr-status" role="status">{notice}</div>}
    </main>
  );
}
