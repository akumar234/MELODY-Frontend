import React from "react";
export default function WelcomeBackground(props){ const {onAuth,onClose,onTogglePassword,onSubmit,onBackdrop,onMode}=props; return (<>
<div className="background"> <div className="glow one"></div> <div className="glow two"></div> <div className="glow three"></div> </div>
</>); }
