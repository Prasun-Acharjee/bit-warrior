// src/ui/transitions.ts
import type { Variants } from 'framer-motion';

export const cardVariants: Variants = {
  initial: { y: 80, opacity: 0, scale: 0.9 },
  enter:   { y: 0,  opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 24 } },
  hover:   { y: -16, transition: { type: 'spring', stiffness: 400, damping: 18 } },
  exit:    { y: -100, opacity: 0, transition: { duration: 0.2 } },
};

export const screenVariants: Variants = {
  initial: { opacity: 0 },
  enter:   { opacity: 1, transition: { duration: 0.25 } },
  exit:    { opacity: 0, transition: { duration: 0.2 } },
};
