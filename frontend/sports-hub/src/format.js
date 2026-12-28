export const formatDate = (date, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(date).toLocaleDateString(undefined, options);

export const rupees = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

/** Today plus `offset` days as YYYY-MM-DD, in the visitor's own time zone. */
export const isoDay = (offset = 0) => {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  return new Date(day - day.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
