'use client';

import dynamic from 'next/dynamic';
import CodexOverlay from '@/components/CodexOverlay';

// R3F draws to WebGL on the client only — disable SSR for the canvas.
const World = dynamic(() => import('@/components/World'), { ssr: false });

export default function Page() {
  return (
    <main>
      <World />
      <div className="vignette" />
      <CodexOverlay />
    </main>
  );
}
