'use client';

import { useEffect, useRef } from 'react';
import { useWorld } from '@/lib/store';

export default function CodexOverlay() {
  const focused = useWorld((s) => s.focused);
  const discoveries = useWorld((s) => s.discoveries);
  const oracleText = useWorld((s) => s.oracleText);
  const loading = useWorld((s) => s.oracleLoading);
  const timeOfDay = useWorld((s) => s.timeOfDay);
  const wind = useWorld((s) => s.windStrength);

  const lastId = useRef<string | null>(null);

  useEffect(() => {
    if (!focused || focused.id === lastId.current) return;
    lastId.current = focused.id;
    const { setOracle, setOracleLoading } = useWorld.getState();
    setOracleLoading(true);
    setOracle(null);

    fetch('/api/oracle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: focused.kind, name: focused.name }),
    })
      .then((r) => r.json())
      .then((d) => setOracle(d.text))
      .catch(() => setOracle('The Oracle is silent; the wind carried her words away.'))
      .finally(() => setOracleLoading(false));
  }, [focused]);

  const phase = phaseName(timeOfDay);

  return (
    <div className="overlay">
      <div className="hud">
        <span className="phase">{phase}</span>
        <span className="wind">
          wind <em style={{ opacity: 0.4 + wind * 0.6 }}>{'≈'.repeat(1 + Math.round(wind * 4))}</em>
        </span>
      </div>

      <div className="oracle">
        <div className="oracle-kicker">The Oracle speaks of</div>
        <div className="oracle-name">{focused ? focused.name : 'the waking world'}</div>
        <p className="oracle-text">
          {loading
            ? 'The Oracle draws breath…'
            : oracleText ?? 'Drift, and the world will reveal its names in time.'}
        </p>
      </div>

      <div className="codex">
        <div className="codex-title">Codex of Discoveries</div>
        <ul>
          {discoveries.length === 0 && <li className="muted">{'nothing named yet…'}</li>}
          {discoveries.map((d) => (
            <li key={d.id} className={focused?.id === d.id ? 'active' : ''}>
              <span className="kind">{d.kind}</span>
              {d.name}
            </li>
          ))}
        </ul>
      </div>

      <style jsx>{`
        .overlay {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 10;
          color: #f3e7d2;
          font-family: 'Cormorant Garamond', Georgia, serif;
          text-shadow: 0 1px 8px rgba(0, 0, 0, 0.55);
        }
        .hud {
          position: absolute;
          top: 26px;
          left: 32px;
          display: flex;
          gap: 22px;
          align-items: baseline;
          font-family: 'Cinzel', serif;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          font-size: 13px;
          opacity: 0.9;
        }
        .hud .wind em {
          font-style: normal;
          letter-spacing: 0.1em;
          color: #ffd9a0;
        }
        .oracle {
          position: absolute;
          left: 32px;
          bottom: 38px;
          max-width: 460px;
        }
        .oracle-kicker {
          font-family: 'Cinzel', serif;
          font-size: 11px;
          letter-spacing: 0.32em;
          text-transform: uppercase;
          color: #e8c98c;
          opacity: 0.85;
        }
        .oracle-name {
          font-size: 30px;
          line-height: 1.1;
          margin: 6px 0 10px;
          font-weight: 600;
          color: #fff6e6;
        }
        .oracle-text {
          font-size: 19px;
          line-height: 1.5;
          font-style: italic;
          margin: 0;
          border-left: 2px solid rgba(232, 201, 140, 0.5);
          padding-left: 16px;
        }
        .codex {
          position: absolute;
          top: 64px;
          right: 32px;
          width: 240px;
          max-height: 60vh;
          overflow: hidden;
          text-align: right;
        }
        .codex-title {
          font-family: 'Cinzel', serif;
          font-size: 12px;
          letter-spacing: 0.24em;
          text-transform: uppercase;
          color: #e8c98c;
          margin-bottom: 12px;
          border-bottom: 1px solid rgba(232, 201, 140, 0.35);
          padding-bottom: 8px;
        }
        ul {
          list-style: none;
          margin: 0;
          padding: 0;
        }
        li {
          font-size: 17px;
          line-height: 1.35;
          margin-bottom: 9px;
          opacity: 0.78;
          transition: opacity 0.4s, color 0.4s;
        }
        li.active {
          opacity: 1;
          color: #ffe8bf;
        }
        li.muted {
          opacity: 0.4;
          font-style: italic;
        }
        .kind {
          display: block;
          font-family: 'Cinzel', serif;
          font-size: 9px;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          opacity: 0.55;
        }
      `}</style>
    </div>
  );
}

function phaseName(t: number): string {
  if (t < 0.12 || t > 0.92) return 'Dawn';
  if (t < 0.4) return 'Day';
  if (t < 0.55) return 'Highsun';
  if (t < 0.75) return 'Dusk';
  return 'Night';
}
