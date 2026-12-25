import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WelcomeBackground from '../components/WelcomeBackground';
import WelcomeHeader from '../components/WelcomeHeader';
import WelcomeHero from '../components/WelcomeHero';
import WelcomeCategories from '../components/WelcomeCategories';
import WelcomeArtists from '../components/WelcomeArtists';
import WelcomeWhy from '../components/WelcomeWhy';
import WelcomeCTA from '../components/WelcomeCTA';
import WelcomeFooter from '../components/WelcomeFooter';
import AuthModal from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';
import '../styles/welcome.css';

export default function WelcomePage() {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('user');
  const [open, setOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openAuth = (m) => {
    setMode(m);
    setMessage('');
    setShowPassword(false);
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const password = f.password.value;

    if (password.length < 6) {
      setMessage('Password must contain at least 6 characters.');
      return;
    }

    setSubmitting(true);
    setMessage('');

    try {
      let loggedUser;
      if (mode === 'signup') {
        const username = f.username?.value.trim() || '';
        const email = f.email?.value.trim() || '';
        if (username.length < 3) {
          setMessage('Username must contain at least 3 characters.');
          setSubmitting(false);
          return;
        }
        loggedUser = await register({ username, email, password, role });
      } else {
        const identifier = f.identifier?.value.trim() || '';
        if (!identifier) {
          setMessage('Please enter your email or username.');
          setSubmitting(false);
          return;
        }
        loggedUser = await login({ identifier, password });
      }

      setOpen(false);
      navigate(loggedUser?.role === 'artist' ? '/artist' : '/music');
    } catch (err) {
      setMessage(err.message || 'Authentication failed. Check backend connection.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('visible'));
      return;
    }
    const ob = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            ob.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    els.forEach((e) => ob.observe(e));
    return () => ob.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const symbols = ['♪', '♫', '✦', '♬'];
    const id = setInterval(() => {
      const p = document.createElement('div');
      p.className = 'particle';
      p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      p.style.left = Math.random() * 100 + 'vw';
      p.style.fontSize = 15 + Math.random() * 20 + 'px';
      p.style.animationDuration = 8 + Math.random() * 7 + 's';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 15000);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="welcome-root">
      <WelcomeBackground />
      <WelcomeHeader onAuth={openAuth} user={user} />
      <WelcomeHero onAuth={openAuth} />
      <WelcomeCategories />
      <WelcomeArtists />
      <WelcomeWhy />
      <WelcomeCTA onAuth={openAuth} />
      <WelcomeFooter onAuth={openAuth} />
      {open && (
        <AuthModal
          onClose={() => setOpen(false)}
          onTogglePassword={() => setShowPassword((v) => !v)}
          onSubmit={submit}
          onBackdrop={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          onMode={openAuth}
          mode={mode}
          role={role}
          onRoleChange={setRole}
          showPassword={showPassword}
          message={message}
          submitting={submitting}
        />
      )}
    </div>
  );
}
