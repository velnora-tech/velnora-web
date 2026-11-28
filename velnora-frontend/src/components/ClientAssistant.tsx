'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { authApi, commentApi, creativeRequestApi, pricingApi, projectApi, staffWorkflowApi, type PricingItem, type User, type Project as CreatedWorkspace, type CreativeRequest, type WorkflowBrief } from '@/lib/api';
import { PortalDialog } from './PortalShell';
import { assistantDestinations, type AssistantDestination as Destination } from '@/lib/clientAssistant';

type Project = { id: number; name: string; status?: string; delivery_date?: string };
type Action = 'workspace' | 'brief' | 'message' | 'review' | 'apply-service' | 'edit-profile' | 'draft-support';
type Proposal = {
  action?: Action;
  destination?: Destination;
  company?: string;
  phone?: string;
  recordId?: number;
  title?: string;
  description?: string;
  serviceType?: string;
  message?: string;
  decision?: 'approve-design' | 'revise-design';
};

type Entry = { role: 'assistant' | 'client'; text: string };
const historyLimit = 80;

function readHistory(key: string): Entry[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(stored)) return [];
    return stored.filter((entry): entry is Entry =>
      entry && (entry.role === 'assistant' || entry.role === 'client') && typeof entry.text === 'string'
    ).slice(-historyLimit);
  } catch {
    return [];
  }
}

