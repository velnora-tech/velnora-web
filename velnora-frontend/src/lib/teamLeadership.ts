export function leadershipTier(role: string) {
  const title = role.trim().toLowerCase().replace(/[\s\u2010-\u2015-]+/g, ' ');
  if (title === 'founder') return 0;
  if (title === 'co founder' || title === 'cofounder') return 1;
  if (/^head of .+|^.+ (?:head|owner)$/.test(title)) return 2;
  return -1;
}
