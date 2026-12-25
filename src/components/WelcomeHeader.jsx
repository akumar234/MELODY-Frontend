import React from "react";
import { Link } from "react-router-dom";

export default function WelcomeHeader({ onAuth, user }) {
  return (
    <header className="header">
      <a href="#" className="logo">
        Melo<span>dy.</span>
      </a>
      <ul className="nav-links">
        <li><a href="#home">Home</a></li>
        <li><a href="#categories">Categories</a></li>
        <li><a href="#artists">Artists</a></li>
        <li><a href="#about">About</a></li>
      </ul>
      <div className="nav-buttons">
        {user ? (
          <>
            <Link
              to={user.role === "artist" ? "/artist" : "/music"}
              className="signup-nav"
              style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
            >
              {user.role === "artist" ? "Artist Studio →" : "Open Player →"}
            </Link>
          </>
        ) : (
          <>
            <button className="login-nav" onClick={() => onAuth("login")}>
              Login
            </button>
            <button className="signup-nav" onClick={() => onAuth("signup")}>
              Sign Up
            </button>
          </>
        )}
      </div>
    </header>
  );
}
