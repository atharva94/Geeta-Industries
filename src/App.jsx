import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, FileText, Inbox, LogOut } from 'lucide-react';
import Brand from './components/Brand';
import Landing from './Landing';
import Login from './Login';
import Inquiry from './Inquiry';
import { supabase } from './lib/supabase';
import './App.css';

const workspaceRoutes = ['invoices', 'business', 'inquiries'];
const getRoute = () => window.location.hash.slice(1) || 'home';
const InvoiceStudio = lazy(() => import('./InvoiceStudio'));
const Business = lazy(() => import('./Business'));
const Inquiries = lazy(() => import('./Inquiries'));

export default function App() {
  const [route, setRoute] = useState(getRoute);
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [authError, setAuthError] = useState('');
  const [access, setAccess] = useState(null);
  const [ownerAttempt, setOwnerAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const routeFocus = useRef(null);
  const protectedRoute = workspaceRoutes.includes(route);
  const userId = session?.user.id;
  const owner = access?.userId === userId ? access?.owner : null;
  const ownerError = access?.userId === userId ? access?.error : '';

  useEffect(() => {
    function onRouteChange() {
      setRoute(getRoute());
      if (['home', 'login', 'inquiry', ...workspaceRoutes].includes(getRoute())) window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', onRouteChange);
    return () => window.removeEventListener('hashchange', onRouteChange);
  }, []);

  useEffect(() => {
    if (['capabilities', 'workshop', 'clients', 'contact'].includes(route)) document.getElementById(route)?.scrollIntoView();
  }, [route]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      authEventReceived = true;
      if (active) {
        setSession(next);
        if (!next) setAccess(null);
        setAuthError('');
        setAuthLoading(false);
      }
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authEventReceived) return;
      if (error) setAuthError(error.message);
      else setSession(data.session);
      setAuthLoading(false);
    }).catch(error => {
      if (active) {
        setAuthError(error.message);
        setAuthLoading(false);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    supabase.from('app_owners').select('user_id').eq('user_id', userId).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setAccess({ userId, owner: data ? userId : false, error: error ? `Unable to verify owner access: ${error.message}` : '' });
      }).catch(error => {
        if (active) setAccess({ userId, owner: null, error: `Unable to verify owner access: ${error.message}` });
      });
    return () => { active = false; };
  }, [userId, ownerAttempt]);

  useEffect(() => {
    if (!authLoading && !authError && protectedRoute && !session) window.location.hash = 'login';
    if (!authLoading && route === 'login' && session) window.location.hash = 'invoices';
  }, [authLoading, authError, protectedRoute, route, session]);

  useEffect(() => {
    if (protectedRoute && !authLoading && owner === userId) routeFocus.current?.focus();
  }, [route, protectedRoute, authLoading, owner, userId]);

  async function logout() {
    setLoggingOut(true);
    setAuthError('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
      setAccess(null);
      window.location.hash = 'home';
    } catch (error) {
      setAuthError(`Could not log out: ${error.message}. Please try again.`);
    } finally {
      setLoggingOut(false);
    }
  }

  if (route === 'inquiry') return <Inquiry signedIn={Boolean(session)} />;
  if (!protectedRoute && route !== 'login') return <Landing signedIn={Boolean(session)} />;
  if (authLoading) return <div className="gi-status-page" role="status">Opening your workspace…</div>;
  if (!session) return <>{authError && <p className="gi-error" role="alert">{authError}</p>}<Login /></>;

  return (
    <div className="gi-app">
      <a className="gi-skip" href="#workspace-content" onClick={event => { event.preventDefault(); routeFocus.current?.focus(); }}>Skip to workspace</a>
      <header className="gi-workspace-header no-print">
        <Brand /><span className="gi-workspace-label">OWNER WORKSPACE</span>
        <div className="gi-account"><span>{session.user.email}</span><button className="gi-button gi-button-outline" onClick={logout} disabled={loggingOut}><LogOut size={16} aria-hidden="true" />{loggingOut ? 'Logging out…' : 'Log out'}</button></div>
      </header>
      <nav className="gi-workspace-nav no-print" aria-label="Workspace pages">
        <a href="#invoices" aria-current={route === 'invoices' ? 'page' : undefined}><FileText size={18} aria-hidden="true" /> Create invoice</a>
        <a href="#business" aria-current={route === 'business' ? 'page' : undefined}><BriefcaseBusiness size={18} aria-hidden="true" /> All business</a>
        <a href="#inquiries" aria-current={route === 'inquiries' ? 'page' : undefined}><Inbox size={18} aria-hidden="true" /> Inquiries</a>
        <a className="gi-website-link" href="#home"><ArrowLeft size={15} aria-hidden="true" /> Company website</a>
      </nav>
      {authError && <p className="gi-error gi-workspace-error" role="alert">{authError}</p>}
      <div id="workspace-content" ref={routeFocus} tabIndex={-1}>
        {ownerError ? <div className="gi-status-page"><p className="gi-error" role="alert">{ownerError}</p><button className="gi-button gi-button-dark" onClick={() => { setAccess(null); setOwnerAttempt(ownerAttempt + 1); }}>Retry access check</button></div>
          : owner === false ? <div className="gi-status-page"><h1>Owner access required</h1><p>This account is not authorised. Add your user ID to the owner table using the setup SQL, or sign in with the owner account.</p></div>
          : owner !== userId ? <div className="gi-status-page" role="status">Verifying owner access…</div>
          : <Suspense fallback={<div className="gi-status-page" role="status">Loading workspace…</div>}>
            {route === 'business' ? <Business key={userId} userId={userId} /> : route === 'inquiries' ? <Inquiries key={userId} /> : <InvoiceStudio key={userId} />}
          </Suspense>}
      </div>
    </div>
  );
}
