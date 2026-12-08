import { Wave } from "./components/Wave";
import { useEffect, useRef, useState } from "react";
import "./App.css";
import VoiceOverlay from "./components/VoiceOverlay";

type Route = "home" | "talk";
const read = (): Route => (location.hash.startsWith("#/talk") ? "talk" : "home");

const phases = [
  ["idle", "01 / READY", "Ready.", "A quiet room. Press the button when you want to talk."],
  ["listening", "02 / LISTENING", "She listens.", "Streaming speech-to-text follows you word by word."],
  ["thinking", "03 / THINKING", "She thinks.", "A moment to put the answer together."],
  ["speaking", "04 / SPEAKING", "She answers.", "Out loud, and you can cut in at any time."],
] as const;

function ScrollStage() {
  const ref = useRef<HTMLElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      setP(Math.min(1, Math.max(0, -r.top / total)));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  const i = Math.min(phases.length - 1, Math.floor(p * phases.length));
  const [key, label, title, text] = phases[i];
  return (
    <section
      className="scroll-stage"
      ref={ref}
      aria-label="How a conversation flows"
      style={{ ["--p" as string]: p }}
    >
      <div className={`scroll-sticky phase-${key}`}>
        <span className="scroll-label">{label}</span>
        <div className="hero-orb" aria-hidden="true">
          <span className="orb-ring r1" />
          <span className="orb-ring r2" />
          <span className="orb-ring r3" />
          <span className="orb-core">
            <span className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
            {key === "speaking" && <Wave />}
          </span>
        </div>
        <div className="scroll-copy">
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
      </div>
    </section>
  );
}

function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    let x = 0, y = 0, rx = 0, ry = 0, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      root.classList.add("cursor-on");
      root.classList.toggle(
        "cursor-hot",
        !!(e.target as Element | null)?.closest?.("a, button, summary"),
      );
      if (dot.current) dot.current.style.transform = `translate(${x}px, ${y}px)`;
    };
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`;
      raf = requestAnimationFrame(tick);
    };
    const leave = () => root.classList.remove("cursor-on");
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
      root.classList.remove("cursor-on", "cursor-hot");
    };
  }, []);
  return (
    <>
      <div className="cursor-ring" ref={ring} aria-hidden="true" />
      <div className="cursor-dot" ref={dot} aria-hidden="true" />
    </>
  );
}

const steps = [
  ["You speak", "Press the button and talk. Nothing is recorded until you do."],
  ["Nephele listens", "Streaming speech-to-text follows you word by word."],
  ["She answers out loud", "Replies stream back as voice, and you can interrupt any time."],
];
const modes = [
  ["Interview practice", "Walk through introductions, projects and tough questions."],
  ["Resume talk", "Say what you built. Hear how it sounds to a recruiter."],
  ["Career clarity", "Unsure what comes next? Think out loud with someone calm."],
];

export default function App() {
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  return (
    <div className="app-shell">
      <Cursor />
      <header className="site-header">
        <a className="wordmark" href="#/" aria-label="Nephele home">
          <img src="/nepheleIcon.png" width="32" height="32" alt="" />
          nephele<span className="wordmark-dot">.</span>
        </a>
        <nav className="site-nav" aria-label="Main">
          <a href="#/" aria-current={route === "home" ? "page" : undefined}>
            Home
          </a>
          <a href="#/talk" aria-current={route === "talk" ? "page" : undefined}>
            Talk
          </a>
        </nav>
      </header>

      {route === "talk" ? (
        <main className="talk-page">
          <h1 className="talk-title">Talk with Nephele.</h1>
          <VoiceOverlay />
        </main>
      ) : (
        <main>
          <section className="hero">
            <span className="eyebrow">YOUR PLACEMENT COMPANION</span>
            <h1>
              A little clarity.
              <br />
              <em>A lot more <span className="script">confidence</span>.</em>
            </h1>
            <p className="intro">
              Talk through interviews, resumes and what comes next. Out loud,
              at your pace, with a voice that listens.
            </p>
            <a className="cta" href="#/talk">
              Start talking
            </a>
          </section>

          <ScrollStage />

          <section className="band" aria-labelledby="how">
            <h2 id="how">How it works</h2>
            <ol className="cards">
              {steps.map(([t, d], i) => (
                <li key={t}>
                  <span className="num">0{i + 1}</span>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="band" aria-labelledby="modes">
            <h2 id="modes">Things to talk about</h2>
            <ul className="cards">
              {modes.map(([t, d]) => (
                <li key={t}>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="band proof" aria-label="About">
            <p>
              Built by students of the Cloud PeP programme and used weekly by
              30+ of them. Streaming voice, barge-in, and a calm tone, on
              purpose.
            </p>
            <a className="cta ghost" href="#/talk">
              Try it now
            </a>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <span>Built by The Cloud PeP Students</span>
        <span>Tech leads: Saravana &amp; Joshua</span>
      </footer>
    </div>
  );
}
