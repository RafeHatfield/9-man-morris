import { useState } from 'react';
import { Icon, type IconName } from './Icons';
import { PieceShape } from './Piece';
import { AboutSheet, RulesSheet, SettingsSheet } from './sheets';
import type { Settings } from './storage';

export interface HomeProps {
  canContinue: boolean;
  settings: Settings;
  onSettings: (settings: Settings) => void;
  onContinue: () => void;
  onNew: () => void;
  onOnline: () => void;
}

type Open = 'rules' | 'settings' | 'about' | null;

const EXTRAS: readonly { open: Open & IconName; label: string }[] = [
  { open: 'rules', label: 'Rules' },
  { open: 'settings', label: 'Settings' },
  { open: 'about', label: 'About' },
];

export function Home(props: HomeProps) {
  const { canContinue, settings, onSettings, onContinue, onNew, onOnline } = props;
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  return (
    <main className="screen home">
      {/* Three in a row: the whole game in one picture. */}
      <svg viewBox="-100 -50 200 100" className="hero" aria-hidden="true">
        <g transform="translate(-54 7) rotate(-9)">
          <PieceShape player="B" r={36} />
        </g>
        <g transform="translate(0 -2) rotate(-2)">
          <PieceShape player="B" r={38} />
        </g>
        <g transform="translate(55 5) rotate(5)">
          <PieceShape player="B" r={40} />
        </g>
      </svg>

      <h1>Morris</h1>
      <p className="tagline">Three in a row takes a piece.</p>

      <button type="button" className="pill pill-primary" onClick={onOnline}>
        Play online
      </button>
      {canContinue ? (
        <div className="pair">
          <button type="button" className="pill" onClick={onContinue}>
            Continue
          </button>
          <button type="button" className="pill" onClick={onNew}>
            New game
          </button>
        </div>
      ) : (
        <button type="button" className="pill" onClick={onNew}>
          Play here
        </button>
      )}
      <p className="caption">two players, one phone</p>

      <nav className="extras">
        {EXTRAS.map((x) => (
          <button key={x.label} type="button" onClick={() => setOpen(x.open)}>
            <span className="round">
              <Icon name={x.open} />
            </span>
            {x.label}
          </button>
        ))}
      </nav>

      {open === 'rules' && <RulesSheet onClose={close} />}
      {open === 'about' && <AboutSheet onClose={close} />}
      {open === 'settings' && (
        <SettingsSheet settings={settings} onChange={onSettings} onClose={close} />
      )}
    </main>
  );
}
