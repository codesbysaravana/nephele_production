import { useEffect, useState } from "react";
import "./App.css";
import VoiceOverlay from "./components/VoiceOverlay";

type Route = "home" | "talk";
const read = (): Route => (location.hash.startsWith("#/talk") ? "talk" : "home");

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
              <em>A lot more confidence.</em>
            </h1>
            <p className="intro">
              Talk through interviews, resumes and what comes next. Out loud,
              at your pace, with a voice that listens.
            </p>
            <a className="cta" href="#/talk">
              Start talking
            </a>
            <div className="hero-orb" aria-hidden="true">
              <span className="orb-ring r1" />
              <span className="orb-ring r2" />
              <span className="orb-ring r3" />
              <span className="orb-core">
                <img src="/nepheleIcon.png" alt="" width="96" height="96" />
              </span>
            </div>
          </section>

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
