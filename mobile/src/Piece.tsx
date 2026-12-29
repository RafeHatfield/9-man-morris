/**
 * The pieces, cut from the same card as Dwindle's deck: cream is a card face,
 * green is a card back. They differ in mark as well as colour (GDD §6.5).
 */

import type { Player } from '@/lib/engine';

/** Contents of an SVG, centred on (0, 0). */
export function PieceShape({ player, r }: { player: Player; r: number }) {
  return (
    <>
      <circle cy={r * 0.3} r={r * 1.03} className="piece-shadow" />
      <circle cy={r * 0.13} r={r} className="piece-lip" />
      <circle r={r} className="piece-face" />
      {player === 'W' ? (
        <circle r={r * 0.42} className="piece-ring" strokeWidth={r * 0.13} />
      ) : (
        <>
          <circle r={r * 0.77} className="piece-back" />
          <circle r={r * 0.77} fill="url(#lattice)" />
          <path
            d={`M0 ${-r * 0.36}L${r * 0.36} 0L0 ${r * 0.36}L${-r * 0.36} 0Z`}
            className="piece-diamond"
          />
        </>
      )}
    </>
  );
}

/** The card-back lattice, defined once for every piece in the app. */
export function LatticePattern() {
  return (
    <svg width="0" height="0" className="offstage" aria-hidden="true">
      <pattern
        id="lattice"
        width="0.25"
        height="0.25"
        viewBox="0 0 10 10"
        patternContentUnits="userSpaceOnUse"
      >
        <path d="M0 0L10 10M10 0L0 10" className="lattice-line" />
      </pattern>
    </svg>
  );
}
