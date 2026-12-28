import { sportKey } from '../src/sports';

// Playing surfaces seen from above, on a 200 x 300 board.
const lines = {
  football: <><path d="M12 12h176v276H12zM12 150h176M50 12v46h100V12M50 288v-46h100v46M78 12v18h44V12M78 288v-18h44v18" /><circle cx="100" cy="150" r="30" /><path d="M80 58a22 22 0 0 0 40 0M80 242a22 22 0 0 1 40 0" /></>,
  basketball: <><path d="M12 12h176v276H12zM12 150h176M72 12v72h56V12M72 288v-72h56v72" /><circle cx="100" cy="150" r="24" /><path d="M72 84a28 28 0 0 0 56 0M72 216a28 28 0 0 1 56 0M26 12v32a74 74 0 0 0 148 0V12M26 288v-32a74 74 0 0 1 148 0v32" /><circle cx="100" cy="28" r="6" /><circle cx="100" cy="272" r="6" /></>,
  cricket: <><ellipse cx="100" cy="150" rx="90" ry="138" /><path strokeDasharray="7 7" d="M52 110a48 48 0 0 1 96 0v80a48 48 0 0 1-96 0z" /><path d="M88 108h24v84H88zM80 118h40M80 182h40" /></>,
  tennis: <><path d="M20 20h160v260H20zM42 20v260M158 20v260M42 88h116M42 212h116M100 88v124M100 20v8M100 280v-8" /><path strokeWidth="4" d="M10 150h180" /></>,
  badminton: <><path d="M24 16h152v268H24zM36 16v268M164 16v268M24 32h152M24 268h152M24 112h152M24 188h152M100 16v96M100 188v96" /><path strokeWidth="4" d="M14 150h172" /></>,
  swimming: <><path d="M12 12h176v276H12z" /><path strokeDasharray="10 6" d="M41 12v276M71 12v276M100 12v276M129 12v276M159 12v276" /></>,
  other: <><rect x="12" y="12" width="176" height="276" rx="88" /><rect x="28" y="28" width="144" height="244" rx="72" /><rect x="44" y="44" width="112" height="212" rx="56" /><rect x="60" y="60" width="80" height="180" rx="40" /></>
};

/** `wide` turns the court on its side to fill a landscape space. */
export default function Court({ sport, wide = false }) {
  return (
    <svg className="court" viewBox={wide ? '0 0 300 200' : '0 0 200 300'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g transform={wide ? 'translate(300) rotate(90)' : undefined}>{lines[sportKey(sport)]}</g>
    </svg>
  );
}
