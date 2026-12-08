import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client';
import AuthHero from '../components/AuthHero';
import { useAuth } from '../context/AuthContext';

const CONTENT = {
  login: {
    title: 'Welcome back',
    subtitle: 'Log in to see your readings and reports.',
    button: 'Log in',
    altText: "Don't have an account?",
    altLink: '/register',
    altLabel: 'Sign up',
  },
  register: {
    title: 'Create your account',
    subtitle: 'It takes less than a minute.',
    button: 'Sign up',
    altText: 'Already have an account?',
    altLink: '/login',
    altLabel: 'Log in',
  },
};

/** One form for both login and registration (registration adds the name field). */
export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const isRegister = mode === 'register';
  const content = CONTENT[mode];

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await (isRegister ? register(form) : login(form));
      toast.success(isRegister ? 'Account created. Welcome to Sweety!' : 'Logged in successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <AuthHero />

      <div className="auth-panel">
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <h1>{content.title}</h1>
          <p className="muted">{content.subtitle}</p>

          {isRegister && (
            <label>
              Name
              <input name="name" value={form.name} onChange={handleChange} autoComplete="name" placeholder="Your full name" />
            </label>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
            />
          </label>

          <button className="btn btn-lg" disabled={submitting}>
            {submitting ? 'Please wait…' : content.button}
          </button>

          <p className="auth-switch">
            {content.altText} <Link to={content.altLink}>{content.altLabel}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
