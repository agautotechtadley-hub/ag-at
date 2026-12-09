# MOT expiry lookup

The static GitHub Pages site sends only the customer-entered registration in a POST request to the Worker. The Worker returns the DVLA `motExpiry` date, or `null` when DVLA provides no date. It does not persist plates or return vehicle history. The existing countdown and manual entry remain available until automatic lookup is configured.

1. Obtain a [DVLA Vehicle Enquiry Service API key](https://register-for-ves.driver-vehicle-licensing.api.gov.uk/), or reuse the key already issued to the business for this service.
2. From this directory, run `npx wrangler deploy`, then `npx wrangler secret put DVLA_API_KEY` in the account that owns the Worker. Enter the key at the secret prompt. Confirm that the Worker has the configured rate-limiting binding.
3. Set `data-endpoint` on `#mot-lookup-form` in `mot.html` to the Worker’s HTTPS URL with `/mot-expiry` appended. Verify a lookup on the real site before making the feature available to customers. The only permitted origins are the existing AG Auto-Tech domains.
