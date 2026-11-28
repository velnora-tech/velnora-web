import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ProposalPayload {
  leadName: string;
  company?: string;
  email: string;
  budget?: string;
  timeline?: string;
  services?: string[];
  clientRequirements?: string;
  customScopeNotes?: string;
}

export interface ProposalResponse {
  title: string;
  targetCompany: string;
  contactPerson: string;
  executiveSummary: string;
  objectives: string[];
  deliverables: {
    category: string;
    items: string[];
    timeline: string;
  }[];
  sprintPhases: {
    phase: string;
    duration: string;
    keyMilestone: string;
    deliverables: string[];
  }[];
  investment: {
    tierName: string;
    price: string;
    billingType: string;
    scopeSummary: string;
    stripeLinkPlaceholder: string;
  }[];
  guarantees: string[];
  emailDraft: {
    subject: string;
    body: string;
  };
  formattedMarkdown: string;
}

const SYSTEM_PROMPT = `You are Velnora's Principal Growth Strategist and Technical Architect.
Velnora is an elite, data-driven digital growth agency delivering:
- Modern Web Design & React/Next.js Development (High-performance web apps, interactive 3D, conversion rate optimization)
- Organic Search & Technical SEO (Audits, keyword architecture, backlink strategy, programmatic SEO)
- Content Engine & Media Production (High-converting video, reels, carousels, brand identity kits)
- High-ROAS Paid Ads Management (Google Ads, Meta Ads, TikTok campaigns, pixel tracking)
- Real-time Revenue & Analytics Dashboards (Custom tracking, ROI reporting)

Agency Core Guarantees:
- ⚡ 48-72h Rapid Sprint First Drafts
- 👤 Private Client Workspace Portal with 1-click approvals
- 🔒 100% IP & Source Code Ownership (Zero lock-in contracts)
- 📈 Data-driven, ROI-focused milestone execution

Your task: Given the lead details, generate a comprehensive, executive-level Scope-of-Work (SOW) & Growth Proposal.

Hard constraints:
- Output MUST be valid JSON only with NO markdown fences, NO preamble.
- Output exact structure matching this JSON schema:
{
  "title": "...",
  "targetCompany": "...",
  "contactPerson": "...",
  "executiveSummary": "...",
  "objectives": ["...", "..."],
  "deliverables": [
    {
      "category": "...",
      "items": ["...", "..."],
      "timeline": "..."
    }
  ],
  "sprintPhases": [
    {
      "phase": "Sprint Phase 1: Foundation & Architecture",
      "duration": "Days 1-5",
      "keyMilestone": "...",
      "deliverables": ["...", "..."]
    }
  ],
  "investment": [
    {
      "tierName": "Core Growth Sprint",
      "price": "$...",
      "billingType": "One-time or Monthly Retainer",
      "scopeSummary": "...",
      "stripeLinkPlaceholder": "https://buy.stripe.com/velnora-growth-sprint"
    }
  ],
  "guarantees": ["100% Source Code & Asset Rights", "48-72h Initial Draft Turnaround", "Dedicated Client Workspace Portal"],
  "emailDraft": {
    "subject": "...",
    "body": "..."
  },
  "formattedMarkdown": "..."
}`;

