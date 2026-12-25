import React from "react";

export default function AuthModal({
  onClose,
  onTogglePassword,
  onSubmit,
  onBackdrop,
  onMode,
  mode,
  role,
  onRoleChange,
  message,
  showPassword,
  submitting,
}) {
  return (
    <div className="auth-overlay show" id="authOverlay" onClick={onBackdrop}>
      <div className="auth-card">
        <button className="close-btn" type="button" onClick={onClose}>
          ×
        </button>
        <div className="auth-logo">
          Melo<span>dy.</span>
        </div>
        <h2 id="authTitle">
          {mode === "signup" ? "Create Account" : "Welcome Back!"}
        </h2>
        <p className="auth-subtitle" id="authSubtitle">
          {mode === "signup"
            ? "Join Melody and discover your music world."
            : "Login to continue your music journey."}
        </p>
        <form id="authForm" onSubmit={onSubmit}>
          {mode === "signup" && (
            <>
              <div className="input-group">
                <label>Account Type</label>
                <div className="role-picker">
                  <button
                    type="button"
                    className={`role-btn ${role === "user" ? "active" : ""}`}
                    onClick={() => onRoleChange("user")}
                  >
                    🎧 Listener
                  </button>
                  <button
                    type="button"
                    className={`role-btn ${role === "artist" ? "active" : ""}`}
                    onClick={() => onRoleChange("artist")}
                  >
                    🎙 Artist
                  </button>
                </div>
              </div>
              <div className="input-group" id="usernameGroup">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  name="username"
                  id="username"
                  placeholder="Enter your username"
                  required
                  minLength={3}
                />
              </div>
              <div className="input-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </>
          )}

          {mode === "login" && (
            <div className="input-group">
              <label htmlFor="identifier">Email or Username</label>
              <input
                type="text"
                name="identifier"
                id="identifier"
                placeholder="Enter your email or username"
                required
              />
            </div>
          )}

          <div className="input-group">
            <label htmlFor="password">Password</label>
            <div className="password-box">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                id="password"
                placeholder="Enter your password"
                required
              />
              <span className="toggle-password" onClick={onTogglePassword}>
                {showPassword ? "HIDE" : "SHOW"}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="submit-btn"
            id="submitBtn"
            disabled={submitting}
          >
            {submitting
              ? "Connecting..."
              : mode === "signup"
              ? `Create ${role === "artist" ? "Artist" : "Listener"} Account`
              : "Login"}
          </button>
          <p className="message" id="message">
            {message}
          </p>
        </form>
        <p className="switch-text">
          {mode === "signup"
            ? "Already have an account? "
            : "Don't have an account? "}
          <span onClick={() => onMode(mode === "signup" ? "login" : "signup")}>
            {mode === "signup" ? "Login" : "Sign Up"}
          </span>
        </p>
      </div>
    </div>
  );
}
