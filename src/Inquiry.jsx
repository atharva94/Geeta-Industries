import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Mail, Phone } from 'lucide-react';
import PublicLayout from './components/PublicLayout';
import { supabase } from './lib/supabase';
import { inquiryServices, prepareInquiry } from './lib/inquiries';
import screws from './assets/helical-screws.webp';

function InquiryField({ name, label, error, children }) {
  return <div className="gi-field"><label htmlFor={`inquiry-${name}`}>{label}</label>{children}{error && <span id={`inquiry-${name}-error`} className="gi-field-error">{error}</span>}</div>;
}

export default function Inquiry({ signedIn }) {
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const result = useRef(null);

  useEffect(() => {
    if (sent) result.current?.focus();
  }, [sent]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { values, errors: nextErrors } = prepareInquiry(Object.fromEntries(new FormData(form)));
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) {
      form.elements.namedItem(Object.keys(nextErrors)[0])?.focus();
      return;
    }
    if (!supabase) {
      setError('Online inquiries are not available yet. Please call or email us instead.');
      return;
    }
    setBusy(true);
    try {
      const { error: saveError } = await supabase.from('inquiries').insert(values);
      if (saveError) throw saveError;
      setSent(true);
    } catch (err) {
      setError(`Could not send your inquiry: ${err.message}. Your details have been kept below. Please try again or call us.`);
    } finally {
      setBusy(false);
    }
  }

  function field(name) {
    return { name, id: `inquiry-${name}`, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `inquiry-${name}-error` : undefined };
  }

  return (
    <PublicLayout signedIn={signedIn} inquiry>
      <section className="gi-container gi-inquiry-page">
        <a className="gi-back-link" href="#home"><ArrowLeft size={16} aria-hidden="true" /> Back to our workshop</a>
        <div className="gi-inquiry-grid">
          <div className="gi-inquiry-intro">
            <p className="gi-eyebrow">YOUR NEXT PART STARTS HERE</p>
            <h1>Tell us what <br />you need. <br /><span>We’ll take it <br />from here.</span></h1>
            <p>A single component, a batch of shafts or a fabrication job. Share your requirement and we’ll get in touch to discuss the work.</p>
            <img src={screws} alt="Helical screws made in the Geeta Industries workshop" width="640" height="420" />
          </div>
          <div className="gi-inquiry-panel">
            {sent ? <div className="gi-inquiry-success" ref={result} tabIndex={-1} role="status"><CheckCircle2 size={40} aria-hidden="true" /><p className="gi-eyebrow">INQUIRY RECEIVED</p><h2>Thank you for<br />getting in touch.</h2><p>Your requirement has been saved. Geeta Industries will contact you using the details you provided.</p><button className="gi-button gi-button-dark" onClick={() => { setSent(false); setErrors({}); }}>Send another inquiry</button><a className="gi-text-link" href="#home">Explore our workshop <ArrowUpRight size={16} aria-hidden="true" /></a></div>
              : <>
                <p className="gi-eyebrow">LET’S BUILD SOMETHING</p><h2>Make an inquiry</h2><p className="gi-form-hint">Fields marked * are required. No account needed.</p>
                {!supabase && <p className="gi-notice" role="status">Online inquiries are not available yet. You can still reach us by phone or email.</p>}
                <form onSubmit={submit} noValidate aria-busy={busy}>
                  {(error || Object.keys(errors).length > 0) && <p className="gi-error" role="alert">{error || 'Please check the highlighted fields and try again.'}</p>}
                  <fieldset disabled={busy} className="gi-inquiry-fields">
                    <InquiryField name="name" label="Your name *" error={errors.name}><input {...field('name')} autoComplete="name" required maxLength={120} /></InquiryField>
                    <InquiryField name="company" label="Company (optional)" error={errors.company}><input {...field('company')} autoComplete="organization" maxLength={160} /></InquiryField>
                    <div className="gi-form-grid">
                      <InquiryField name="phone" label="Phone number *" error={errors.phone}><input {...field('phone')} type="tel" autoComplete="tel" required maxLength={30} /></InquiryField>
                      <InquiryField name="email" label="Email (optional)" error={errors.email}><input {...field('email')} type="email" autoComplete="email" maxLength={254} /></InquiryField>
                    </div>
                    <InquiryField name="service" label="Type of work *" error={errors.service}><select {...field('service')} required defaultValue=""><option value="" disabled>Select the type of work</option>{inquiryServices.map(service => <option key={service}>{service}</option>)}</select></InquiryField>
                    <div className="gi-form-grid">
                      <InquiryField name="material" label="Material (optional)" error={errors.material}><input {...field('material')} placeholder="e.g. Stainless steel" maxLength={120} /></InquiryField>
                      <InquiryField name="quantity" label="Quantity (optional)" error={errors.quantity}><input {...field('quantity')} placeholder="e.g. 20 pieces" maxLength={80} /></InquiryField>
                    </div>
                    <InquiryField name="requirements" label="Tell us about your requirement *" error={errors.requirements}><textarea {...field('requirements')} rows={5} required maxLength={4000} placeholder="Part or job details, dimensions, application and any target date." /></InquiryField>
                    <p className="gi-form-hint">Have a drawing or sample? Mention it above and we’ll arrange how to share it.</p>
                    <p className="gi-form-hint">Your contact details are only visible to the Geeta Industries owner and will be used to respond to this inquiry.</p>
                    <button className="gi-button gi-button-orange gi-full-width" disabled={!supabase || busy}>{busy ? 'Sending inquiry...' : 'Send inquiry'}<ArrowUpRight size={18} aria-hidden="true" /></button>
                  </fieldset>
                </form>
              </>}
          </div>
          <div className="gi-inquiry-contact"><h2>Prefer a conversation?</h2><a href="tel:+918308050153"><Phone size={18} aria-hidden="true" /> +91 83080 50153</a><a href="mailto:vaibhav_pethkar@yahoo.co.in"><Mail size={18} aria-hidden="true" /> vaibhav_pethkar@yahoo.co.in</a><p>Dhayari, Pune · Precision machining & fabrication</p></div>
        </div>
      </section>
    </PublicLayout>
  );
}
