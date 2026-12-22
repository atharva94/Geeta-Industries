import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import Brand from './Brand';

const currentYear = new Date().getFullYear();

export default function PublicLayout({ signedIn, inquiry = false, children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="gi-public">
      <a className="gi-skip" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
      <header className="gi-public-header">
        <div className="gi-container gi-nav-row">
          <Brand />
          <button className="gi-icon-button gi-menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} aria-controls="public-nav" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav id="public-nav" className={`gi-public-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
            <a href="#capabilities">What we do</a>
            <a href="#workshop">Our workshop</a>
            <a href="#clients">Our clients</a>
            <a href="#contact">Contact</a>
            <a href="#inquiry" aria-current={inquiry ? 'page' : undefined}>Inquiry</a>
            <a className="gi-button gi-button-dark" href={signedIn ? '#invoices' : '#login'}>{signedIn ? 'Open workspace' : 'login'} <ArrowUpRight size={16} aria-hidden="true" /></a>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="gi-footer gi-container"><Brand /><p>Precision in every part. Pride in every job.</p><span>© {currentYear} Geeta Industries</span></footer>
    </div>
  );
}
