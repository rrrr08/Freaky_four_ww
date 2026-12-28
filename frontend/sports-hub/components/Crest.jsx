const colours = ['#1d2f6f', '#8b1e3f', '#0b5d51', '#7a3d06', '#54298a', '#33404f'];
const shapes = ['M0 0h17v38C6 34 0 27 0 17z', 'M0 0h34v13H0z', 'M0 6 34 26v-9L0-3z', 'M12 0h10v38H12z'];

/** A team badge made from the name, so the same team always looks the same. */
export default function Crest({ name = '' }) {
  const hash = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const id = `crest-${hash}`;
  const initials = name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase();
  return (
    <svg className="crest" viewBox="0 0 34 38" aria-hidden="true">
      <clipPath id={id}><path d="M1 1h32v17c0 10-7 16-16 19C8 34 1 28 1 18z" /></clipPath>
      <g clipPath={`url(#${id})`}><path fill={colours[hash % 6]} d="M0 0h34v38H0z" /><path fill="#fff" opacity=".2" d={shapes[(hash >>> 5) % 4]} /></g>
      <path fill="none" stroke="#fff" strokeOpacity=".55" d="M1 1h32v17c0 10-7 16-16 19C8 34 1 28 1 18z" />
      <text x="17" y="22" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="800">{initials}</text>
    </svg>
  );
}