export default function ClientAssistant({ token, user, projects, selectedProject, onClose, onNavigate, onChange, onWorkspaceCreated, onUserUpdated, onSupportDraft }: {
  token: string;
  user: User;
  projects: Project[];
  selectedProject?: Project | null;
  onClose: () => void;
  onNavigate: (page: Destination) => void;
  onChange: () => void;
  onWorkspaceCreated: (workspace: CreatedWorkspace) => void;
  onUserUpdated: (user: User) => void;
  onSupportDraft: (projectId: number, subject: string, message: string) => void;
}) {
  const historyKey = 'velnora.assistant.history.v1.' + user.id + '.' + user.email.toLowerCase();
  const [conversation, setConversation] = useState<Entry[]>(() => readHistory(historyKey));
  const conversationLog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      if (conversation.length) window.localStorage.setItem(historyKey, JSON.stringify(conversation));
      else window.localStorage.removeItem(historyKey);
    } catch {
      // The assistant continues to work if browser storage is unavailable.
    }
    const log = conversationLog.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [conversation, historyKey]);
  const [question, setQuestion] = useState('');
  const [action, setAction] = useState<Action>();
  const [draft, setDraft] = useState<Proposal>();
  const [destination, setDestination] = useState<Destination>();
  const [services, setServices] = useState<PricingItem[]>([]);
  const [briefs, setBriefs] = useState<CreativeRequest[]>([]);
  const [reviews, setReviews] = useState<WorkflowBrief[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function reply(text: string) {
    setConversation(previous => [...previous, { role: 'assistant' as const, text }].slice(-historyLimit));
  }

  async function choose(next: Action) {
    setError('');
    setAction(undefined);
    setBusy(true);
    try {
      if (next === 'draft-support' && !projects.length) {
        reply('Create a workspace before preparing a support request.');
        return;
      }
      if (next === 'apply-service') {
        const items = (await pricingApi.list()).filter(item => item.enabled);
        setServices(items);
        if (!items.length) {
          reply('There are no services available for applications right now.');
          return;
        }
      } else if (next === 'message') {
        const response = await creativeRequestApi.list(token, { limit: 50 });
        const items = response.requests ?? [];
        setBriefs(items);
        if (!items.length) {
          reply('Create a brief first to start a conversation with your agency team.');
          return;
        }
      } else if (next === 'review') {
        const queue = await staffWorkflowApi.queue(token);
        const items = (queue ?? []).filter(item => item.phase_id === 2 && item.status === 'review' && !item.design_approved);
        setReviews(items);
        if (!items.length) {
          reply('There are no designs awaiting your approval right now.');
          return;
        }
      }
      setAction(next);
    } catch {
      setError('Could not load this action. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setQuestion('');
    setError('');
    setAction(undefined);
    setDraft(undefined);
    setDestination(undefined);
    setBusy(true);
    const message = { role: 'client', text } as const;
    setConversation(previous => [...previous, message].slice(-historyLimit));
    try {
      const response = await fetch('/api/client-assistant', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [...conversation.slice(-(historyLimit - 1)), message], projectId: selectedProject?.id }),
      });
      const result: Proposal & { reply?: string; error?: string } = await response.json();
      if (!response.ok || !result.reply) {
        setError(result.error ?? 'The assistant could not answer.');
        return;
      }
      reply(result.reply);
      setDestination(result.destination);
      if (result.action) {
        setDraft(result);
        await choose(result.action);
      }
    } catch {
      setError('Could not reach the workspace assistant. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || busy) return;
    const data = new FormData(event.currentTarget);
    const id = Number(data.get('record'));
    setBusy(true);
    setError('');
    try {
      if (action === 'draft-support') {
        const subject = String(data.get('title')).trim();
        const message = String(data.get('message')).trim();
        if (!projects.some(project => project.id === id) || !subject || !message) {
          setError('Choose a workspace and enter a subject and message.');
          return;
        }
        onSupportDraft(id, subject, message);
        return;
      }
      if (action === 'apply-service') {
        const service = services.find(item => item.id === id);
        if (!service) return;
        const deadline = String(data.get('deadline') ?? '');
        const workspace = await projectApi.createWorkspace(token, {
          name: service.name,
          requirements: String(data.get('description') ?? '').trim(),
          budget: String(data.get('budget') ?? '').trim(),
          delivery_date: deadline ? new Date(deadline).toISOString() : null,
        });
        onWorkspaceCreated(workspace);
        reply('Service application submitted · ' + service.name);
      } else if (action === 'edit-profile') {
        const name = String(data.get('title')).trim();
        if (!name) { setError('Enter your name.'); return; }
        const updated = await authApi.updateProfile({
          name,
          company: String(data.get('company')).trim(),
          phone: String(data.get('phone')).trim(),
          avatar: user.avatar,
        }, token);
        onUserUpdated(updated);
        reply('Profile updated.');
      } else if (action === 'workspace') {
        const name = String(data.get('title')).trim();
        if (!name) { setError('Enter a workspace name.'); return; }
        const workspace = await projectApi.createWorkspace(token, {
          name,
          requirements: String(data.get('description')).trim() || 'Client Workspace',
          budget: String(data.get('budget')).trim() || 'Custom Scope',
          delivery_date: null,
        });
        onWorkspaceCreated(workspace);
        reply('Workspace created · ' + workspace.name);
      } else if (action === 'brief') {
        if (id && !projects.some(project => project.id === id)) return;
        const title = String(data.get('title')).trim();
        const description = String(data.get('description')).trim();
        if (!title || !description) { setError('Enter a title and requirements.'); return; }
        data.delete('record');
        if (id) data.set('project_id', String(id));
        data.set('title', title);
        data.set('description', description);
        for (const file of data.getAll('references')) {
          if (file instanceof File && !file.size) data.delete('references');
        }
        const brief = await creativeRequestApi.create(token, data);
        reply('Brief submitted · ' + brief.title);
      } else if (action === 'message') {
        if (!briefs.some(brief => brief.id === id)) return;
        const message = String(data.get('message')).trim();
        if (!message) { setError('Enter a message.'); return; }
        const payload = new FormData();
        payload.set('message', message);
        const attachment = data.get('attachment');
        if (attachment instanceof File && attachment.size) payload.set('attachment', attachment);
        await commentApi.addForRequest(token, id, payload);
        reply('Message sent to your agency team.');
      } else {
        const brief = reviews.find(item => item.id === id);
        const decision = data.get('decision');
        if (!brief || (decision !== 'approve-design' && decision !== 'revise-design')) return;
        await staffWorkflowApi.transition(token, brief, decision);
        reply(decision === 'approve-design' ? 'Design approved.' : 'Changes requested. You can share details in Messages.');
      }
      setAction(undefined);
      onChange();
    } catch {
      setError('The action could not be completed. Check your workspace before retrying.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalDialog title="Workspace assistant" description="Uses your workspace and saved chat on this device." className="client-assistant-dialog" onDismiss={() => { if (!busy) onClose(); }}>
      <div className="client-assistant-chat" ref={conversationLog} role="log" aria-label="Assistant conversation">
        {!conversation.length && <p className="client-assistant-welcome">What can I help you with? Ask for a progress update or tell me what you’d like to do.</p>}
        {conversation.map((entry, index) => <p key={index} data-speaker={entry.role}>{entry.text}</p>)}
      </div>
      {destination && <button type="button" className="portal-secondary" disabled={busy} onClick={() => onNavigate(destination)}>
        Open {assistantDestinations[destination]}
      </button>}
      {busy && <p role="status">Working…</p>}
      {error && <p role="alert">{error}</p>}
      {action && <form key={action} className="portal-form client-assistant-form" onSubmit={submit}>
        {(action === 'brief' || action === 'review' || action === 'message') && <label>{action === 'brief' ? 'Workspace' : 'Brief'}
          <select name="record" required={action !== 'brief'} defaultValue={draft?.recordId ?? (action === 'brief' && selectedProject ? selectedProject.id : '')}>
            <option value="">{action === 'brief' ? 'No workspace' : 'Choose a brief'}</option>
            {(action === 'brief' ? projects.map(project => ({ id: project.id, title: project.name })) : action === 'message' ? briefs : reviews).map(item => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
        </label>}
        {action === 'draft-support' && <>
          <label>Workspace<select name="record" required defaultValue={draft?.recordId ?? selectedProject?.id ?? ''}>
            <option value="">Choose a workspace</option>
            {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select></label>
          <label>Subject<input name="title" defaultValue={draft?.title} required maxLength={150} /></label>
          <label>Message<textarea name="message" defaultValue={draft?.message} rows={4} required maxLength={4000} /></label>
        </>}
        {action === 'apply-service' && <>
          <label>Service<select name="record" required defaultValue={services.find(item => item.name.toLowerCase() === draft?.serviceType?.toLowerCase())?.id ?? ''}>
            <option value="">Choose a service</option>
            {services.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <label>Requirements<textarea name="description" defaultValue={draft?.description} rows={4} required maxLength={4000} /></label>
          <label>Budget<input name="budget" maxLength={100} /></label>
          <label>Target delivery<input name="deadline" type="date" /></label>
        </>}
        {action === 'edit-profile' && <>
          <label>Name<input name="title" defaultValue={draft?.title ?? user.name} required maxLength={150} /></label>
          <label>Company<input name="company" defaultValue={draft?.company ?? user.company} maxLength={150} /></label>
          <label>Phone<input name="phone" type="tel" defaultValue={draft?.phone ?? user.phone} maxLength={40} /></label>
        </>}
        {action === 'workspace' && <>
          <label>Workspace name<input name="title" defaultValue={draft?.title} required maxLength={150} /></label>
          <label>Requirements<textarea name="description" defaultValue={draft?.description} rows={4} maxLength={4000} /></label>
          <label>Budget<input name="budget" maxLength={100} /></label>
        </>}
        {action === 'brief' && <>
          <label>Title<input name="title" defaultValue={draft?.title} required maxLength={150} /></label>
          <label>Service<input name="service_type" defaultValue={draft?.serviceType} required maxLength={100} /></label>
          <label>Requirements<textarea name="description" defaultValue={draft?.description} rows={4} required maxLength={4000} /></label>
          <label>Priority<select name="priority" defaultValue="medium">
            <option value="low">Low</option><option value="medium">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
          </select></label>
          <label>Reference files<input name="references" type="file" multiple /></label>
        </>}
        {action === 'message' && <>
          <label>Message<textarea name="message" defaultValue={draft?.message} rows={4} required maxLength={4000} /></label>
          <label>Attachment<input name="attachment" type="file" /></label>
        </>}
        {action === 'review' && <label>Decision<select name="decision" required defaultValue={draft?.decision ?? ''}>
          <option value="">Choose a decision</option><option value="approve-design">Approve design</option><option value="revise-design">Request changes</option>
        </select></label>}
        <button disabled={busy} className="portal-primary">{action === 'draft-support' ? 'Review support request' : action === 'apply-service' ? 'Submit service application' : action === 'edit-profile' ? 'Save profile' : action === 'workspace' ? 'Create workspace' : action === 'brief' ? 'Submit brief' : action === 'message' ? 'Send message' : 'Confirm decision'}</button>
      </form>}
      <details className="client-assistant-links">
        <summary>Quick actions</summary>
      <div className="client-assistant-actions">
        <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('workspace'); }}>New workspace</button>
        <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('brief'); }}>New brief</button>
        <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('message'); }}>Send a message</button>
        <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('review'); }}>Review a design</button>
      </div>

        <div className="client-assistant-actions">
          <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('apply-service'); }}>Apply for a service</button>
          <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('edit-profile'); }}>Edit profile</button>
          <button type="button" className="portal-secondary" disabled={busy} onClick={() => { setDraft(undefined); void choose('draft-support'); }}>Draft support request</button>
        </div>
        <div className="client-assistant-actions">
          {([['requests', 'View briefs'], ['messages', 'Read messages'], ['assets', 'Files'], ['activity', 'Project activity'], ['tasks', 'Tasks & requests'], ['services', 'Services'], ['profile', 'Profile & security']] as const).map(([destination, label]) => (
            <button key={destination} type="button" className="portal-secondary" disabled={busy} onClick={() => onNavigate(destination)}>{label}</button>
          ))}
        </div>
        {conversation.length > 0 && <button type="button" className="portal-secondary" disabled={busy} onClick={() => {
          if (!window.confirm('Clear this assistant conversation from this device?')) return;
          setConversation([]);
          setAction(undefined);
          setDraft(undefined);
          setDestination(undefined);
          setError('');
        }}>Clear chat history</button>}
      </details>
      <form className="client-assistant-ask" onSubmit={ask}>
        <label className="sr-only" htmlFor="client-assistant-question">Ask the workspace assistant</label>
        <input id="client-assistant-question" placeholder="Ask about project status" maxLength={300} value={question} onChange={event => setQuestion(event.target.value)} />
        <button className="portal-primary" disabled={busy || !question.trim()}>Send</button>
      </form>
    </PortalDialog>
  );
}
