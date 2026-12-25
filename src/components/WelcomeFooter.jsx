import React from "react";
export default function WelcomeFooter(props){ const {onAuth,onClose,onTogglePassword,onSubmit,onBackdrop,onMode}=props; return (<>
<footer className="footer"> <div className="footer-content"> <div className="footer-about"> <a href="#" className="logo">Melo<span>dy.</span></a> <p>
                Music is more than sound. It is emotion,
                connection and inspiration.
                Discover your world of music with Melody.
            </p> <div className="socials"> <a href="#">f</a> <a href="#">𝕏</a> <a href="#">◎</a> <a href="#">▶</a> </div> </div> <div className="footer-column"> <h3>Explore</h3> <a href="#home">Home</a> <a href="#categories">Music Genres</a> <a href="#artists">Artists</a> <a href="#about">About Us</a> </div> <div className="footer-column"> <h3>Account</h3> <a href="#" onClick={e=>{e.preventDefault();onAuth("login")}}>Login</a> <a href="#" onClick={e=>{e.preventDefault();onAuth("signup")}}>Sign Up</a> <a href="#" onClick={e=>{e.preventDefault();onAuth("signup")}}>Join Melody</a> </div> <div className="footer-column"> <h3>Support</h3> <a href="#">Help Center</a> <a href="#">Contact Us</a> <a href="#">Privacy Policy</a> <a href="#">Terms & Conditions</a> </div> </div> <div className="footer-bottom"> <p>© 2026 Melody Music. All Rights Reserved.</p> <p>Made with 💜 for Music Lovers</p> </div> </footer>
</>); }
