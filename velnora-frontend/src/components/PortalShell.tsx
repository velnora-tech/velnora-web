'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, LogOut, X } from 'lucide-react';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';
import VelnoraLogo from '@/components/VelnoraLogo';
import './portal.css';

export interface PortalSection<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
  group: string;
  description: string;
}

export function PortalPageHeading({ title, description, children }: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="portal-page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="portal-page-actions">{children}</div>}
    </div>
  );
}

export function PortalDialog({ title, description, onDismiss, children, className }: {
  title: string;
  description: string;
  onDismiss: () => void;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    dialog.showModal();
    const roots = [document.documentElement, document.body].filter((root) => !root.classList.contains('overflow-hidden'));
    roots.forEach((root) => root.classList.add('overflow-hidden'));
    return () => {
      dialog.close();
      roots.forEach((root) => root.classList.remove('overflow-hidden'));
    };
  }, []);

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      className={["portal-dialog overflow-y-auto custom-scrollbar overscroll-contain", className].filter(Boolean).join(" ")}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}
      onWheel={(event) => event.stopPropagation()}
      onTouchMove={(event) => event.stopPropagation()}
    >
      <div className="portal-dialog-inner">
        <div className="portal-dialog-heading">
          <div>
            <h2 id={`${id}-title`}>{title}</h2>
            <p id={`${id}-description`}>{description}</p>
          </div>
          <button type="button" className="portal-icon-button" onClick={onDismiss} aria-label="Close dialog">
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function PortalMetric({ label, value, icon: Icon, onClick }: {
  label: string;
  value: number;
  icon: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button type="button" className="portal-metric portal-surface" onClick={onClick}>
      <span className="portal-metric-icon"><Icon size={17} aria-hidden="true" /></span>
      <span className="portal-metric-label">{label}</span>
      <strong>{value}</strong>
      <ArrowUpRight className="portal-metric-arrow" size={16} aria-hidden="true" />
    </button>
  );
}

interface PortalShellProps<T extends string> {
  label: string;
  sections: readonly PortalSection<T>[];
  active: T;
  onSelect: (section: T) => void;
  userName?: string;
  onSignOut: () => void;
  actions?: ReactNode;
  workspaceLink?: { href: string; label: string; icon: LucideIcon };
  mobileNavigation?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function PortalShell<T extends string>({
  label, sections, active, onSelect, userName, onSignOut, actions, workspaceLink, mobileNavigation, children,
}: PortalShellProps<T>) {
  const sectionName = sections.find((section) => section.id === active)?.label;
  const displayName = userName?.trim() || label;
  const initials = displayName.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
  const groups = [...new Set(sections.map((section) => section.group))];
  function select(section: T) {
    if (section !== active) window.scrollTo({ top: 0, behavior: 'instant' });
    onSelect(section);
  }

  return (
    <div className="portal-shell">
      <a className="portal-skip" href="#portal-main">Skip to workspace content</a>
      <aside className="portal-sidebar">
        <Link href="/" className="portal-brand" aria-label="VELNORA home">
          <VelnoraLogo variant="lockup" size="sm" interactive={false} />
        </Link>
        <p className="portal-sidebar-label">{label}</p>
        <nav className="portal-nav" data-lenis-prevent aria-label={label + ' navigation'}>
          {groups.map((group) => (
            <div className="portal-nav-group" key={group} role="group" aria-label={group}>
              <p aria-hidden="true">{group}</p>
              {sections.filter((section) => section.group === group).map(({ id, label: name, icon: Icon }) => (
                <button key={id} type="button" aria-current={id === active ? 'page' : undefined} onClick={() => select(id)}>
                  <Icon size={17} aria-hidden="true" />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          ))}
          {workspaceLink && (
            <div className="portal-nav-group">
              <Link href={workspaceLink.href} className="portal-nav-link">
                <workspaceLink.icon size={17} aria-hidden="true" />
                <span>{workspaceLink.label}</span>
              </Link>
            </div>
          )}
        </nav>
        <div className="portal-account">
          <span className="portal-avatar" aria-hidden="true">{initials}</span>
          <span className="portal-account-name" title={displayName}><strong>{displayName}</strong><small>{label}</small></span>
        </div>
      </aside>

      <div className="portal-main-column">
        <header className="portal-topbar">
          <div className="portal-breadcrumb">
            <Link href="/" className="portal-mobile-brand" aria-label="VELNORA home">
              <VelnoraLogo variant="icon" size="sm" interactive={false} />
            </Link>
            <span>{label}</span>
            <span aria-hidden="true">/</span>
            <strong>{sectionName}</strong>
          </div>
          <div className="portal-header-actions">
            {actions}
            <ThemeToggle className="portal-theme-control" />
            <button type="button" onClick={onSignOut} className="portal-icon-button" aria-label="Sign out" title="Sign out">
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </header>
        {mobileNavigation ?? <nav className="portal-mobile-nav" aria-label={label + ' mobile navigation'}>
          <label>
            <span>Workspace section</span>
            <select value={active} onChange={(event) => {
              const section = sections.find(({ id }) => id === event.target.value);
              if (section) select(section.id);
            }}>
              {groups.map((group) => (
                <optgroup key={group} label={group}>
                  {sections.filter((section) => section.group === group).map(({ id, label: name }) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {workspaceLink && <Link href={workspaceLink.href}>{workspaceLink.label}</Link>}
        </nav>}
        {children}
      </div>
    </div>
  );
}
