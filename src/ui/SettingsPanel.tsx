// src/ui/SettingsPanel.tsx
import { motion } from 'framer-motion';
import { useRunStore } from '../store/runStore';
import { audio } from '../audio/audio';

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const meta = useRunStore(s => s.meta);
  const setMeta = useRunStore(s => s.setMeta);

  return (
    <motion.div
      className="settings-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <div className="settings-card" onClick={e => e.stopPropagation()}>
        <h3>Settings</h3>

        <label className="settings-row">
          <input
            type="checkbox"
            checked={meta.audioEnabled}
            onChange={e => {
              audio.start();
              setMeta({ audioEnabled: e.target.checked });
            }}
          />
          Audio enabled
        </label>

        <label className="settings-row">
          SFX volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={meta.sfxVolume}
            onChange={e => setMeta({ sfxVolume: parseFloat(e.target.value) })}
          />
          <span>{Math.round(meta.sfxVolume * 100)}%</span>
        </label>

        <label className="settings-row">
          Music volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={meta.musicVolume}
            onChange={e => setMeta({ musicVolume: parseFloat(e.target.value) })}
          />
          <span>{Math.round(meta.musicVolume * 100)}%</span>
        </label>

        <button className="btn" onClick={onClose} style={{ marginTop: '1rem' }}>
          Close
        </button>
      </div>
    </motion.div>
  );
}
