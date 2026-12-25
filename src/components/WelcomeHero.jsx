import React from "react";
export default function WelcomeHero(props){ const {onAuth,onClose,onTogglePassword,onSubmit,onBackdrop,onMode}=props; return (<>
<section className="hero-section" id="home"> <div className="hero-content"> <div className="tag">✦ YOUR WORLD OF MUSIC</div> <h1>
            Music That<br />
            Moves Your <span>Soul.</span> </h1> <p>
            Discover your favorite songs, explore new artists
            and experience music like never before.
            Your next favorite song is waiting for you.
        </p> <button className="primary-btn" onClick={() => onAuth("signup")}>
            Get Started →
        </button> <div className="stats"> <div> <h3>10K+</h3> <p>Music Lovers</p> </div> <div> <h3>5K+</h3> <p>Songs</p> </div> <div> <h3>1K+</h3> <p>Artists</p> </div> </div> </div>  <div className="music-visual"> <div className="visual-glow"></div> <div className="music-circle"></div> <div className="orbit-dot dot-one"></div> <div className="orbit-dot dot-two"></div> <div className="visual-center"> <div className="music-icon">🎧</div> <h3>Feel The Beat</h3> <p>Music • Emotion • Life</p> </div> <div className="sound-bars"> <span></span><span></span><span></span> <span></span><span></span><span></span> <span></span><span></span><span></span> <span></span><span></span><span></span> <span></span><span></span><span></span> </div> </div> </section>
</>); }
