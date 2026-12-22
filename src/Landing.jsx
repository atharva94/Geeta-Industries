import { ArrowDown, ArrowUpRight, Check, MapPin, Phone, Settings, Wrench } from 'lucide-react';
import PublicLayout from './components/PublicLayout';
import screws from './assets/helical-screws.webp';
import smallLathe from './assets/small-lathe.webp';
import grinding from './assets/grinding.webp';
import milling from './assets/argo-dro.webp';
import longLathe from './assets/long-lathe.webp';
import welding from './assets/welding.webp';
import workshop from './assets/workshop.webp';
import board from './assets/00a41215-6c8b-45e9-baa0-fd375a83ea65.webp';

const clients = ['Briton Carpets', 'Sumedha Enterprise', 'Bipin Engineering', 'Pari', 'Altas Capko', 'Sandwick', 'KSP Pump', 'Matheran Plant', 'Rathi Vessels and Lightnin', 'Riko Industries', 'EMS Systems'];
const services = [
  { number: '01', title: 'Precision machining', text: 'Purpose-made engineering parts in stainless steel, aluminium and a range of other materials.', icon: Settings },
  { number: '02', title: 'Screws, shafts & rollers', text: 'Helical screws, rubber roller shafts and aluminium roller shafts, made for your application.', icon: Wrench },
  { number: '03', title: 'Fabrication & machine spares', text: 'Heavy-duty fabrication, CO2 and arc welding, and spare parts for carpet and other industrial machines.', icon: Settings }
];
const machines = [
  { src: longLathe, title: 'Built for the bigger jobs', detail: '4 m between-centres machining capacity', className: 'gi-machine-wide' },
  { src: milling, title: 'Argo with DRO', detail: 'Precision control for detailed work' },
  { src: smallLathe, title: 'Small-length machining', detail: '1 m machine for versatile parts' },
  { src: welding, title: 'A complete welding setup', detail: 'CO2 welding and arc welding' }
];

