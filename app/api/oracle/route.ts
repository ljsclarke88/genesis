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
    peak: `${name} rose when Khora set down her chisel to rest, and Aëlith has circled its crown ever since, unwilling to leave.`,
    lake: `${name} gathered where Maren once wept, and the Kin still come to drink the memory she left behind.`,
    forest: `${name} is where Vesh forgave the longest, growing patient and green over wounds the others had forgotten.`,
    river: `${name} is Khora's slow signature, carried by the Thousand Messengers from the heights back to the Mother.`,
    lineage: `${name} are newly come, shaped by a wind that no longer blows, and they carry its memory in their restless feet.`,
    burn: `${name} marks where the Messengers struck; already Vesh leans toward the ash, for she forgives even fire.`,
  };
  return lines[kind] ?? `${name} endures, unremarked by the powers, which is its own small mercy.`;
}
