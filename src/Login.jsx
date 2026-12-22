import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import Brand from './components/Brand';
import { configurationError, supabase } from './lib/supabase';
import workshop from './assets/long-lathe.webp';

export default function Login() {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: form.get('email').trim(),
        password: form.get('password')
      });
      if (authError) throw authError;
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="gi-login">
      <div className="gi-login-story"><img src={workshop} alt="Long-length machining equipment at Geeta Industries" /><div><Brand /><p className="gi-eyebrow">THE GEETA INDUSTRIES WORKSPACE</p><p className="gi-login-story-title">Good work.<br />All accounted for.</p><p>From the workshop floor to the final invoice.<br />Your business, in one place.</p></div></div>
      <div className="gi-login-panel">
        <a className="gi-back-link" href="#home"><ArrowLeft size={17} aria-hidden="true" /> Back to website</a>
        <div className="gi-login-form">
          <span className="gi-login-icon"><LockKeyhole size={25} aria-hidden="true" /></span>
          <p className="gi-eyebrow">OWNER WORKSPACE</p><h1>Welcome back.</h1><p>Sign in to manage your invoices and business.</p>
          {!supabase && <div className="gi-notice" role="status"><strong>Supabase setup needed</strong><p>{configurationError || 'Add your project URL and public publishable key to the environment, run the supplied database SQL, then restart the app. Login will be available once configured.'}</p></div>}
          <form onSubmit={signIn}>
            <label className="gi-field">Email address<input name="email" type="email" autoComplete="username" placeholder="Your owner email" required disabled={!supabase || busy} /></label>
            <label className="gi-field">Password<span className="gi-password"><input name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" required disabled={!supabase || busy} /><button type="button" className="gi-icon-button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
            <p className="gi-session-note"><ShieldCheck size={16} aria-hidden="true" /> Stay signed in on this device until you log out.</p>
            {error && <p className="gi-error" role="alert">{error}</p>}
            <button className="gi-button gi-button-dark gi-full-width" disabled={!supabase || busy}>{busy ? 'Signing in…' : 'Sign in to workspace'} <ArrowUpRight size={18} aria-hidden="true" /></button>
          </form>
          <p className="gi-login-help">Private owner access. For password help, use your Supabase project’s user management.</p>
        </div>
        <p className="gi-login-bottom">GEETA INDUSTRIES <span>ENGINEERED IN PUNE</span></p>
      </div>
    </main>
  );
}
