import { Suspense } from "react";
import { connection } from "next/server";
import EventLineup from "./events/EventLineup";
import { getEventCatalogForDisplay } from "./events/public-data";

export default function Home() {
  return (
    <Suspense fallback={<main className="home-page event-loading" role="status">Loading events...</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  const { events, warning } = await getEventCatalogForDisplay();

  return (
    <main className="home-page">
      <section className="hero" id="home">
        <div className="hero-image" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />

        <div className="hero-content">
          <div className="eyebrow">
            <span className="status-dot" />
            Department of Computer Science &amp; Engineering
          </div>
          <h1>
            <span>TECH</span>
            <span>
              SAMPRATHI<span className="title-period">.</span>
            </span>
            <span className="edition">2K27</span>
          </h1>
          <p className="hero-subtitle">
            Ideas meet the
            <br />
            energy of tomorrow.
          </p>
          <p className="hero-description">
            A celebration of curiosity, creativity, and code at Nalla Narasimha
            Reddy Education Society&apos;s Group of Institutions.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#events">
              Discover the events <span aria-hidden="true">↗</span>
            </a>
            <a className="text-link" href="#about">
              Get to know us <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="hero-footer" aria-hidden="true">
          <span>NNRG · INTEGRATED CAMPUS</span>
          <span className="hero-footer-line" />
          <span>01 — {String(events.length).padStart(2, "0")}</span>
        </div>
        <a className="scroll-cue" href="#about" aria-label="Scroll to about the fest">
          <span />
        </a>
      </section>

      <section className="intro-section" id="about">
        <div className="section-kicker">
          <span>01</span> THE GATHERING
        </div>
        <div className="intro-copy">
          <h2>
            Built for the
            <br />
            <span>curious minds.</span>
          </h2>
          <div className="intro-details">
            <p>
              Tech Samprathi brings together the makers, thinkers, and
              problem-solvers of tomorrow for a day of ideas in motion.
            </p>
            <p>
              Find your people, try something new, and make your mark at the
              Department of Computer Science &amp; Engineering.
            </p>
            <a className="inline-link" href="#events">
              Find your event <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <div className="intro-note">
          <span className="note-star">✳</span>
          <span>One campus. Many ways to create.</span>
        </div>
      </section>

      <EventLineup events={events} warning={warning} />

      <footer className="site-footer">
        <a className="brand" href="#home" aria-label="NNRG Tech Samprathi home">
          <span className="brand-wordmark">NNRG</span>
          <span className="brand-name">
            TECH SAMPRATHI <span>· CSE</span>
          </span>
        </a>
        <p>Made for what&apos;s next.</p>
        <a href="#home">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </main>
  );
}
