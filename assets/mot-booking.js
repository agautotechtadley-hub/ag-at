const friendlyDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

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
