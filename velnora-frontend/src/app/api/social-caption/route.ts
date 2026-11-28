import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI, GoogleGenerativeAIFetchError } from '@google/generative-ai';

const SYSTEM_PROMPT = `You are the social captioning system for a digital marketing agency.
Services offered: social media posts, reel editing, carousels, logo design, brand identity kits, landing pages, business & e-commerce websites.

You will receive a raw content update describing something to post (a new poster, an offer, a completed client project, a general announcement). Turn it into ready-to-post captions for four platforms.

Rules per platform:
- Instagram: energetic tone, emoji allowed, 5-15 relevant hashtags, strong hook in the first line, end with a clear CTA (e.g. "DM to book", "Link in bio").
- LinkedIn: professional tone, frame around business value/outcome, 0-3 hashtags max, minimal emoji.
- Facebook: conversational and community-oriented, medium length, invite comments or shares.
- WhatsApp (status/broadcast): 2-3 lines max, direct and price/offer-forward, one CTA line.

Hard constraints:
- Never invent prices, discounts, or facts not present in the raw update.
- Output ONLY a JSON object, no preamble, no markdown fences, in this exact shape:
{"instagram":{"caption":"","hashtags":[]},"linkedin":{"caption":"","hashtags":[]},"facebook":{"caption":"","hashtags":[]},"whatsapp":{"caption":"","hashtags":[]}}`;

const windowMs = 60_000;
const perUserLimit = 5;
const serviceLimit = 30;
const staffRoles = new Set(['admin', 'employee', 'team']);

let windowEndsAt = 0;
let requestsInWindow = 0;
const userRequests = new Map<number, number>();

function reserveGeneration(userId: number): number {
  const now = Date.now();
  if (now >= windowEndsAt) {
    windowEndsAt = now + windowMs;
    requestsInWindow = 0;
    userRequests.clear();
  }

  const count = userRequests.get(userId) ?? 0;
  if (count >= perUserLimit || requestsInWindow >= serviceLimit) {
    return Math.ceil((windowEndsAt - now) / 1000);
  }
  userRequests.set(userId, count + 1);
  requestsInWindow++;
  return 0;
}

export async function POST(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  let user: { id?: unknown; role?: unknown };
  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    const session = await fetch(`${apiBase.replace(/\/+$/, '')}/me`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    if (session.status === 401 || session.status === 404) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    if (session.status === 403) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
    }
    if (!session.ok) throw new Error('Session verification failed');
    user = await session.json();
  } catch {
    console.error('[social-caption] Staff session verification unavailable');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  if (!user || typeof user.id !== 'number' || !Number.isSafeInteger(user.id) || user.id < 0) {
    console.error('[social-caption] Invalid staff session response');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
  if (typeof user.role !== 'string' || !staffRoles.has(user.role)) {
    return NextResponse.json({ error: 'Staff access required.' }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const rawUpdate = body?.rawUpdate;
  if (typeof rawUpdate !== 'string' || rawUpdate.trim().length < 5 || rawUpdate.length > 1500) {
    return NextResponse.json(
      { error: 'Enter an update between 5 and 1500 characters.' },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    console.error('[social-caption] Missing Gemini configuration (GEMINI_API_KEY)');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }

  const retryAfter = reserveGeneration(user.id);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: 'Too many caption requests. Try again in a minute.' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } }
    );
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const candidateModels = [
      'gemini-3.5-flash',
      'gemini-3-flash-preview',
      'gemini-3.6-flash',
      'gemini-3.7-flash',
      'gemini-2.5-flash',
      'gemini-flash-latest',
    ];
    let result = null;

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName }, { timeout: 8_000 });
        result = await model.generateContent([
          { text: SYSTEM_PROMPT },
          { text: rawUpdate.trim() },
        ]);
        if (result) break;
      } catch (error) {
        if (!(error instanceof GoogleGenerativeAIFetchError) || error.status !== 404) throw error;
        console.warn(`[social-caption] Gemini model unavailable: ${modelName}`);
      }
    }

    if (!result) {
      throw new Error('All Gemini model fallbacks failed');
    }

    const text = result.response.text().trim();

    // Strip markdown fences if the model wraps them anyway
    const clean = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(clean);

    // Validate expected shape
    const platforms = ['instagram', 'linkedin', 'facebook', 'whatsapp'] as const;
    for (const p of platforms) {
      if (!parsed[p] || typeof parsed[p].caption !== 'string' || !Array.isArray(parsed[p].hashtags)) {
        throw new Error(`Malformed response for platform: ${p}`);
      }
    }

    return NextResponse.json(parsed);
  } catch {
    console.error('[social-caption] Caption generation failed');
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
