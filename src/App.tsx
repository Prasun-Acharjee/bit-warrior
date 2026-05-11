// src/App.tsx
import { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useRunStore } from './store/runStore';
import { attachAudio } from './audio/audio';
import { TitleScreen } from './ui/TitleScreen';
import { MapScreen } from './ui/MapScreen';
import { BattleScreen } from './ui/BattleScreen';
import { RewardScreen } from './ui/RewardScreen';
import { GameOverScreen } from './ui/GameOverScreen';
import { VictoryScreen } from './ui/VictoryScreen';

export default function App() {
  const phase = useRunStore(s => s.phase);
  const loadFromSave = useRunStore(s => s.loadFromSave);

  useEffect(() => { loadFromSave(); }, [loadFromSave]);
  useEffect(() => attachAudio(), []);

  return (
    <AnimatePresence mode="wait">
      {phase === 'idle'      && <TitleScreen   key="title" />}
      {phase === 'onMap'     && <MapScreen     key="map" />}
      {phase === 'inBattle'  && <BattleScreen  key="battle" />}
      {phase === 'inReward'  && <RewardScreen  key="reward" />}
      {phase === 'gameOver'  && <GameOverScreen key="over" />}
      {phase === 'victory'   && <VictoryScreen  key="victory" />}
    </AnimatePresence>
  );
}
