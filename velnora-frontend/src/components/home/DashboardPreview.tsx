'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChartNoAxesColumn, Check, ChevronRight, Layers3, MessageSquare, Milestone } from 'lucide-react';
import './dashboard-preview.css';

const tabs = [
  { name: 'Reporting', Icon: ChartNoAxesColumn },
  { name: 'Roadmap', Icon: Milestone },
  { name: 'Messages', Icon: MessageSquare },
] as const;

const milestones = [
  { title: 'Brief agreed', status: 'Complete', description: 'The audience, scope, and goals are ready for design.', handoff: 'Approved project brief' },
  { title: 'Design in progress', status: 'In progress', description: 'The studio is preparing the homepage direction and its mobile layout.', handoff: 'Review the first design direction when it’s shared.' },
  { title: 'Homepage review', status: 'Upcoming', description: 'The client reviews the homepage before development is finalized.', handoff: 'Work through the checklist before approving the draft.' },
  { title: 'Launch planned', status: 'Upcoming', description: 'The studio tests the site and prepares the files and access for handover.', handoff: 'Approve the launch checklist.' },
] as const;
const completedCount = milestones.filter(({ status }) => status === 'Complete').length;
const homepageReview = ['The first screen explains the offer.', 'The next step is easy to find on mobile.', 'The inquiry button goes to the right place.'];

const tracking = [
  ['Qualified inquiry event', 'Configured'],
  ['Lead source tracking', 'Configured'],
  ['Mobile form check', 'Pending review'],
] as const;

const conversations = [
  {
    title: 'Homepage review',
    messages: [
      { sender: 'Studio', text: 'The first homepage draft is ready. Does the opening section speak to the audience we agreed on?' },
      { sender: 'Client', text: 'Yes. Let’s make the next step clearer on mobile.' },
    ],
    next: 'Studio to revise the homepage call to action.',
  },
  {
    title: 'Launch handover',
    messages: [
      { sender: 'Studio', text: 'Who should receive the publishing guide and the final asset folder?' },
      { sender: 'Client', text: 'Please share both with our marketing team.' },
    ],
    next: 'Studio to prepare the publishing guide and asset folder.',
  },
] as const;

function focusWithinPreview(element: HTMLElement | null) {
  if (!element) return;
  element.focus({ preventScroll: true });
  // Reveal the focused control inside its panel without scrolling the homepage.
  const roadmap = element.closest<HTMLElement>('.studio-preview-roadmap');
  const panel = roadmap && getComputedStyle(roadmap).overflowY === 'auto'
    ? roadmap
    : element.closest<HTMLElement>('[role="tabpanel"]');
  if (!panel) return;
  const control = element.getBoundingClientRect();
  const viewport = panel.getBoundingClientRect();
  if (control.bottom > viewport.bottom - 12 || control.top < viewport.top + 12) {
    panel.scrollTop += control.top - viewport.top - 12;
  }
}

function Roadmap({ onOpenThread }: { onOpenThread: (thread: number) => void }) {
  const [selected, setSelected] = useState(1);
  const [checked, setChecked] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(false);
  const firstCheck = useRef<HTMLInputElement>(null);
  const roadmap = useRef<HTMLDivElement>(null);
  const milestone = milestones[selected];
  const isReview = selected === 2;
  const complete = completedCount + Number(reviewed);
  const status = isReview && reviewed ? 'Complete' : milestone.status;

  function selectMilestone(index: number) {
    setSelected(index);
    if (roadmap.current) roadmap.current.scrollTop = 0;
  }

  return <>
    <div className="studio-preview-panel-heading">
      <div><h3>Project roadmap</h3><p>Choose a milestone to see what happens next.</p></div>
      <span className="studio-preview-count" role="status">{complete} of {milestones.length} complete</span>
    </div>
    <progress className="studio-preview-progress" value={complete} max={milestones.length} aria-label="Completed example milestones" />
    <div className="studio-preview-roadmap" ref={roadmap}>
      <ol>
        {milestones.map(({ title, status: initialStatus }, index) => {
          const itemStatus = index === 2 && reviewed ? 'Complete' : initialStatus;
          return <li key={title}>
            <button type="button" className="studio-milestone" aria-pressed={selected === index} onClick={() => selectMilestone(index)}>
              <span className="studio-milestone-node" data-state={itemStatus}>{itemStatus === 'Complete' ? <Check size={14} aria-hidden="true" /> : <span aria-hidden="true" />}</span>
              <span className="studio-milestone-title"><strong>{title}</strong><small>{itemStatus}</small></span>
              <ChevronRight className="studio-milestone-arrow" size={16} aria-hidden="true" />
            </button>
          </li>;
        })}
      </ol>
      <div className="studio-preview-inset studio-preview-milestone-detail" key={selected}>
        <div aria-live="polite">
          <span className="studio-preview-status" data-status={status}>{status}</span>
          <h4>{milestone.title}</h4>
          <p>{milestone.description}</p>
          <div className="studio-preview-next"><strong>{status === 'Complete' ? 'Delivered' : 'Next action'}</strong><p>{isReview && reviewed ? 'Homepage review approved.' : milestone.handoff}</p></div>
        </div>
        {isReview && <fieldset className="studio-preview-review">
          <legend>Homepage review checklist</legend>
          {homepageReview.map((item, index) => <label key={item}>
            <input type="checkbox" ref={index === 0 ? firstCheck : undefined} checked={checked.includes(item)} disabled={reviewed}
              onChange={(event) => {
                const isChecked = event.target.checked;
                setChecked((current) => isChecked ? [...current, item] : current.filter((value) => value !== item));
              }} />
            <span>{item}</span>
          </label>)}
          <button type="button" className="studio-button studio-button-outline"
            disabled={!reviewed && checked.length !== homepageReview.length}
            onClick={() => {
              if (reviewed) {
                setChecked([]);
                requestAnimationFrame(() => focusWithinPreview(firstCheck.current));
              }
              setReviewed(!reviewed);
            }}>
            {reviewed ? 'Reset review' : 'Mark review complete'}
          </button>
        </fieldset>}
        {selected === 1 && <button type="button" className="studio-text-link studio-preview-thread-link" onClick={() => {
          selectMilestone(2);
          requestAnimationFrame(() => focusWithinPreview(firstCheck.current));
        }}>Try the review checklist <ChevronRight size={16} aria-hidden="true" /></button>}
        {selected >= 2 && <button type="button" className="studio-text-link studio-preview-thread-link"
          onClick={() => onOpenThread(selected === 2 ? 0 : 1)}>
          Open {conversations[selected === 2 ? 0 : 1].title.toLowerCase()} <ArrowUpRight size={16} aria-hidden="true" />
        </button>}
      </div>
    </div>
  </>;
}

