const known = ['football', 'basketball', 'cricket', 'tennis', 'badminton', 'swimming'];

/** Turns "Football" or "Football Club" into the key used for court colours. */
export const sportKey = (name = '') => {
  const key = name.toLowerCase().replace(/\s*club$/, '').trim();
  return known.includes(key) ? key : 'other';
};
