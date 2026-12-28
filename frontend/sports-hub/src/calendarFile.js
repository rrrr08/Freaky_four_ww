const escape = (text) => String(text).replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
const stamp = (date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('')
  + 'T' + [date.getHours(), date.getMinutes(), 0].map((n) => String(n).padStart(2, '0')).join('');

/** Downloads a two-hour event that phones and calendar apps can open. */
export const downloadEvent = ({ id, title, place, date, time }) => {
  const start = new Date(date);
  const [hours, minutes] = time.split(':').map(Number);
  start.setHours(hours, minutes, 0, 0);
  const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Sports Hub//EN', 'BEGIN:VEVENT', `UID:${id}@campus-sports-hub`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + 7200000))}`,
    `SUMMARY:${escape(title)}`, `LOCATION:${escape(place)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([file], { type: 'text/calendar' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `${title.replace(/[^\w]+/g, '-').toLowerCase()}.ics` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