function Reporting() {
  return <>
    <div className="studio-preview-panel-heading"><div><h3>Reporting setup</h3><p>See what’s ready to measure before launch.</p></div></div>
    <dl className="studio-preview-report">
      <div><dt>Primary measure</dt><dd>Qualified inquiries</dd></div>
      <div><dt>Baseline</dt><dd>After launch</dd></div>
    </dl>
    <div className="studio-preview-inset studio-preview-checks">
      <h4>Measurement checklist</h4>
      <ul>{tracking.map(([name, status]) => <li key={name}>
        <span>{name}</span><span className="studio-preview-status" data-status={status}>{status}</span>
      </li>)}</ul>
    </div>
  </>;
}

function Messages({ selected, onSelect }: { selected: number; onSelect: (thread: number) => void }) {
  const conversation = conversations[selected];

  return <>
    <div className="studio-preview-panel-heading">
      <div><h3>Project messages</h3><p>Find feedback and the next action in the same thread.</p></div>
      <label className="studio-preview-thread-picker">Conversation
        <select value={selected} onChange={(event) => onSelect(Number(event.target.value))}>
          {conversations.map(({ title }, index) => <option value={index} key={title}>{title}</option>)}
        </select>
      </label>
    </div>
    <ol className="studio-preview-conversation" aria-label={conversation.title}>
      {conversation.messages.map(({ sender, text }) => <li key={sender} className="studio-preview-message" data-sender={sender}>
        <span aria-hidden="true">{sender[0]}</span><div><strong>{sender}</strong><p>{text}</p></div>
      </li>)}
    </ol>
    <div className="studio-preview-next"><strong>Next action</strong><p>{conversation.next}</p></div>
  </>;
}

export default function DashboardPreview() {
  const [active, setActive] = useState(1);
  const [thread, setThread] = useState(0);
  const ids = useId();
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  function openThread(index: number) {
    setThread(index);
    setActive(2);
    controls.current[2]?.focus({ preventScroll: true });
  }

  const tabPanels = [<Reporting key="reporting" />, <Roadmap key="roadmap" onOpenThread={openThread} />, <Messages key="messages" selected={thread} onSelect={setThread} />];

  return (
    <section id="dashboard-preview" className="studio-section studio-workspace-preview" aria-labelledby="preview-title">
      <div className="studio-container studio-workspace-layout">
        <div className="studio-section-intro studio-workspace-intro" data-reveal>
          <span className="studio-label">Client workspace</span>
          <h2 id="preview-title">See what’s moving.</h2>
          <p>Explore an example website launch. Open the review milestone to work through the checklist, see the progress update, and read the related conversation.</p>
          <Link href="/login" className="studio-text-link">Client login <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="studio-preview" data-reveal>
          <header className="studio-preview-header">
            <div className="studio-preview-project">
              <span className="studio-preview-project-icon"><Layers3 size={20} aria-hidden="true" /></span>
              <div><strong>Website launch</strong><p>Example client workspace</p></div>
            </div>
          </header>
          <div className="studio-preview-body">
            <div className="studio-preview-tabs" role="tablist" aria-label="Dashboard preview">
              {tabs.map(({ name, Icon }, index) => (
                <button key={name} ref={(element) => { controls.current[index] = element; }} type="button" role="tab"
                  id={`${ids}-tab-${index}`} aria-selected={active === index} aria-controls={`${ids}-panel-${index}`}
                  tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}
                  onKeyDown={(event) => {
                    let next: number;
                    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
                    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + tabs.length - 1) % tabs.length;
                    else if (event.key === 'Home') next = 0;
                    else if (event.key === 'End') next = tabs.length - 1;
                    else return;
                    event.preventDefault();
                    setActive(next);
                    controls.current[next]?.focus({ preventScroll: true });
                  }}><Icon size={17} aria-hidden="true" />{name}</button>
              ))}
            </div>
            <div className="studio-preview-content">
              {tabPanels.map((panel, index) => (
                <div key={tabs[index].name} id={`${ids}-panel-${index}`} role="tabpanel"
                  aria-labelledby={`${ids}-tab-${index}`} tabIndex={0} hidden={active !== index}
                  data-workspace-view={tabs[index].name.toLowerCase()} data-lenis-prevent>
                  {panel}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
