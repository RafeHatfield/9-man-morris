/** The panels that open over the table: rules, settings, about, ending a game. */

import { Sheet } from './Sheet';
import type { Settings, Theme } from './storage';

interface Closable {
  onClose: () => void;
}

export function RulesSheet({ onClose }: Closable) {
  return (
    <Sheet title="Rules" onClose={onClose}>
      <ol className="rules">
        <li>
          <b>Place.</b> Take turns putting your nine pieces on empty points.
        </li>
        <li>
          <b>Slide.</b> Once every piece is placed, slide one along a line to the
          next empty point.
        </li>
        <li>
          <b>Take.</b> Three of yours along a line is a mill. Make one and take
          one of theirs. Pieces in a mill are safe unless there is nothing else
          to take.
        </li>
        <li>
          <b>Win.</b> Leave the other side with two pieces, or with nowhere to
          move. Fifty moves without a capture is a draw.
        </li>
      </ol>
    </Sheet>
  );
}

export function AboutSheet({ onClose }: Closable) {
  return (
    <Sheet title="About" onClose={onClose}>
      <p>
        Nine Men’s Morris is one of the oldest board games still played. People
        scratched its three squares into stone and wood for centuries.
      </p>
      <p>
        There are no ads, no accounts and nothing to buy. It does not connect to
        the internet and it collects nothing about you.
      </p>
      <p className="quiet">A Fickle Foibles game.</p>
    </Sheet>
  );
}

const THEMES: readonly { value: Theme; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export interface SettingsSheetProps extends Closable {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

export function SettingsSheet({ settings, onChange, onClose }: SettingsSheetProps) {
  return (
    <Sheet title="Settings" onClose={onClose}>
      <fieldset className="segments">
        <legend>Theme</legend>
        {THEMES.map((t) => (
          <label key={t.value}>
            <input
              type="radio"
              name="theme"
              checked={settings.theme === t.value}
              onChange={() => onChange({ ...settings, theme: t.value })}
            />
            <span>{t.label}</span>
          </label>
        ))}
      </fieldset>
      <Toggle
        label="Sounds"
        on={settings.sounds}
        onChange={(sounds) => onChange({ ...settings, sounds })}
      />
      <Toggle
        label="Haptics"
        on={settings.haptics}
        onChange={(haptics) => onChange({ ...settings, haptics })}
      />
    </Sheet>
  );
}

interface ToggleProps {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

function Toggle({ label, on, onChange }: ToggleProps) {
  return (
    <label className="toggle">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

export interface EndSheetProps extends Closable {
  /** The side to move, which is the side that would be resigning. */
  side: string;
  onDraw: () => void;
  onResign: () => void;
}

export function EndSheet({ side, onDraw, onResign, onClose }: EndSheetProps) {
  return (
    <Sheet title="End this game?" onClose={onClose}>
      <button type="button" className="pill" onClick={onDraw}>
        Agree a draw
      </button>
      <button type="button" className="pill" onClick={onResign}>
        {side} resigns
      </button>
    </Sheet>
  );
}
