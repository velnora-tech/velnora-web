import type { DepartmentItem } from '@/lib/api';

type Example = { title: string; notes: [label: string, detail: string][] };

// Editorial examples for each service type. The public API supplies actual scope and deliverables.
export const serviceExamples: Partial<Record<DepartmentItem['icon'], Example>> = {
  branding: { title: 'An identity built to travel', notes: [
    ['Starting point', 'Pick one idea customers should remember about the business.'],
    ['Design decision', 'Test whether the wordmark, type and colour express that idea on a website, social post and invoice.'],
  ] },
  web: { title: 'A page with one clear next step', notes: [
    ['First screen', 'Name the offer, say who it’s for, and make the inquiry button visible on mobile.'],
    ['Before launch', 'Send a test inquiry and check that it reaches the right inbox.'],
  ] },
  content: { title: 'One shoot, several useful assets', notes: [
    ['Shot list', 'Capture a wide product scene, close-up details and vertical footage.'],
    ['Asset plan', 'Use the wide shot on the site and edit the vertical footage for short-form social.'],
  ] },
  social: { title: 'A posting plan that answers real questions', notes: [
    ['Content idea', 'Turn a common buying question into a carousel that walks readers through the decision.'],
    ['Follow-up', 'Use the questions people ask in replies to shape the next post.'],
  ] },
  performance: { title: 'Test one change at a time', notes: [
    ['Ad variants', 'Keep the audience and landing page steady while comparing two messages.'],
    ['Check', 'Review lead quality alongside cost per inquiry before changing spend.'],
  ] },
  seo: { title: 'An example audit finding', notes: [
    ['Finding', 'Two pages answer the same search intent and link to each other inconsistently.'],
    ['Next step', 'Choose the stronger page and update internal links to point to it.'],
  ] },
  email: { title: 'A welcome sequence with a purpose', notes: [
    ['First email', 'Deliver what someone signed up for and set expectations for future messages.'],
    ['Follow-up', 'Answer one common buying question and point readers to the next step.'],
  ] },
  growth: { title: 'Find where an inquiry gets lost', notes: [
    ['Trace the path', 'Follow campaign traffic from the landing page to the confirmation screen.'],
    ['First experiment', 'If people abandon a long form, test asking for fewer details up front.'],
  ] },
};
