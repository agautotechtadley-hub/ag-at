const section = document.getElementById('find-tyres');
const form = document.getElementById('tyre-search-form');
const sizeInput = document.getElementById('tyre-search-size');
const quantityInput = document.getElementById('tyre-search-quantity');
const status = document.getElementById('tyre-search-status');
const results = document.getElementById('tyre-search-results');
const template = document.getElementById('tyre-search-result');
const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

// Configure an HTTPS endpoint on the quote form once the Bond service is ready.
// It returns matching offers as { offers: [{ ref, brand, model, specification,
// fullyFittedUnitPence, availableQuantity }] }. The server includes fitting,
// balancing and old tyre recycling in each retail price.
const endpoint = form.dataset.quoteEndpoint;
let activeSearch;

function clearResults() {
  results.replaceChildren();
  results.hidden = true;
  status.textContent = '';
}

function hasQuote(offer, quantity) {
  return offer &&
    [offer.ref, offer.brand, offer.model, offer.specification].every(
      (value) => typeof value === 'string' && value.trim().length > 0
    ) &&
    Number.isSafeInteger(offer.fullyFittedUnitPence * quantity) &&
    Number.isSafeInteger(offer.fullyFittedUnitPence) &&
    offer.fullyFittedUnitPence > 0 &&
    Number.isSafeInteger(offer.availableQuantity) &&
    offer.availableQuantity >= quantity;
}

function addOffer(offer, quantity) {
  const item = template.content.cloneNode(true);
  const title = `${offer.brand} ${offer.model}`;
  const unitPrice = money.format(offer.fullyFittedUnitPence / 100);
  const total = money.format(offer.fullyFittedUnitPence * quantity / 100);
  item.querySelector('h3').textContent = title;
  item.querySelector('.tyre-search-spec').textContent = offer.specification;
  item.querySelector('.tyre-search-price').textContent = `${total} for ${quantity} (${unitPrice} each)`;

  const link = item.querySelector('a');
  const text = [
    'Hi, could you confirm the price, availability and a fitting slot for these tyres?',
    `${quantity} × ${title} · ${offer.specification}`,
    `Ref: ${offer.ref}`,
    `Website price: ${total} including fitting, balancing and old tyre recycling`,
    'Vehicle registration: '
  ].join('\n');
  link.href = `https://wa.me/447920778706?text=${encodeURIComponent(text)}`;
  link.setAttribute('aria-label', `Request fitting for ${title}, ${offer.specification}`);
  results.append(item);
}

form.addEventListener('input', () => {
  activeSearch?.abort();
  clearResults();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  activeSearch?.abort();
  clearResults();

  const size = sizeInput.value.trim().toUpperCase();
  if (!/^\d{3}\s*\/\s*\d{2}\s*(?:Z?R)\s*\d{2}C?\s*\d{2,3}(?:\/\d{2,3})?\s*\(?[A-Z]\)?\s*(?:XL|C)?$/.test(size)) {
    status.textContent = 'Enter the tyre size, load index and speed rating, for example 225/45 R17 94W.';
    sizeInput.focus();
    return;
  }

  const quantity = Number(quantityInput.value);
  const request = new AbortController();
  activeSearch = request;
  status.textContent = 'Checking prices and availability…';

  try {
    const url = new URL(endpoint, window.location.href);
    url.searchParams.set('size', size);
    url.searchParams.set('quantity', String(quantity));
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)])
    });
    if (!response.ok) throw new Error('Tyre search failed');
    const { offers } = await response.json();
    if (request.signal.aborted) return;

    const available = offers.filter((offer) => hasQuote(offer, quantity));
    available.sort((first, second) => first.fullyFittedUnitPence - second.fullyFittedUnitPence);
    available.forEach((offer) => addOffer(offer, quantity));
    results.hidden = available.length === 0;
    status.textContent = available.length
      ? 'Confirm fitment and availability with the workshop when requesting a fitting slot.'
      : 'No matching tyres are available online. Use the booking form below to ask the workshop.';
  } catch {
    if (!request.signal.aborted) {
      status.textContent = 'Online prices are unavailable. Use the booking form below to ask the workshop.';
    }
  }
});

if (endpoint) {
  section.hidden = false;
  const searchLink = document.getElementById('tyre-search-link');
  searchLink.href = '#find-tyres';
  searchLink.textContent = 'Find Tyres';
}
