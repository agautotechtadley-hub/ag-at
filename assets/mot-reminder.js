const motReminder = document.getElementById('mot-reminder-form');
const motExpiry = document.getElementById('mot-expiry');
const motFeedback = document.getElementById('mot-reminder-feedback');
const motResult = document.getElementById('mot-countdown-result');
const motProgress = document.getElementById('mot-countdown-progress');
const motSubmit = document.getElementById('mot-reminder-submit');
const expiryStorageKey = 'ag-auto-tech-mot-expiry';
const dayInMs = 24 * 60 * 60 * 1000;

const calendarDay = (date) => date.toISOString().slice(0, 10).replace(/-/g, '');
const localToday = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};
const friendlyDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function updateCountdown() {
  const expiry = motExpiry.valueAsDate;
  motSubmit.disabled = !expiry || expiry < localToday();
  motProgress.hidden = true;
  motResult.replaceChildren();
  if (!expiry) return;

  const days = (expiry.getTime() - localToday().getTime()) / dayInMs;
  const amount = document.createElement('strong');
  amount.textContent = Math.abs(days);
  const dayLabel = Math.abs(days) === 1 ? 'day' : 'days';
  if (days < 0) {
    motResult.append(amount, `${dayLabel} since your MOT expired`);
    return;
  }
  if (days === 0) {
    motResult.textContent = 'Your MOT expires today';
  } else {
    motResult.append(amount, `${dayLabel} until your MOT expires`);
  }
  motProgress.value = Math.min(days, motProgress.max);
  motProgress.hidden = false;
}

try {
  motExpiry.value = localStorage.getItem(expiryStorageKey) || '';
} catch {
  // The countdown also works when browser storage is unavailable.
}

document.getElementById('mot-countdown-date').hidden = false;
motReminder.hidden = false;
updateCountdown();
window.addEventListener('focus', updateCountdown);

motExpiry.addEventListener('input', () => {
  motFeedback.textContent = '';
  updateCountdown();
  try {
    if (motExpiry.value) localStorage.setItem(expiryStorageKey, motExpiry.value);
    else localStorage.removeItem(expiryStorageKey);
  } catch {
    // Keep the current date in the field even if it cannot be saved.
  }
});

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

const motBooking = document.getElementById('mot-booking-form');
const motBookingName = document.getElementById('mot-booking-name');
const motBookingReg = document.getElementById('mot-booking-reg');
const motBookingDate = document.getElementById('mot-booking-date');
const ukDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function updateBookingDateMinimum() {
  const date = Object.fromEntries(ukDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  motBookingDate.min = `${date.year}-${date.month}-${date.day}`;
}

updateBookingDateMinimum();
window.addEventListener('focus', updateBookingDateMinimum);
motBookingDate.addEventListener('focus', updateBookingDateMinimum);

motBooking.addEventListener('submit', (event) => {
  event.preventDefault();
  updateBookingDateMinimum();
  if (!motBooking.reportValidity()) return;

  const name = motBookingName.value.trim();
  const registration = motBookingReg.value.trim().replace(/\s+/g, ' ').toUpperCase();
  const date = friendlyDate.format(motBookingDate.valueAsDate);
  const message = [
    'Hello, I’d like to book an MOT.',
    '',
    `Name: ${name}`,
    `Registration: ${registration}`,
    `Preferred date: ${date}`,
    '',
    'Please let me know what times are available. Thank you.',
  ].join('\n');

  window.location.assign(`https://wa.me/447920778706?text=${encodeURIComponent(message)}`);
});

motBooking.hidden = false;
