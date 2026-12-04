import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronRight, CircleHelp, Clock3, FileText, LockKeyhole, Mail, Shield, Sparkles, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';

export function LandingPage() {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;
  return (
    <div className="landing">
      <nav className="landing-nav wrap">
        <Link className="brand-lockup landing-brand" to="/"><div className="brand-mark"><Zap size={18} /></div><div><strong>smart campus</strong><span>Campus care, connected</span></div></Link>
        <div className="landing-nav-links"><a href="#how-it-works">How it works</a><a href="#impact">Our impact</a><Link to="/login">Sign in</Link><ThemeToggle /><Link className="button button-primary button-small" to="/register">Get started <ArrowRight size={15} /></Link></div>
      </nav>
      <main>
        <section className="hero wrap">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A more thoughtful campus</div>
            <h1>Small fixes.<br /><span>Big difference.</span></h1>
            <p className="hero-description">A better way to make campus work for everyone. Report an issue, follow every update, and help build a place we’re proud to call ours.</p>
            <div className="hero-actions"><Link to="/register" className="button button-primary button-large">Make a difference <ArrowRight size={17} /></Link><a className="text-link" href="#how-it-works">See how it works <ArrowDownRight size={16} /></a></div>
            <div className="hero-proof"><div className="proof-avatars"><span>AK</span><span>RM</span><span>JS</span><span>+</span></div><p><strong>A campus that listens.</strong><br />Built for your community.</p></div>
          </div>
          <div className="hero-visual">
            <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
            <div className="hero-glow" />
            <div className="floating-pill"><span className="pill-pulse" /> Campus is looking good</div>
            <div className="mock-card">
              <div className="mock-top"><span className="mock-label">SAMPLE CAMPUS SNAPSHOT</span><span className="mock-live"><span className="online-dot" /> ROUTING</span></div>
              <div className="mock-headline">A little more<br />care, <span>every day.</span></div>
              <p className="mock-subtitle">Campus requests, handled with care.</p>
              <div className="mock-map">
                <div className="map-grid" /><div className="map-building building-a" /><div className="map-building building-b" /><div className="map-building building-c" /><div className="map-building building-d" /><div className="map-path" />
                <div className="map-pin pin-a"><span /><small>Library</small></div><div className="map-pin pin-b"><span /><small>Science block</small></div><div className="map-center"><Zap size={14} /></div>
              </div>
              <div className="mock-footer"><span><span className="mock-dot blue" /> Campus teams connected</span><span>Updates in one place <ArrowUpRight size={13} /></span></div>
            </div>
            <div className="floating-stat"><div className="stat-icon mint"><Check size={16} /></div><div><strong>Resolved with care</strong><span>Campus, a little better</span></div><span className="stat-spark">↗</span></div>
            <div className="floating-orb orb-a" /><div className="floating-orb orb-b" />
          </div>
        </section>

        <section className="trust-row wrap" id="impact"><div className="trust-caption">MADE FOR THE PEOPLE WHO MAKE A CAMPUS</div><div className="trust-items"><span><Shield size={15} /> Students first</span><span><Clock3 size={15} /> Clear updates</span><span><CircleHelp size={15} /> Real accountability</span><span><Sparkles size={15} /> Better every day</span></div></section>

        <section id="how-it-works" className="how-section">
          <div className="wrap">
            <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> SIMPLE BY DESIGN</div><h2>From “someone should”<br />to <span>“it’s taken care of.”</span></h2></div><p>Good campus care doesn’t have to be complicated. We make sure the right people know, and keep you in the loop until it’s sorted.</p></div>
            <div className="steps-grid">
              {[{n:'01',icon:FileText,title:'Tell us what’s up',text:'A leaky tap, a broken light, Wi-Fi that gave up. Share the details and we’ll take it from here.'},{n:'02',icon:Zap,title:'It finds its people',text:'Your request reaches the right campus team, so nothing gets lost in a hallway conversation.'},{n:'03',icon:Check,title:'See the difference',text:'Follow progress, get updates, and know when your report helped make campus a little better.'}].map(({n,icon:Icon,title,text}) => <article className="step-card" key={n}><div className="step-top"><span>{n}</span><Icon size={19} /></div><h3>{title}</h3><p>{text}</p><div className="step-arrow"><ChevronRight size={17} /></div></article>)}
            </div>
          </div>
        </section>
        <section className="closing-cta wrap"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR CAMPUS, YOUR VOICE</div><h2>Let’s make campus<br /><span>a little better.</span></h2></div><Link to="/register" className="button button-primary button-large">Get started <ArrowRight size={17} /></Link></section>
      </main>
      <footer className="landing-footer wrap"><Link className="brand-lockup landing-brand" to="/"><div className="brand-mark"><Zap size={17} /></div><div><strong>smart campus</strong><span>Campus care, connected</span></div></Link><span>Made for a campus that cares. © 2026</span><div><Link to="/login">Sign in</Link><Link to="/register">Create account</Link></div></footer>
    </div>
  );
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await login(values.email, values.password); navigate('/dashboard'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <AuthFrame title="Welcome back." subtitle="Sign in to pick up where you left off."><form className="auth-form" onSubmit={submit}>
    {error && <div className="alert-error">{error}</div>}
    <label>Email address<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@campus.edu" value={values.email} onChange={(e) => setValues({...values,email:e.target.value})} required /></div></label>
    <label>Password<div className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="current-password" placeholder="Your password" value={values.password} onChange={(e) => setValues({...values,password:e.target.value})} required minLength="8" /></div></label>
    <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button>
  </form><div className="auth-switch"><Link to="/forgot-password">Forgot password?</Link></div><div className="auth-switch">New to Smart Campus? <Link to="/register">Create an account <ArrowUpRight size={13} /></Link></div></AuthFrame>;
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', studentId: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await register(values); navigate('/dashboard'); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <AuthFrame title="Good to have you." subtitle="Create your student account and help make campus better."><form className="auth-form" onSubmit={submit}>
    {error && <div className="alert-error">{error}</div>}
    <label>Your name<input className="plain-input" placeholder="e.g. Maya Chen" value={values.name} onChange={(e) => setValues({...values,name:e.target.value})} required minLength="2" maxLength="80" /></label>
    <label>Campus email<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@campus.edu" value={values.email} onChange={(e) => setValues({...values,email:e.target.value})} required /></div></label>
    <label>Student ID <span className="label-optional">OPTIONAL</span><input className="plain-input" placeholder="Your campus ID" value={values.studentId} onChange={(e) => setValues({...values,studentId:e.target.value})} maxLength="40" /></label>
    <label>Password<div className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={values.password} onChange={(e) => setValues({...values,password:e.target.value})} required minLength="8" /></div></label>
    <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={16} /></button>
  </form><div className="auth-switch">Already have an account? <Link to="/login">Sign in <ArrowUpRight size={13} /></Link></div></AuthFrame>;
}

export function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await forgotPassword(email);
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <AuthFrame title="Reset your password." subtitle="Enter your account email and we’ll send reset instructions.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert-error">{error}</div>}
      {message && <div className="alert-success">{message}</div>}
      <label>Email address<div className="input-wrap"><Mail size={17} /><input type="email" autoComplete="email" placeholder="you@campus.edu" value={email} onChange={(event) => setEmail(event.target.value)} required /></div></label>
      <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'} <ArrowRight size={16} /></button>
    </form>
    <div className="auth-switch"><Link to="/login">Back to sign in <ArrowUpRight size={13} /></Link></div>
  </AuthFrame>;
}

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await resetPassword(token, password);
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <AuthFrame title="Choose a new password." subtitle="Use at least 8 characters for your new password.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert-error">{error}</div>}
      <label>New password<div className="input-wrap"><LockKeyhole size={17} /><input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(event) => setPassword(event.target.value)} required minLength="8" /></div></label>
      <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Saving…' : 'Reset password'} <ArrowRight size={16} /></button>
    </form>
  </AuthFrame>;
}

function AuthFrame({ title, subtitle, children }) {
  return <div className="auth-screen"><Link className="brand-lockup auth-brand" to="/"><div className="brand-mark"><Zap size={18} /></div><div><strong>smart campus</strong><span>Campus care, connected</span></div></Link><div className="auth-theme"><ThemeToggle /></div><motion.section className="auth-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><div className="auth-mark"><Shield size={20} /></div><div className="eyebrow">YOUR CAMPUS, CONNECTED</div><h1>{title}</h1><p>{subtitle}</p>{children}</motion.section><div className="auth-foot">A better campus starts with listening. <span>© 2026 Smart Campus</span></div></div>;
}
