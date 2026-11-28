import type { WebsiteProfile } from '@/lib/api';
import styles from './team.module.css';

export default function TeamMemberCard({ member }: { member: WebsiteProfile }) {
  const caption = Array.from(member.caption?.trim() ?? '').slice(0, 140).join('');
  return (
    <article className={styles.card}>
      {caption && <p className={styles.caption}>{caption}</p>}
      <div className={styles.stage}>
        <div className={styles.portrait}>
          <div className={styles.image}>
            <span aria-hidden="true">{member.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('')}</span>
            {member.photo ? (
              // Public photos can come from an approved HTTPS URL or an uploaded data URL.
              // eslint-disable-next-line @next/next/no-img-element
              <img className={styles.original} src={member.photo} alt="" loading="lazy" width={480} height={560} />
            ) : null}
            {member.cutout && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={styles.cutout} src={member.cutout} alt="" loading="lazy" width={480} height={560} />
            )}
            {(member.cutout || member.photo) && (
              <div className={styles.reflection} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={member.cutout || member.photo} alt="" loading="lazy" width={480} height={560} />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className={styles.identity}>
        {member.role && <p className={styles.role}>{member.role}</p>}
        <div className={styles.identityRow}>
          <h4>{member.name}</h4>
          {(member.linkedin_url || member.instagram_url) && <div className={styles.socialLinks}>
            {member.linkedin_url && <a href={member.linkedin_url} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} on LinkedIn`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.24v-1.05h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 1 0 0-3.36 1.68 1.68 0 0 0 0 3.36m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>}
            {member.instagram_url && <a href={member.instagram_url} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} on Instagram`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </a>}
          </div>}
        </div>
      </div>
    </article>
  );
}
