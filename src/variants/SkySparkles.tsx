import { useEffect, useState } from 'react';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';

/**
 * Sky particles for the hybrid look: the "SparklesCore" idea (tsparticles, MIT), without framer-motion.
 * Soft warm specks drift in random directions (any side), twinkling. Sky region only, behind the panes,
 * pointer-events none. Under prefers-reduced-motion the specks stay still.
 */
export default function SkySparkles() {
  const [ready, setReady] = useState(false);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => { initParticlesEngine(async (e) => { await loadSlim(e); }).then(() => setReady(true)); }, []);
  if (!ready) return null;
  return (
    <div className="sky-sparkles" aria-hidden="true">
      <Particles
        id="sky-sparkles"
        className="sky-sparkles-canvas"
        options={{
          background: { color: { value: 'transparent' } },
          fullScreen: { enable: false },
          fpsLimit: 60,
          detectRetina: true,
          interactivity: { events: { onClick: { enable: false }, onHover: { enable: false } } },
          particles: {
            color: { value: ['#ffffff', '#ffe2c4', '#ffb894', '#bcd4ff'] },
            number: { value: 70, density: { enable: true, width: 600, height: 600 } },
            shape: { type: 'circle' },
            size: { value: { min: 0.6, max: 1.8 } },
            opacity: { value: { min: 0.15, max: 0.85 }, animation: { enable: !reduce, speed: 1.2, sync: false, startValue: 'random' } },
            move: {
              enable: !reduce, direction: 'none', random: true, straight: false,
              speed: { min: 0.15, max: 0.8 }, outModes: { default: 'out' },
            },
          },
        }}
      />
    </div>
  );
}
