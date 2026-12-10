import { createTyrePricer } from './pricing.mjs';

const siteOrigins = new Set(['https://agautotechtadley.co.uk', 'https://www.agautotechtadley.co.uk']);
const pageSize = 50;
const maxPages = 8;

const requestedSpec = /^(\d{3})\s*\/\s*(\d{2})\s*Z?R\s*(\d{2})(C)?\s*(\d{2,3}(?:\/\d{2,3})?)\s*(\([A-Z]\)|[A-Z])\s*(XL|C)?$/;
const stockSize = /^(\d{3})\s*\/\s*(\d{2})\s*Z?R\s*(\d{2})(C)?\s*/;
const stockRating = /(?:^|\s)(\d{2,3}(?:\/\d{2,3})?)\s*(\([A-Z]\)|[A-Z])(?=\s|$)/;

function readCriteria(params) {
  const size = params.get('size')?.trim().toUpperCase();
  const match = size?.match(requestedSpec);
  const quantity = Number(params.get('quantity'));
  if (!match || !Number.isInteger(quantity) || quantity < 1 || quantity > 4) return null;

  const [, width, aspect, rim, commercial, load, speed, extra] = match;
  return { width, aspect, rim, load, speed, extra: commercial || extra, quantity };
}

function readBondSettings(env) {
  const endpoint = new URL(env.BOND_API_URL);
  if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.bondint.co.uk') ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.port) {
    throw new Error('Invalid Bond API URL');
  }
  const { BOND_USER_ID: UserId, BOND_API_KEY: APIKey, BOND_ACCOUNT_NUMBER: AccountNumber } = env;
  if (![UserId, APIKey, AccountNumber].every((value) => typeof value === 'string' && value.trim())) {
    throw new Error('Missing Bond API credentials');
  }
  return {
    endpoint,
    credentials: { UserId, APIKey, CustomerInformation: { AccountNumber } },
    price: createTyrePricer(JSON.parse(env.TYRE_PRICING))
  };
}

function makeOffer(product, criteria, price) {
  const { DescriptionShort, Attributes, ProductCode } = product ?? {};
  if (![DescriptionShort, Attributes?.Brand, ProductCode].every((value) => typeof value === 'string')) return null;

  const description = DescriptionShort.trim();
  const size = description.toUpperCase().match(stockSize);
  const brand = Attributes.Brand.trim();
  const ref = ProductCode.trim();
  if (!size || !brand || !ref || !['STG', 'GBP'].includes(product.Currency)) return null;
  if (size[1] !== criteria.width || size[2] !== criteria.aspect || size[3] !== criteria.rim) return null;

  const afterSize = description.slice(size[0].length);
  const rating = afterSize.toUpperCase().match(stockRating);
  if (!rating || rating[1] !== criteria.load || rating[2] !== criteria.speed) return null;
  const afterRating = afterSize.slice(rating.index + rating[0].length).trim();
  const traits = afterRating.toUpperCase().split(/\s+/);
  if (criteria.extra === 'C' && !size[4] && !traits.includes('C')) return null;
  if (criteria.extra === 'XL' && !traits.includes('XL')) return null;

  const availableQuantity = Math.max(
    ...[product.LocalStock, product.TransferStock, product.SupplierStock]
      .filter((value) => Number.isSafeInteger(value) && value > 0),
    0
  );
  if (availableQuantity < criteria.quantity || typeof product.BondPrice !== 'number') return null;
  const tradeNetPence = Math.round(product.BondPrice * 100);
  if (!Number.isSafeInteger(tradeNetPence) || tradeNetPence <= 0) return null;

  let model = afterSize.slice(0, rating.index).trim();
  if (model.toUpperCase().startsWith(brand.toUpperCase() + ' ')) {
    model = model.slice(brand.length).trim();
  }

  return {
    ref,
    brand,
    model: model || description,
    specification: [size[0].trim(), rating[0].trim(), afterRating].filter(Boolean).join(' '),
    fullyFittedUnitPence: price(tradeNetPence, Number(criteria.rim)),
    availableQuantity
  };
}

async function searchBond(criteria, env, signal) {
  const { endpoint, credentials, price } = readBondSettings(env);
  const offers = new Map();
  const timeout = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  const searchString = criteria.width + criteria.aspect + criteria.rim;

  for (let page = 1; page <= maxPages; page++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: timeout,
      body: JSON.stringify({
        Event: 'search',
        ...credentials,
        SearchCriteria: {
          SearchString: searchString,
          DeliveryMethod: 'Deliver',
          InStockOnly: true,
          FullAttributes: false,
          Pagination: pageSize,
          ResultSet: page
        }
      })
    });

    if (!response.ok) throw new Error('Bond search failed');
    const { Response: result } = await response.json();
    if (result?.Status !== 'Success' || !Array.isArray(result.Results)) {
      throw new Error('Invalid Bond search response');
    }

    for (const product of result.Results) {
      const offer = makeOffer(product, criteria, price);
      if (offer) offers.set(offer.ref, offer);
    }

    if (result.Results.length < pageSize) break;
    if (page === maxPages) throw new Error('Bond search exceeded page limit');
  }

  return [...offers.values()];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    if (siteOrigins.has(origin)) headers.set('Access-Control-Allow-Origin', origin);
    const reply = (data, status = 200) => Response.json(data, { status, headers });

    if (url.pathname !== '/api/tyres') return reply({ error: 'Not found' }, 404);
    if (request.method !== 'GET') return reply({ error: 'Method not allowed' }, 405);
    if (origin && !siteOrigins.has(origin)) return reply({ error: 'Origin not allowed' }, 403);

    const criteria = readCriteria(url.searchParams);
    if (!criteria) return reply({ error: 'Enter a tyre size, rating and quantity' }, 400);

    try {
      return reply({ offers: await searchBond(criteria, env, request.signal) });
    } catch {
      return reply({ error: 'Tyre search is temporarily unavailable' }, 502);
    }
  }
};
