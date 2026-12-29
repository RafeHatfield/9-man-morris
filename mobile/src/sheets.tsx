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
          <b>Slide.</b> Once every piece is placed, slide one along a line to the next
          empty point.
        </li>
        <li>
          <b>Take.</b> Three of yours along a line is a mill. Make one and take one of
          theirs. Pieces in a mill are safe unless there is nothing else to take.
        </li>
        <li>
          <b>Win.</b> Leave the other side with two pieces, or with nowhere to move. Fifty
          moves without a capture is a draw.
        </li>
      </ol>
    </Sheet>
  );
}

export function AboutSheet({ onClose }: Closable) {
  return (
    <Sheet title="About" onClose={onClose}>
      <p>
        Nine Men’s Morris is one of the oldest board games still played. People scratched
        its three squares into stone and wood for centuries.
      </p>
      <p>
        There are no ads, no accounts and nothing to buy. Playing online sends your moves
        through the game’s own server, which forgets a game after seven days. Playing on
        one phone never uses the internet.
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
  drawLabel: string;
  /** The draw is already offered: nothing to do but wait. */
  drawWaiting?: boolean;
  resignLabel: string;
  /** An earlier tap is still on its way, and would swallow this one. */
  busy?: boolean;
  onDraw: () => void;
  onResign: () => void;
}

export function EndSheet(props: EndSheetProps) {
  const {
    drawLabel,
    drawWaiting = false,
    busy = false,
    resignLabel,
    onDraw,
    onResign,
    onClose,
  } = props;
  return (
    <Sheet title="End this game?" onClose={onClose}>
      <button
        type="button"
        className="pill"
        disabled={busy || drawWaiting}
        onClick={onDraw}
      >
        {drawLabel}
      </button>
      <button type="button" className="pill" disabled={busy} onClick={onResign}>
        {resignLabel}
      </button>
    </Sheet>
  );
}
