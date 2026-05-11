// src/ui/GameOverScreen.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { screenVariants } from './transitions';

export function GameOverScreen() {
  const clearRun = useRunStore(s => s.clearRun);
  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2 style={{ fontSize: '3rem', color: '#ff5555' }}>SEGMENTATION FAULT</h2>
      <p style={{ opacity: 0.7 }}>The bug horde has overrun the warrior.</p>
      <button className="btn" style={{ marginTop: '2rem' }} onClick={clearRun}>
        Return to title
      </button>
    </motion.div>
  );
}
