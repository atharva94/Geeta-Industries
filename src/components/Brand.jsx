import { Settings2 } from 'lucide-react';

export default function Brand() {
  return (
    <a className="gi-brand" href="#home" aria-label="Geeta Industries home">
      <span className="gi-brand-mark"><Settings2 size={26} aria-hidden="true" /></span>
      <span>GEETA<span className="gi-brand-sub">INDUSTRIES</span></span>
    </a>
  );
}
