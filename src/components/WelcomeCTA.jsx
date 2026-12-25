import React from "react";
export default function WelcomeCTA(props){ const {onAuth,onClose,onTogglePassword,onSubmit,onBackdrop,onMode}=props; return (<>
<section className="cta reveal"> <div className="cta-box"> <h2>Ready to Feel the Music?</h2> <p>Join Melody today and start your musical journey.</p> <button onClick={() => onAuth("signup")}>
            Create Your Account →
        </button> </div> </section>
</>); }
