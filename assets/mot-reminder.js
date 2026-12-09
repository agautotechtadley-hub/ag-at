const motReminder = document.getElementById('mot-reminder-form');
const motExpiry = document.getElementById('mot-expiry');
const motFeedback = document.getElementById('mot-reminder-feedback');
const motResult = document.getElementById('mot-countdown-result');
const motProgress = document.getElementById('mot-countdown-progress');
const motSubmit = document.getElementById('mot-reminder-submit');
const lookupForm = document.getElementById('mot-lookup-form');
const lookupRegistration = document.getElementById('mot-lookup-registration');
const lookupFeedback = document.getElementById('mot-lookup-feedback');
const lookupButton = lookupForm.querySelector('button');
const bookingLink = document.querySelector('.mot-countdown-book');
const bookingRegistration = document.getElementById('reg');
const lookupEndpoint = lookupForm.dataset.endpoint;
let lookupRequest;
let matchedRegistration = '';
let prefilledRegistration = '';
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
  const days = expiry ? (expiry.getTime() - localToday().getTime()) / dayInMs : null;
  motSubmit.disabled = days === null || days < 0;
  bookingLink.hidden = Boolean(lookupEndpoint) && (days === null || days < 0 || days > 30);
  motProgress.hidden = true;
  motResult.replaceChildren();
  if (!expiry) return;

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

lookupForm.hidden = !lookupEndpoint;
document.getElementById('mot-countdown-date').hidden = false;
motReminder.hidden = false;
updateCountdown();
window.addEventListener('focus', updateCountdown);

function cancelLookup() {
  lookupRequest?.abort();
  lookupRequest = undefined;
  lookupButton.disabled = false;
  lookupFeedback.textContent = '';
}

lookupRegistration.addEventListener('input', () => {
  cancelLookup();
  if (matchedRegistration) {
    matchedRegistration = '';
    motExpiry.value = '';
    motFeedback.textContent = '';
    updateCountdown();
  }
});

lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!lookupEndpoint || lookupRequest) return;
  const registrationNumber = lookupRegistration.value.replace(/\s/g, '').toUpperCase();
  if (!/^[A-Z0-9]{1,7}$/.test(registrationNumber)) {
    lookupFeedback.textContent = 'Enter a valid UK registration.';
    return;
  }

  const request = new AbortController();
  lookupRequest = request;
  lookupButton.disabled = true;
  lookupFeedback.textContent = 'Checking the MOT date…';
  try {
    const response = await fetch(lookupEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationNumber }),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)])
    });
    if (lookupRequest !== request) return;
    if (response.status === 404) {
      lookupFeedback.textContent = 'Vehicle not found. Check the registration or enter the expiry date below.';
      return;
    }
    if (response.status === 400) {
      lookupFeedback.textContent = 'DVLA did not recognise that registration. Check it and try again.';
      return;
    }
    if (!response.ok) throw new Error('MOT lookup unavailable');
    const { expiryDate } = await response.json();
    if (lookupRequest !== request) return;
    if (!expiryDate) {
      lookupFeedback.textContent = 'DVLA has no MOT expiry date for this registration. You can enter a date below.';
      return;
    }
    motExpiry.value = expiryDate;
    if (!motExpiry.valueAsDate) throw new Error('Invalid MOT expiry date');
    matchedRegistration = registrationNumber;
    motFeedback.textContent = '';
    lookupFeedback.textContent = 'MOT expiry date found via DVLA.';
    updateCountdown();
  } catch {
    if (lookupRequest === request) lookupFeedback.textContent = 'MOT lookup is temporarily unavailable. You can enter the expiry date below.';
  } finally {
    if (lookupRequest === request) {
      lookupRequest = undefined;
      lookupButton.disabled = false;
    }
  }
});

bookingLink.addEventListener('click', () => {
  if (matchedRegistration && (!bookingRegistration.value || bookingRegistration.value === prefilledRegistration)) {
    bookingRegistration.value = matchedRegistration;
    prefilledRegistration = matchedRegistration;
  }
});

motExpiry.addEventListener('input', () => {
  cancelLookup();
  matchedRegistration = '';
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
