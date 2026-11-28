import { ArrowUpRight, ChevronDown, MessageSquareText, MousePointerClick } from 'lucide-react';

// Edit the founding offer and any public terms here before launch.
export const foundingOffer = {
  heading: 'Work with us at the start.',
  description: 'We’re taking on our first founding clients. Tell us what you need, and we’ll propose a focused first phase with a clear scope, price, and review points.',
  terms: 'We’ll discuss the terms and availability on an introductory call.',
};

const homepageChecks = [
  ['First impression', 'Open your homepage on your phone. Can you tell what the business offers and who it helps before scrolling?'],
  ['The next step', 'Find the main action. If it says “Learn more,” try a label that names what happens next, like “Request a quote.”'],
  ['The handoff', 'Send a test inquiry. Check for a confirmation on the site and verify that the message arrives in the right inbox.'],
] as const;

// Edit these studio notes as VELNORA publishes new guides.
const articles = [
  {
    tag: 'Web design', title: 'Give your homepage a five-minute test',
    summary: 'Grab your phone and go from first impression to test inquiry. You’ll have a short list of things to fix by the end.',
    body: ['Use the checklist below on your own homepage. If you know every corner of the site, ask someone new to try it while you watch.', 'Start with the earliest step where they hesitate. Fix that step, then run the same test again.'],
    action: ['#audit', 'Run a free website audit'],
  },
  {
    tag: 'Measurement', title: 'Which ad brought a real inquiry?',
    summary: 'Follow one test lead from the campaign link to your inbox before you spend on ads.',
    body: ['Agree on what makes an inquiry useful for your business. For example, a lead could be someone asking for a service you offer in an area you serve.', 'Open a tagged campaign link and submit the form yourself. Check that the inquiry reached your inbox and that its campaign source was recorded where you review leads.', 'At your first review, compare the number and quality of inquiries by campaign. Write down one change to try next so you can tell what you changed.'],
    action: ['#services-grow', 'Explore tracking and growth services'],
  },
  {
    tag: 'Working together', title: 'Feedback that gets you a better second draft',
    summary: 'A quick format for explaining what needs to change, where it happens, and why it matters.',
    body: ['Name the screen and describe what you observed. For example, “On the mobile homepage, I missed the quote button until I scrolled.”', 'Add what you want the visitor to do. “Someone who is ready to ask about pricing should be able to start from the first screen” gives the designer a clear outcome to work toward.', 'Collect feedback from your team in one thread so everyone can agree on the changes before the next draft.'],
    action: ['#dashboard-preview', 'Try the workspace demo'],
  },
] as const;

const questionGroups = [
  { title: 'Getting started', items: [
    ['What happens after I inquire?', 'We read your brief and reply by email with any questions or a time to talk. If the work is a fit, we outline the scope, timeline, and price.', '#process-step-1', 'See discovery & fit'],
    ['Can we start with one service?', 'Yes. We can start with a defined project, an audit, or a small campaign and discuss further work when it makes sense.', '#creative-sprints', 'Browse one-time sprints'],
  ] },
  { title: 'Pricing', items: [
    ['How do you price projects?', 'Pricing depends on the scope, timeline, and review needs. We explain the costs and payment terms before kickoff.', '#growth-retainers', 'See monthly plans'],
  ] },
  { title: 'Working together', items: [
    ['How do you report on progress?', 'We agree on the relevant measures at the start and use the client workspace to share updates, decisions, and next steps.', '#dashboard-preview', 'Try the workspace demo'],
    ['How are project assets handed over?', 'We share the agreed files and access at handover. The scope of work explains which source files, documentation, and rights are included.', '#process-step-6', 'See the handover step'],
  ] },
] as const;

export function StudioInsights() {
  return (
    <section id="insights" className="studio-section studio-container" aria-labelledby="insights-title">
      <div className="studio-section-intro studio-insights-intro" data-reveal><p className="studio-label">Building in public</p><h2 id="insights-title">Notes from the studio.</h2><p>Small tests and practical guides for your website, campaigns, and next design review.</p></div>
      <div className="studio-insight-grid">
        {articles.map(({ tag, title, summary, body, action }, index) => (
          <article className="studio-insight" key={title} data-reveal>
            <div className="studio-insight-content">
              <p className="studio-label">{index === 1 && <MousePointerClick size={16} aria-hidden="true" />}{index === 2 && <MessageSquareText size={16} aria-hidden="true" />}{tag}</p>
              <h3>{title}</h3><p>{summary}</p>
              {index === 0 && <fieldset className="studio-insight-checklist">
                <legend>Try it on your site</legend>
                {homepageChecks.map(([label, detail]) => <label key={label}>
                  <input type="checkbox" />
                  <span><strong>{label}</strong><span>{detail}</span></span>
                </label>)}
              </fieldset>}
              <details>
                <summary className="studio-text-link"><span>Read the note</span><span>Close the note</span><ChevronDown size={16} aria-hidden="true" /></summary>
                <div className="studio-insight-note">
                  {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                  <a href={action[0]} className="studio-text-link">{action[1]} <ArrowUpRight size={16} aria-hidden="true" /></a>
                </div>
              </details>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function StudioFAQ() {
  return (
    <section id="faq" className="studio-section studio-section-alt" aria-labelledby="faq-title">
      <div className="studio-container studio-split">
        <div className="studio-section-intro" data-reveal><p className="studio-label">FAQ</p><h2 id="faq-title">Before we start.</h2></div>
        <div className="studio-faq" data-reveal>
          {questionGroups.map(({ title, items }) => <div className="studio-faq-group" key={title}>
            <h3>{title}</h3>
            {items.map(([question, answer, href, link]) => <details key={question} name="studio-questions">
              <summary>{question} <ChevronDown size={18} aria-hidden="true" /></summary>
              <div className="studio-faq-body"><p>{answer}</p><a href={href} className="studio-text-link">{link} <ArrowUpRight size={16} aria-hidden="true" /></a></div>
            </details>)}
          </div>)}
        </div>
      </div>
    </section>
  );
}

export function StudioFooter({ homePath = '' }: { homePath?: string }) {
  return <footer className="studio-footer">
    <div className="studio-container">
      <div className="studio-footer-links">
        <a href="mailto:hello@velnora.studio">hello@velnora.studio</a>
        <nav aria-label="Footer"><a href={homePath + '#services'}>Services</a><a href={homePath + '#growth-retainers'}>Pricing</a><a href={homePath + '#process'}>Process</a><a href={homePath + '#audit'}>Free audit</a><a href={homePath + '#insights'}>Insights</a><a href={homePath + '#faq'}>FAQ</a><a href="/login">Client login</a></nav>
      </div>
      <a href={homePath + '#home'} className="studio-footer-mark" aria-label="VELNORA home">VELNORA<span>.</span></a>
      <p>© VELNORA Studio</p>
    </div>
  </footer>;
}
