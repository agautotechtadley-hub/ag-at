# Bond tyre search

`bond-worker.mjs` is the server-side entry point. Publish it on a server that
supports Fetch-style Workers. Serve `GET /api/tyres` from that server.

Set the following values in the server environment.

| Name | Value |
| --- | --- |
| `BOND_API_URL` | Bond's HTTPS API URL for the selected environment |
| `BOND_USER_ID` | User ID issued by Bond for API access |
| `BOND_API_KEY` | API key issued by Bond for that user |
| `BOND_ACCOUNT_NUMBER` | The trade account number assigned by Bond |
| `TYRE_PRICING` | Private JSON with integer fields `markupBasisPoints`, `taxBasisPoints`, `fittingThrough16Pence`, `fitting17To20Pence`, and `fittingFrom21Pence` |

Use the Bond test environment with credentials assigned to the garage. From
the garage site origin, verify the response with a matching tyre size and
quantity, including price and stock against Fastrac. Repeat with the production
credentials and URL before adding `data-quote-endpoint` with the production
URL to the form `tyre-search-form` in `tyres.html`.

The endpoint calculates prices from `BondPrice` and checks stock on each
search. Where Bond lists stock in different sources, a result is shown when
a single source can supply the requested quantity.
