'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, File, MessageSquare, Paperclip, Send, X } from 'lucide-react';
import { commentApi, getApiFileUrl, isCreativeProduction, listAllCreativeRequests, type CreativeComment, type CreativeRequest, type User } from '@/lib/api';
import './creative-discussions.css';

interface CreativeDiscussionHubProps {
  token: string;
  user: User;
  initialRequestId?: number | null;
  selectedProjectId?: number | null;
  selectedProjectName?: string | null;
  onClose?: () => void;
}

const filters = {
  all: 'All statuses',
  active: 'In progress',
  review: 'In review',
  completed: 'Delivered',
} as const;

const replies = ['Approved!', 'Revision requested', 'Updated target timeline', 'Attached brand assets', 'Thank you!'];

function statusLabel(status: CreativeRequest['status']) {
  if (status === 'working') return 'In production';
  if (status === 'development') return 'In development';
  if (status === 'review') return 'In review';
  return status.charAt(0).toUpperCase() + status.slice(1).replaceAll('_', ' ');
}

function matchesStatus(status: CreativeRequest['status'], filter: keyof typeof filters) {
  switch (filter) {
    case 'active': return status === 'pending' || status === 'assigned' || isCreativeProduction(status);
    case 'review': return status === 'review' || status === 'needs_revision';
    case 'completed': return status === 'completed' || status === 'approved';
    default: return true;
  }
}

function threadDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function Thread({ brief, token, user, onBack }: { brief: CreativeRequest; token: string; user: User; onBack?: () => void }) {
  const [comments, setComments] = useState<CreativeComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sendError, setSendError] = useState('');
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const messageArea = useRef<HTMLDivElement>(null);
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const followMessages = useRef(true);
  const messageVersion = useRef(0);
  const threadHeadingId = useId();

  useEffect(() => {
    let disposed = false;
    let inFlight = false;
    async function refresh(initial = false) {
      if (inFlight) return;
      inFlight = true;
      const version = messageVersion.current;
      try {
        const result = await commentApi.listForRequest(token, brief.id);
        if (disposed || version !== messageVersion.current) return;
        setComments(result ?? []);
        setLoadError(false);
      } catch {
        if (!disposed && initial) setLoadError(true);
      } finally {
        inFlight = false;
        if (!disposed) setLoading(false);
      }
    }
    void refresh(true);
    const poll = window.setInterval(() => void refresh(), 4_000);
    return () => { disposed = true; window.clearInterval(poll); };
  }, [brief.id, token, attempt]);

  useEffect(() => {
    const area = messageArea.current;
    if (area && followMessages.current) area.scrollTop = area.scrollHeight;
  }, [comments]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || (!message.trim() && !attachment)) return;
    setSending(true);
    setSendError('');
    try {
      const data = new FormData();
      data.append('message', message);
      if (attachment) data.append('attachment', attachment);
      const saved = await commentApi.addForRequest(token, brief.id, data);
      messageVersion.current++;
      followMessages.current = true;
      setComments((current) => current.some(({ id }) => id === saved.id) ? current : [...current, {
        ...saved,
        sender_id: user.id,
        sender_name: saved.sender_name || user.name,
        sender_role: saved.sender_role || user.role,
      }]);
      setMessage('');
      setAttachment(null);
      setAttempt((value) => value + 1);
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Could not send the message.');
    } finally {
      setSending(false);
    }
  }

  const clientView = user.role === 'client';
  const showHeader = Boolean(onBack) || !clientView;

  return (
    <section className="brief-chat-thread" data-compact={!showHeader} aria-labelledby={onBack ? threadHeadingId : undefined} aria-label={onBack ? undefined : 'Brief conversation'}>
      {showHeader && <header className="brief-chat-thread-header">
        {onBack && <button type="button" className="brief-chat-back" onClick={onBack}><ArrowLeft size={17} aria-hidden="true" /> Discussions</button>}
        <div className="brief-chat-thread-title">
          <div>
            {onBack && <h3 id={threadHeadingId}>{brief.title}</h3>}
            {!clientView && <p>{onBack && '#' + brief.id + ' · '}{brief.project_name || 'General workspace'}{brief.assigned_name && ' · ' + brief.assigned_name}</p>}
          </div>
          {!clientView && <span className="brief-chat-status">{statusLabel(brief.status)}</span>}
        </div>
      </header>}
      <div className="brief-chat-messages" ref={messageArea} role="log" aria-label="Messages" data-lenis-prevent tabIndex={0}
        onScroll={(event) => {
          const area = event.currentTarget;
          followMessages.current = area.scrollHeight - area.scrollTop - area.clientHeight < 80;
        }}>
        {loading ? <p className="brief-chat-empty" role="status">Loading messages…</p>
          : loadError ? <div className="brief-chat-empty" role="alert"><p>Could not load messages.</p><button className="brief-chat-control" type="button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>
          : comments.length === 0 ? <div className="brief-chat-empty"><MessageSquare size={24} aria-hidden="true" /><strong>No messages yet</strong><p>Share feedback, a file, or an update about this brief.</p></div>
          : <ol className="brief-chat-message-list">
            {comments.map((comment) => {
              const own = Number(comment.sender_id) === Number(user.id) || Boolean(user.email && comment.sender_email === user.email);
              return (
                <li className="brief-chat-message" key={comment.id} data-own={own}>
                  <div className="brief-chat-message-meta">
                    <strong>{own ? 'You' : clientView ? 'Agency team' : comment.sender_name || comment.sender_email || 'Team member'}</strong>
                    {!own && !clientView && comment.sender_role && <span>{comment.sender_role}</span>}
                    <time dateTime={comment.created_at}>{threadDate(comment.created_at)} · {new Date(comment.created_at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</time>
                  </div>
                  <div className="brief-chat-message-content">
                    {comment.message && <p>{comment.message}</p>}
                    {comment.attachment_url && <a href={getApiFileUrl(comment.attachment_url)} target="_blank" rel="noreferrer">
                      <File size={16} aria-hidden="true" /> {comment.attachment_name || 'Attachment'}
                    </a>}
                  </div>
                </li>
              );
            })}
          </ol>}
      </div>
      <form className="brief-chat-composer" onSubmit={send}>
        {sendError && <p role="alert" className="brief-chat-error">{sendError}</p>}
        {attachment && <div className="brief-chat-attachment">
          <File size={16} aria-hidden="true" /><span>{attachment.name}</span>
          <button className="brief-chat-control brief-chat-icon" type="button" aria-label="Remove attachment" disabled={sending} onClick={() => setAttachment(null)}><X size={16} aria-hidden="true" /></button>
        </div>}
        <textarea ref={messageInput} aria-label="Message" value={message} rows={2} placeholder="Write a message…" disabled={sending}
          onChange={(event) => setMessage(event.target.value)} />
        <div className="brief-chat-compose-actions">
          <input ref={attachmentInput} type="file" hidden onChange={(event) => {
            setAttachment(event.target.files?.[0] ?? null);
            event.target.value = '';
          }} />
          <button type="button" className="brief-chat-control" disabled={sending} onClick={() => attachmentInput.current?.click()}><Paperclip size={16} aria-hidden="true" /> Attach</button>
          <details className="brief-chat-replies">
            <summary>Quick replies</summary>
            <div>
              {replies.map((reply) => <button type="button" key={reply} disabled={sending} onClick={(event) => {
                setMessage((current) => current ? `${current} ${reply}` : reply);
                event.currentTarget.closest('details')?.removeAttribute('open');
                messageInput.current?.focus();
              }}>{reply}</button>)}
            </div>
          </details>
          <button className="brief-chat-send" type="submit" disabled={sending || (!message.trim() && !attachment)}><Send size={16} aria-hidden="true" /> {sending ? 'Sending…' : 'Send'}</button>
        </div>
      </form>
    </section>
  );
}

export function BriefDiscussion({ brief, token, user }: { brief: CreativeRequest; token: string; user: User }) {
  return (
    <div className="brief-chat brief-chat-embedded">
      <Thread key={brief.id} brief={brief} token={token} user={user} />
    </div>
  );
}

export default function CreativeDiscussionHub({ token, user, initialRequestId, selectedProjectId, selectedProjectName, onClose }: CreativeDiscussionHubProps) {
  const [requests, setRequests] = useState<CreativeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState(initialRequestId);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<keyof typeof filters>('all');
  const [showThread, setShowThread] = useState(Boolean(initialRequestId));

  useEffect(() => {
    const controller = new AbortController();
    listAllCreativeRequests(token, controller.signal).then((briefs) => {
      if (controller.signal.aborted) return;
      setRequests(briefs);
      setLoadError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [token, attempt]);

  const query = search.trim().toLowerCase();
  const visible = requests.filter((brief) => {
    if (user.role === 'client' && Number(brief.client_id) !== Number(user.id)) return false;
    if (!brief.phase_id && ['employee', 'team'].includes(user.role) && brief.assigned_to && Number(brief.assigned_to) !== Number(user.id)) return false;
    if (selectedProjectId != null) {
      if (selectedProjectId > 0 ? Number(brief.project_id) !== Number(selectedProjectId) : Boolean(brief.project_id)) return false;
    } else if (selectedProjectName && brief.project_name?.toLowerCase() !== selectedProjectName.toLowerCase()) return false;
    return matchesStatus(brief.status, filter) && (!query || [
      brief.title, brief.project_name, user.role !== 'client' ? brief.assigned_name : undefined, brief.service_type, `#${brief.id}`,
    ].some((value) => value?.toLowerCase().includes(query)));
  });
  const selected = visible.find(({ id }) => id === selectedId) ?? visible[0];

  return (
    <div className="brief-chat" data-modal={Boolean(onClose)}>
      <header className="brief-chat-header">
        <h2><MessageSquare size={19} aria-hidden="true" /> Brief discussions</h2>
        {onClose && <button type="button" className="brief-chat-control brief-chat-icon" onClick={onClose} aria-label="Close discussion"><X size={19} aria-hidden="true" /></button>}
      </header>
      <div className="brief-chat-body" data-thread={Boolean(selected && showThread)}>
        <aside className="brief-chat-sidebar" aria-label="Briefs">
          <div className="brief-chat-filters">
            <input type="search" aria-label="Search discussions" placeholder="Search by brief or workspace" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label="Filter discussions by status" value={filter} onChange={(event) => setFilter(event.target.value as keyof typeof filters)}>
              {Object.entries(filters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="brief-chat-roster" data-lenis-prevent>
            {loading ? <p className="brief-chat-empty" role="status">Loading discussions…</p>
              : loadError ? <div className="brief-chat-empty" role="alert"><p>Could not load discussions.</p><button className="brief-chat-control" type="button" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>
              : visible.length === 0 ? <p className="brief-chat-empty">{query || filter !== 'all' ? 'No discussions match your filters.' : 'No briefs to discuss yet.'}</p>
              : <ul>{visible.map((brief) => (
                <li key={brief.id}>
                  <button type="button" aria-current={selected?.id === brief.id ? 'true' : undefined} onClick={() => { setSelectedId(brief.id); setShowThread(true); }}>
                    <strong>{brief.title}</strong>
                    {(user.role !== 'client' || (selectedProjectId == null && !selectedProjectName)) && <span>#{brief.id} · {brief.project_name || 'General workspace'}</span>}
                    <span className="brief-chat-roster-meta"><span>{statusLabel(brief.status)}</span><time dateTime={brief.created_at}>{threadDate(brief.created_at)}</time></span>
                  </button>
                </li>
              ))}</ul>}
          </div>
        </aside>
        {selected ? <Thread key={selected.id} brief={selected} token={token} user={user} onBack={() => setShowThread(false)} />
          : <div className="brief-chat-no-thread"><MessageSquare size={24} aria-hidden="true" /><p>Select a brief to open its discussion.</p></div>}
      </div>
    </div>
  );
}