function buildFallbackProposal(data: ProposalPayload): ProposalResponse {
  const company = data.company || 'Your Brand';
  const name = data.leadName || 'Valued Partner';
  const services = (data.services && data.services.length > 0)
    ? data.services
    : ['Full-Stack Web Design & React Dev', 'Technical & Organic SEO', 'High-ROAS Paid Media'];

  const budget = data.budget || '$3,000 - $7,500';
  const timeline = data.timeline || '2-4 Weeks';

  const markdown = `# 🌌 VELNORA GROWTH PROPOSAL & SCOPE-OF-WORK
**Prepared For:** ${name} — ${company}
**Prepared By:** Velnora Growth Architecture Team
**Target Timeline:** ${timeline} | **Estimated Investment Scope:** ${budget}

---

## 1. Executive Summary
Velnora has crafted this tailored sprint roadmap for **${company}** to engineer high-velocity digital growth, modernize web architecture, and maximize customer acquisition. Through our rapid 48-72h sprint sprints and private client portal, we ensure 100% transparency and rapid revenue execution.

## 2. Core Strategic Objectives
- Establish an authoritative, ultra-fast web presence engineered for maximum conversion.
- Implement an aggressive acquisition engine tailored for ${services.join(', ')}.
- Ensure 100% IP ownership, transparent 1-click approvals, and zero technical debt.

## 3. Scope of Deliverables & Sprints
${services.map((s, idx) => `### ${idx + 1}. ${s}
- Full design, architecture, and high-conversion implementation.
- Milestone turnaround: 48-72h for first review draft.
- Complete source code, Figma design files, and production deployments.`).join('\n\n')}

## 4. Sprint Timeline & Milestones
- **Sprint Phase 1 (Days 1–3):** Technical Architecture, Brand Alignment & Initial Creative Drafts.
- **Sprint Phase 2 (Days 4–8):** Core Execution, Responsive Build, Tracking & Integrations.
- **Sprint Phase 3 (Days 9–14):** Quality Assurance, Final 1-Click Client Signoff & Production Launch.

## 5. Investment & Terms
- **Investment Tier:** ${budget}
- **Payment Terms:** 50% Kickoff Sprint Deposit, 50% Upon Final Milestone Approval.
- **Guarantees:** 100% Full IP & Source Rights Handover • Dedicated Client Workspace • Zero Lock-In.

---
*Velnora Digital Studio • https://velnora.studio*`;

  return {
    title: `Digital Growth & Creative Sprint Proposal for ${company}`,
    targetCompany: company,
    contactPerson: name,
    executiveSummary: `Tailored growth and engineering blueprint designed for ${company} to deploy ${services.join(', ')} with rapid turnaround and measurable ROI.`,
    objectives: [
      `Accelerate ${company}'s digital revenue pipeline with modern tech stack.`,
      `Deploy rapid 48-72h sprint cycles with 1-click client approvals.`,
      `Guarantee 100% source code, Figma, and asset ownership.`,
    ],
    deliverables: services.map(s => ({
      category: s,
      items: [
        'Strategic discovery & wireframe architecture',
        'Production execution & milestone delivery',
        'Testing, performance optimization, and handoff',
      ],
      timeline: '48-72h initial draft',
    })),
    sprintPhases: [
      {
        phase: 'Sprint Phase 1: Discovery & Concept',
        duration: 'Days 1-3',
        keyMilestone: 'Initial High-Fidelity Drafts & Architecture Plan',
        deliverables: ['Creative wireframes', 'Technical architecture schema', 'Asset requirements'],
      },
      {
        phase: 'Sprint Phase 2: Core Sprint Execution',
        duration: 'Days 4-8',
        keyMilestone: 'Working Prototype & Asset Production',
        deliverables: ['Production deliverables', 'Performance optimization', 'Tracking integration'],
      },
      {
        phase: 'Sprint Phase 3: QA & Final Launch',
        duration: 'Days 9-14',
        keyMilestone: 'Production Deployment & 100% IP Handover',
        deliverables: ['Final 1-click approvals', 'Source code & Figma repositories', 'Launch signoff'],
      },
    ],
    investment: [
      {
        tierName: 'Standard Sprint Engagement',
        price: budget,
        billingType: 'Milestone / Sprint',
        scopeSummary: `Complete execution of ${services.join(', ')} with dedicated tech lead.`,
        stripeLinkPlaceholder: 'https://buy.stripe.com/velnora-growth-sprint',
      },
    ],
    guarantees: [
      '100% IP, Code & Asset Rights Handover',
      '48-72h Rapid First Draft Turnaround',
      'Private Client Portal with 1-Click Milestone Approvals',
      'Zero 6-Month Lock-In Contracts (Month-to-Month Flexibility)',
    ],
    emailDraft: {
      subject: `Velnora Growth Proposal & Scope-of-Work — ${company}`,
      body: `Hi ${name},\n\nThank you for connecting with Velnora. We've prepared a comprehensive, tailored growth proposal for ${company} focusing on ${services.join(', ')}.\n\nOur team operates in rapid 48-72h sprints with a private client portal where you can track progress and approve deliverables with 1 click.\n\nPlease review our attached proposal and milestone breakdown. Let us know if you'd like to schedule a quick 10-minute kickoff call!\n\nBest regards,\nVelnora Growth Architecture Team`,
    },
    formattedMarkdown: markdown,
  };
}

export async function POST(req: NextRequest) {
  try {
    const data: ProposalPayload = await req.json();

    if (!data.leadName && !data.email && !data.clientRequirements) {
      return NextResponse.json(
        { error: 'At least a name, email, or requirements must be provided.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your-gemini-api-key-here') {
      // Return high-quality structured fallback proposal
      return NextResponse.json(buildFallbackProposal(data));
    }

    const promptPayload = `Client Lead Information:
- Contact Name: ${data.leadName || 'Not specified'}
- Company: ${data.company || 'Not specified'}
- Email: ${data.email || 'Not specified'}
- Budget Scope: ${data.budget || 'Custom / Flexible'}
- Target Timeline: ${data.timeline || '2-4 weeks'}
- Services of Interest: ${(data.services && data.services.length > 0) ? data.services.join(', ') : 'Digital Growth, Web Dev & Marketing'}
- Client Raw Requirements / Message: ${data.clientRequirements || 'Standard growth agency engagement'}
- Custom Admin Scope Notes: ${data.customScopeNotes || 'None'}

Generate the complete JSON growth proposal matching the required schema.`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const candidateModels = [
      'gemini-2.5-flash',
      'gemini-3.5-flash',
      'gemini-3-flash-preview',
      'gemini-3.7-flash',
      'gemini-flash-latest',
    ];

    let generatedText = '';
    let success = false;

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
          },
        });
        const result = await model.generateContent([
          { text: SYSTEM_PROMPT },
          { text: promptPayload },
        ]);
        if (result && result.response) {
          generatedText = result.response.text();
          if (generatedText) {
            success = true;
            break;
          }
        }
      } catch {
        // Continue to next model
      }
    }

    if (!success || !generatedText) {
      return NextResponse.json(buildFallbackProposal(data));
    }

    try {
      // Clean possible fences
      const cleaned = generatedText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed: ProposalResponse = JSON.parse(cleaned);
      return NextResponse.json(parsed);
    } catch {
      return NextResponse.json(buildFallbackProposal(data));
    }
  } catch (err: any) {
    console.error('AI proposal route error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to generate AI proposal' },
      { status: 500 }
    );
  }
}
