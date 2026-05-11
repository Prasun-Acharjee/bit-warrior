// src/ui/TutorialOverlay.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRunStore } from '../store/runStore';

const STEPS = [
  'Click a card to play it. Cost shown in top-left.',
  'End your turn when you can\'t (or won\'t) play more.',
  'Watch the enemy\'s intent — that\'s what they\'ll do next turn.',
];

export function TutorialOverlay() {
  const [step, setStep] = useState(0);
  const setMeta = useRunStore(s => s.setMeta);

  const advance = (): void => {
    if (step >= STEPS.length - 1) {
      setMeta({ tutorialSeen: true });
    } else {
      setStep(step + 1);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key={step}
        className="tutorial-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={advance}
      >
        <div className="tutorial-card">
          <p>{STEPS[step]}</p>
          <small>Click to continue ({step + 1} / {STEPS.length})</small>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
