import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { WebsiteProfile } from '@/lib/api';
import { leadershipTier } from '@/lib/teamLeadership';
import TeamMemberCard from './TeamMemberCard';
import styles from './team.module.css';

export default function TeamTree({ members }: { members: WebsiteProfile[] }) {
  const founders = members.filter(({ role }) => leadershipTier(role) === 0);
  const coFounders = members.filter(({ role }) => leadershipTier(role) === 1);
  const heads = members.filter(({ role }) => leadershipTier(role) === 2);
  const foundingTeam = [...founders, ...coFounders];
  const reports = new Map<number, WebsiteProfile[]>();
  for (const member of members) {
    if (member.parent_id == null || leadershipTier(member.role) >= 0) continue;
    const team = reports.get(member.parent_id) ?? [];
    team.push(member);
    reports.set(member.parent_id, team);
  }

  if (!founders.length && !coFounders.length && !heads.length) {
    return <p className="studio-public-more">Leadership profiles will appear here once published.</p>;
  }

  function renderReports(parent: WebsiteProfile, ancestors: ReadonlySet<number>) {
    const directReports = reports.get(parent.id)?.filter(({ id }) => !ancestors.has(id));
    if (!directReports?.length) return null;
    return <details className={styles.branch} open>
      <summary aria-label={`Direct reports to ${parent.name}`}>
        <span>{directReports.length} direct {directReports.length === 1 ? 'report' : 'reports'}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </summary>
      <ul className={styles.reports} aria-label={`Reports to ${parent.name}`}>
        {directReports.map((member) => <li key={member.id}>
          <TeamMemberCard member={member} />
          {renderReports(member, new Set([...ancestors, member.id]))}
        </li>)}
      </ul>
    </details>;
  }

  const columns = Math.min(4, Math.max(foundingTeam.length, heads.length));

  return <div className={styles.teamLayout} data-side-links={columns <= 2}>
    <div className={styles.roster} data-columns={columns}>
    {foundingTeam.length > 0 && <section className={styles.tier}>
      <h3 className={styles.tierTitle}>Founders</h3>
      <ul className={styles.founders} data-linked={heads.length > 0 && foundingTeam.length <= 2}>
        {foundingTeam.map((member) => <li key={member.id}><TeamMemberCard member={member} /></li>)}
      </ul>
    </section>}
    {heads.length > 0 && <section className={styles.tier}>
      <h3 className={styles.tierTitle}>Department leadership</h3>
      <ul className={styles.people} data-connected={heads.length <= 4} data-peers={heads.length > 1}>
        {heads.map((member) => <li key={member.id}>
          <TeamMemberCard member={member} />
          {renderReports(member, new Set([member.id]))}
        </li>)}
      </ul>
    </section>}
    </div>
    <aside className={styles.teamNextSteps} aria-label="Working with VELNORA">
      <a className={styles.processLink} href="#process">
        <strong>See how we work <ArrowUpRight size={16} aria-hidden="true" /></strong>
        <span>Explore what you’ll get at each stage of a project.</span>
      </a>
      <a className={styles.contactLink} href="#contact">
        <strong>Tell us what you’re building <ArrowUpRight size={16} aria-hidden="true" /></strong>
        <span>Share your goals and timeline with the team.</span>
      </a>
    </aside>
  </div>;
}
