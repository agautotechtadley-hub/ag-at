const motReminder = document.getElementById('mot-reminder-form');
const motExpiry = document.getElementById('mot-expiry');
const motFeedback = document.getElementById('mot-reminder-feedback');
const dayInMs = 24 * 60 * 60 * 1000;

const calendarDay = (date) => date.toISOString().slice(0, 10).replace(/-/g, '');
const localToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};
const friendlyDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

motExpiry.min = localToday().toISOString().slice(0, 10);
motReminder.hidden = false;

motReminder.addEventListener('submit', (event) => {
  event.preventDefault();
  const expiry = motExpiry.valueAsDate;
  if (!expiry || expiry < localToday()) {
    motFeedback.textContent = 'Enter today’s date or a future MOT expiry date.';
    return;
  }

  const reminder = new Date(Math.max(expiry.getTime() - 14 * dayInMs, localToday().getTime()));
  const end = new Date(reminder.getTime() + dayInMs);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const uid = crypto.randomUUID();
  const ical = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AG Auto-Tech Tadley//MOT Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@agautotechtadley.co.uk`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${calendarDay(reminder)}`,
    `DTEND;VALUE=DATE:${calendarDay(end)}`,
    'SUMMARY:MOT reminder',
    `DESCRIPTION:MOT expires on ${friendlyDate.format(expiry)}.`,
    'URL:https://agautotechtadley.co.uk/mot.html',
    'BEGIN:VALARM',
    'TRIGGER:PT9H',
    'ACTION:DISPLAY',
    'DESCRIPTION:MOT reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    ''
  ].join('\r\n');

  const objectUrl = URL.createObjectURL(new Blob([ical], { type: 'text/calendar;charset=utf-8' }));
  const download = document.createElement('a');
  download.href = objectUrl;
  download.download = 'mot-reminder.ics';
  download.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  motFeedback.textContent = `Open the calendar file to add your reminder for ${friendlyDate.format(reminder)}.`;
});
