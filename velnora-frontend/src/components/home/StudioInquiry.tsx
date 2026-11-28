'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { contactApi } from '@/lib/api';
import InquiryVerification from '@/components/InquiryVerification';

const goals = [
  ['create', 'Build or refresh a brand or website'],
  ['market', 'Reach more of the right people'],
  ['grow', 'Turn more interest into inquiries or sales'],
  ['other', 'Work out the right starting point'],
] as const;

const blank = { goal: '', budget: '', timeline: '', name: '', email: '', company: '', message: '' };

export default function StudioInquiry({ founding = false, service }: { founding?: boolean; service?: { name: string; goal: string } }) {
  const [form, setForm] = useState(() => ({ ...blank, goal: service?.goal ?? '' }));
  const [step, setStep] = useState(founding ? 2 : 0);
  const [token, setToken] = useState('');
  const [verificationKey, setVerificationKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [started, setStarted] = useState(!founding);
  const [error, setError] = useState('');
  const [requestedService, setRequestedService] = useState<{ name: string; budget?: string } | null>(service ?? null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const prefix = founding ? 'founding' : 'contact';

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    heading.current?.focus();
  }, [step, sent, started]);

  useEffect(() => {
    if (founding) return;
    const select = (event: Event) => {
      const goal = (event as CustomEvent<string>).detail;
      if (!goals.some(([id]) => id === goal)) return;
      setForm((current) => ({ ...current, goal }));
    };
    const selectService = (event: Event) => {
      const service = (event as CustomEvent<{ name: string; goal?: string; budget?: string }>).detail;
      if (!service?.name) return;
      setRequestedService({ name: service.name, budget: service.budget });
      if (goals.some(([id]) => id === service.goal)) {
        setForm((current) => ({ ...current, goal: service.goal ?? current.goal }));
      }
    };
    window.addEventListener('studio_inquiry_goal', select);
    window.addEventListener('studio_inquiry_service', selectService);
    return () => {
      window.removeEventListener('studio_inquiry_goal', select);
      window.removeEventListener('studio_inquiry_service', selectService);
    };
  }, [founding]);

  function update(key: keyof typeof blank, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function changeStep(index: number) {
    setError('');
    setToken('');
    moveFocus.current = true;
    setStep(index);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (step < 2) { changeStep(step + 1); return; }
    if (!token) { setError('Complete the verification before sending.'); return; }
    setError('');
    setBusy(true);
    try {
      await contactApi.submit({
        name: form.name.trim(), email: form.email.trim(), company: form.company.trim(),
        budget: form.budget.trim() || undefined, timeline: form.timeline || undefined,
        message: founding ? `Founding-client inquiry\n\n${form.message.trim()}`
          : [
            `Goal: ${goals.find(([id]) => id === form.goal)?.[1] ?? 'Explore a project'}`,
            requestedService && `Requested service: ${requestedService.name}`,
            requestedService?.budget && `Listed price: ${requestedService.budget}`,
            form.message.trim(),
          ].filter(Boolean).join('\n'),
        turnstile_token: token,
      });
      moveFocus.current = true;
      setSent(true);
    } catch {
      setError('We could not send your inquiry. Try again or email hello@velnora.studio.');
      setToken('');
      setVerificationKey((key) => key + 1);
    } finally { setBusy(false); }
  }

  if (!started) return <button className="studio-button" type="button" onClick={() => { moveFocus.current = true; setStarted(true); }}>Apply as a founding client <ArrowUpRight size={17} aria-hidden="true" /></button>;
  if (sent) return <div className="studio-inquiry-card"><h3 tabIndex={-1} ref={heading}>Your inquiry is in.</h3><p>We’ll read what you shared and reply by email with questions or a time to talk. We’ll agree on scope and pricing before any work starts.</p></div>;
  return (
    <form className="studio-form studio-inquiry-card" onSubmit={submit}>
      {!founding && <ol className="studio-form-steps" aria-label="Inquiry steps">
        {['Goal', 'Budget & timing', 'Contact'].map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined}>{index + 1}. {label}</li>)}
      </ol>}
      <h3 tabIndex={-1} ref={heading}>{founding ? 'Tell us what you’re building' : ['What do you want to achieve?', 'What are you planning for?', 'Where can we reach you?'][step]}</h3>
      {requestedService && <div className="studio-requested-service">
        <p><strong>Selected service</strong> {requestedService.name}{requestedService.budget && ` · ${requestedService.budget}`}</p>
        <button type="button" className="studio-text-link" onClick={() => setRequestedService(null)}>Clear</button>
      </div>}
      {step === 0 && <fieldset className="studio-goals">
        <legend className="sr-only">Choose a primary goal</legend>
        {goals.map(([id, label]) => <label key={id}><input type="radio" name="goal" value={id} checked={form.goal === id} required onChange={() => update('goal', id)} />{label}</label>)}
      </fieldset>}
      {step === 1 && <>
        <label htmlFor={`${prefix}-budget`}>Estimated budget (optional)</label>
        <input id={`${prefix}-budget`} value={form.budget} maxLength={90} placeholder="Include currency, or leave blank" onChange={(event) => update('budget', event.target.value)} />
        <label htmlFor={`${prefix}-timeline`}>When would you like to start?</label>
        <select id={`${prefix}-timeline`} required value={form.timeline} onChange={(event) => update('timeline', event.target.value)}>
          <option value="">Select a timeline</option><option>As soon as possible</option><option>In the next month</option><option>In one to three months</option><option>Still exploring</option>
        </select>
      </>}
      {step === 2 && <>
        {!founding && <div className="studio-inquiry-summary">
          <dl>
            <div><dt>Goal</dt><dd>{goals.find(([id]) => id === form.goal)?.[1]}</dd></div>
            <div><dt>Budget</dt><dd>{form.budget.trim() || 'Open to discussion'}</dd></div>
            <div><dt>Timing</dt><dd>{form.timeline}</dd></div>
          </dl>
          <div>
            <button type="button" className="studio-text-link" aria-label="Edit your goal" onClick={() => changeStep(0)}>Edit goal</button>
            <button type="button" className="studio-text-link" onClick={() => changeStep(1)}>Edit budget &amp; timing</button>
          </div>
        </div>}
        <div className="studio-form-columns">
          <label>Name<input required autoComplete="name" value={form.name} maxLength={120} onChange={(event) => update('name', event.target.value)} /></label>
          <label>Email<input type="email" required autoComplete="email" value={form.email} maxLength={254} onChange={(event) => update('email', event.target.value)} /></label>
        </div>
        {!founding && <label>Company (optional)<input autoComplete="organization" value={form.company} maxLength={120} onChange={(event) => update('company', event.target.value)} /></label>}
        <label>{founding ? 'What would you like help with?' : 'Anything we should know? (optional)'}
          <textarea rows={3} required={founding} value={form.message} maxLength={1800} onChange={(event) => update('message', event.target.value)} />
        </label>
        <InquiryVerification key={verificationKey} onTokenChange={setToken} />
      </>}
      {error && <p className="studio-form-feedback" role="alert">{error}</p>}
      <div className="studio-form-actions">
        {!founding && step > 0 && <button className="studio-button studio-button-outline" type="button" onClick={() => changeStep(step - 1)} disabled={busy}><ArrowLeft size={17} aria-hidden="true" /> Back</button>}
        <button className="studio-button" type="submit" disabled={busy || (step === 2 && !token)}>
          {busy ? 'Sending…' : step === 2 ? 'Send inquiry' : 'Continue'} {step === 2 ? <ArrowUpRight size={17} aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
}