export default function Landing({ signedIn }) {
  return (
    <PublicLayout signedIn={signedIn}>
        <section className="gi-hero">
          <div className="gi-container gi-hero-grid">
            <div className="gi-hero-copy">
              <p className="gi-eyebrow"><span className="gi-small-line" /> ENGINEERED IN PUNE. BUILT FOR INDUSTRY.</p>
              <h1>Small details.<br />Heavy-duty<br /><span>possibilities.</span></h1>
              <p className="gi-hero-description">From a precisely machined shaft to a heavy-duty fabrication. We make the parts that keep your business moving.</p>
              <div className="gi-hero-actions">
                <a className="gi-button gi-button-orange" href="#inquiry">Let’s talk about your project <ArrowUpRight size={19} aria-hidden="true" /></a>
                <a className="gi-text-link" href="#capabilities">Explore our capabilities <ArrowDown size={16} aria-hidden="true" /></a>
              </div>
              <div className="gi-hero-footnote"><MapPin size={15} aria-hidden="true" /> Dhayari, Pune <span /> Precision machining & fabrication</div>
            </div>
            <div className="gi-hero-visual">
              <img src={workshop} alt="Inside the Geeta Industries workshop, with machinery and helical screws in production" fetchPriority="high" />
              <div className="gi-image-topline"><span>THE WORKSHOP</span><span>DHAYARI / PUNE, INDIA</span></div>
              <div className="gi-image-caption"><span className="gi-image-cross">+</span><div>Real machines.<br /><strong>Hands-on engineering.</strong></div><span className="gi-caption-index">01 / GI</span></div>
              <div className="gi-capacity-tag"><strong>4<span>m</span></strong><span>BETWEEN-CENTRES<br />MACHINING CAPACITY</span></div>
            </div>
          </div>
        </section>

        <div className="gi-specialties" aria-label="Our specialties">
          <div className="gi-container"><span>PRECISION MACHINING</span><span aria-hidden="true">+</span><span>CUSTOM ENGINEERING PARTS</span><span aria-hidden="true">+</span><span>HEAVY-DUTY FABRICATION</span><span aria-hidden="true">+</span><span>CO2 & ARC WELDING</span></div>
        </div>

        <section className="gi-section gi-container" id="capabilities">
          <div className="gi-section-heading"><div><p className="gi-eyebrow">01 / WHAT WE DO</p><h2>Your requirement.<br />Our craftsmanship.</h2></div><p>Practical engineering, versatile materials and the right tools for the job. From individual components to demanding industrial work.</p></div>
          <div className="gi-service-grid">
            {services.map(({ number, title, text, icon: Icon }) => (
              <article className="gi-service" key={number}><div className="gi-service-top"><Icon size={28} strokeWidth={1.5} aria-hidden="true" /><span>{number}</span></div><h3>{title}</h3><p>{text}</p><a href="#inquiry" aria-label={`Discuss ${title.toLowerCase()}`}>Discuss your requirement <ArrowUpRight size={17} aria-hidden="true" /></a></article>
            ))}
          </div>
          <div className="gi-work-feature">
            <img src={screws} alt="Custom helical screws manufactured at Geeta Industries" loading="lazy" />
            <div><p className="gi-eyebrow">MADE FOR YOUR APPLICATION</p><h3>Not off the shelf.<br />Made to fit.</h3><p>Helical screws, stainless-steel parts, roller shafts and machine spares. Tell us the material, dimensions and application. We’ll discuss how to bring it to life.</p><div className="gi-materials"><span>Stainless steel</span><span>Aluminium</span><span>Custom materials</span></div></div>
          </div>
        </section>

        <section className="gi-workshop-section" id="workshop">
          <div className="gi-container gi-section">
            <div className="gi-section-heading"><div><p className="gi-eyebrow">02 / OUR WORKSHOP</p><h2>The tools. The skill.<br />The work behind it.</h2></div><p>A hands-on workshop equipped for long-length machining, detailed components and robust fabrication.</p></div>
            <div className="gi-machine-grid">{machines.map(machine => <figure key={machine.title} className={machine.className || ''}><img src={machine.src} alt={machine.title} loading="lazy" /><figcaption><h3>{machine.title}</h3><p>{machine.detail}</p></figcaption></figure>)}</div>
            <div className="gi-experience"><img src={grinding} alt="Grinding equipment in the workshop" loading="lazy" /><div><h3>Experience that goes beyond our floor.</h3><p>Our earlier machine experience includes radial drilling, grinding, 1,700 mm diameter work and 3 m HMT machining.</p></div><Check size={28} aria-hidden="true" /></div>
          </div>
        </section>

        <section className="gi-section gi-container gi-clients-section" id="clients">
          <p className="gi-eyebrow">03 / OUR CLIENTS</p><h2>Part of their process.<br />Proud to be part of their progress.</h2>
          <p className="gi-section-intro">Working with businesses across manufacturing, engineering and industrial applications.</p>
          <div className="gi-client-list">{clients.map(client => <span key={client}>{client}</span>)}</div>
        </section>

        <section className="gi-contact-section" id="contact">
          <div className="gi-container gi-contact-grid">
            <div><p className="gi-eyebrow">04 / LET’S BUILD SOMETHING</p><h2>Have a part in mind?<br />Let’s get to work.</h2><p>Bring your drawing, sample or requirement. Let’s find the right engineering solution together.</p><a className="gi-button gi-button-orange" href="tel:+918308050153"><Phone size={18} aria-hidden="true" /> Call +91 83080 50153 <ArrowUpRight size={18} aria-hidden="true" /></a><a className="gi-contact-email" href="mailto:vaibhav_pethkar@yahoo.co.in">vaibhav_pethkar@yahoo.co.in <ArrowUpRight size={16} aria-hidden="true" /></a></div>
            <div className="gi-visit"><img src={board} alt="Geeta Industries workshop signboard with address and contact information" loading="lazy" /><h3><MapPin size={18} aria-hidden="true" /> Visit our workshop</h3><p>S. No. 152, Dhayari, Barangani Mala,<br />DSK-Nanded Phata Road, Opp. Bharat Gas Godown,<br />Pune, Maharashtra 411041.</p></div>
          </div>
        </section>
    </PublicLayout>
  );
}
