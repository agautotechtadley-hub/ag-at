const vehicleEnquiryUrl = 'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles';
const allowedOrigins = new Set(['https://agautotechtadley.co.uk', 'https://www.agautotechtadley.co.uk']);

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    const reply = (status, data) => Response.json(data, { status, headers });
    if (new URL(request.url).pathname !== '/mot-expiry') return reply(404, { error: 'not_found' });
    if (!allowedOrigins.has(origin)) return reply(403, { error: 'forbidden' });
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
    if (!env.DVLA_API_KEY || !env.MOT_LOOKUP_LIMIT) return reply(503, { error: 'unavailable' });
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
      return reply(415, { error: 'invalid_request' });
    }

    try {
      const key = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.MOT_LOOKUP_LIMIT.limit({ key });
      if (!success) return reply(429, { error: 'try_again' });
      // The browser sends only a single registration. Bound the body before parsing it.
      const reader = request.body?.getReader();
      if (!reader) return reply(400, { error: 'invalid_registration' });
      const decoder = new TextDecoder();
      let body = '';
      let byteCount = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        byteCount += chunk.value.byteLength;
        if (byteCount > 256) {
          await reader.cancel();
          return reply(413, { error: 'invalid_request' });
        }
        body += decoder.decode(chunk.value, { stream: true });
      }
      body += decoder.decode();
      let input;
      try {
        input = JSON.parse(body);
      } catch {
        return reply(400, { error: 'invalid_registration' });
      }
      const registrationNumber = typeof input?.registrationNumber === 'string'
        ? input.registrationNumber.replace(/\s/g, '').toUpperCase() : '';
      if (!/^[A-Z0-9]{1,7}$/.test(registrationNumber)) {
        return reply(400, { error: 'invalid_registration' });
      }

      const upstream = await fetch(vehicleEnquiryUrl, {
        method: 'POST',
        headers: { 'X-API-Key': env.DVLA_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ registrationNumber }),
        signal: AbortSignal.timeout(8000),
        redirect: 'error'
      });
      if (upstream.status === 404) return reply(404, { error: 'vehicle_not_found' });
      if (upstream.status === 400) return reply(400, { error: 'invalid_registration' });
      if (upstream.status === 429) return reply(429, { error: 'try_again' });
      if (!upstream.ok) return reply(503, { error: 'unavailable' });

      const { motExpiry } = await upstream.json();
      const expiryDate = typeof motExpiry === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(motExpiry)
        ? motExpiry : null;
      return reply(200, { expiryDate });
    } catch {
      return reply(503, { error: 'unavailable' });
    }
  }
};
