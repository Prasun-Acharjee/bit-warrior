// src/ui/TitleScreen.tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { screenVariants } from './transitions';
import { audio } from '../audio/audio';
import { SettingsPanel } from './SettingsPanel';

export function TitleScreen() {
  const run = useRunStore(s => s.run);
  const startNewRun = useRunStore(s => s.startNewRun);
  const [showSettings, setShowSettings] = useState(false);

  const handleNew = (): void => {
    audio.start();
    startNewRun();
  };
  const handleResume = (): void => {
    audio.start();
    useRunStore.setState({ phase: 'onMap' });
  };

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h1 style={{ fontSize: '4rem', marginBottom: '2rem' }}>BIT WARRIOR</h1>
      <p style={{ marginBottom: '3rem', opacity: 0.7 }}>
        A warrior of <code>0</code>s and <code>1</code>s versus the AI bug horde.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {run && <button className="btn" onClick={handleResume}>Resume run</button>}
        <button className="btn" onClick={handleNew}>New run</button>
        <button className="btn" onClick={() => setShowSettings(true)}>Settings</button>
      </div>
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </motion.div>
  );
}
