import { NextRequest, NextResponse } from 'next/server';
import { ELEMENTS } from '@/lib/codex';

export const runtime = 'nodejs';

/**
 * THE ORACLE
 * ----------
 * A server-side route (key stays secret) that asks Claude to compose a short
 * myth for a freshly discovered feature, grounded in the Codex so the world's
 * mythology stays internally consistent. Called by the Codex overlay when the
 * camera dwells on something new.
 *
 * Request:  { kind, name }
 * Response: { text }
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const body = await safeJson(req);
    return NextResponse.json({ text: offlineMyth(body?.kind, body?.name), offline: true });
  }

  const { kind, name } = (await safeJson(req)) ?? {};
  const model = process.env.ORACLE_MODEL || 'claude-sonnet-4-6';

  const codex = ELEMENTS.map(
    (e) => `- ${e.title} (${e.domain}): governs ${e.symbolism.join(', ')}. ${e.myth}`
  ).join('\n');

  const system =
    'You are the Oracle of a living, evolving world — an ancient, lyrical narrator. ' +
    'You speak in 2-3 sentences of evocative, mythic prose. Never break character, ' +
    'never mention games, simulation, code, or the player. Ground every myth in the ' +
    'pantheon you are given, referencing the relevant powers by name when natural.';

  const user =
    `The world's pantheon:\n${codex}\n\n` +
    `A new feature has just been discovered: a ${kind} named "${name}". ` +
    `Compose its myth — how it came to be, which powers shaped it, what it portends.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 220,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Oracle API error:', res.status, errText);
      return NextResponse.json({ text: offlineMyth(kind, name), offline: true });
    }

    const data = await res.json();
    const text = (data.content ?? [])
      .filter((b: any) => b.type === 'text')
      .map((b: any) => b.text)
      .join('\n')
      .trim();

    return NextResponse.json({ text: text || offlineMyth(kind, name) });
  } catch (err) {
    console.error('Oracle fetch failed:', err);
    return NextResponse.json({ text: offlineMyth(kind, name), offline: true });
  }
}

async function safeJson(req: NextRequest): Promise<any | null> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

function offlineMyth(kind = 'place', name = 'the Unnamed'): string {
  const lines: Record<string, string> = {
    peak: `${name} was the last thing Khora shaped before she grew tired of the sky. She meant to smooth it down, as she had smoothed everything else, but Aëlith came and whispered that some things are more honest left unfinished. Khora set down her chisel and has not returned. The summit stands as she left it — raw, unreconciled, and true.`,
    lake: `${name} was not made. It arrived, the way grief arrives — quietly, in the lowest place available. Maren did not claim it; she recognised it. The Kin come to its edge at dusk and do not drink. They stand, and remember things they have never seen, and this is how the world passes itself forward.`,
    forest: `${name} grew in the silence after an argument between the other powers — one of the old quarrels, over water or wind or the ownership of time. Vesh said nothing, as she always does. She simply put down roots in the disputed ground and waited. By the time the others remembered what they had been fighting over, she had already forgiven them.`,
    river: `${name} does not know it is patient. It believes itself urgent, purposeful, late for something important downstream. Khora watches it carve and says nothing — she knows the river is doing her work for her, and that one day it will understand this, and slow, and become something else entirely.`,
    lineage: `${name} arrived between one season and the next, when no one was watching closely enough to name the moment of change. Aëlith carried the old form away before anyone could mourn it; what remained was neither departure nor arrival, but the breath between them — which is, some say, where all new things are born.`,
    burn: `What was here before ${name} does not need to be mourned. Vesh was clear about this. She stood at the edge of the ash while it was still warm, not in grief but in patience — the way one stands at a threshold, waiting for an invitation that is already on its way.`,
  };
  return lines[kind] ?? `${name} endures. The powers have not yet decided what it means, and in the meantime it simply exists — which is, in its own way, an act of quiet defiance.`;
}
