export const assistantDestinations = {
  requests: 'Creative briefs',
  messages: 'Messages',
  assets: 'Files',
  activity: 'Project activity',
  tasks: 'Tasks & support requests',
  services: 'Services',
  profile: 'Profile & security',
} as const;

export type AssistantDestination = keyof typeof assistantDestinations;

export function isAssistantDestination(value: unknown): value is AssistantDestination {
  return typeof value === 'string' && Object.hasOwn(assistantDestinations, value);
}
