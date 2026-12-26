# Aarush Enterprises — Interactive 3D Site

Static HTML/CSS/ES-Module website with a raymarched SDF WebGL stage (`index.html`, `products.html`, `contact.html`) and a Vercel serverless enquiry endpoint (`api/enquiry.js`).

## Local Development

Opening HTML files directly with `file://` blocks ES module imports and `fetch('./data/products.json')`. Serve the folder over HTTP instead:

### Frontend only (static preview)
```powershell
python -m http.server 8080
# or
npx serve .
```
Open `http://localhost:8080/contact.html` (or `/products.html`). Note that `/api/enquiry` is not active on a plain static server, so submitting the form triggers the built-in phone / "Copy my enquiry" fallback.

### Full stack (with `/api/enquiry` serverless function)
1. Copy `.env.example` to `.env.local` and set your keys.
2. Run Vercel dev:
```powershell
npx vercel dev
```
Open `http://localhost:3000/contact`.

---

## Environment Variables (`api/enquiry.js`)

| Variable | Required | Description |
|---|---|---|
| `RESEND_API_KEY` | Yes | Resend API key (`re_...`). |
| `ENQUIRY_TO` | Yes | Destination email address for enquiries. |
| `ENQUIRY_FROM` | Yes | Sender address. **Must be on a domain verified in Resend.** Using `onboarding@resend.dev` only delivers to the Resend account owner's own email during testing; do not assume `arushenterprises.in` can be verified without DNS access. |
| `ALLOWED_ORIGINS` | Recommended | Comma-separated origins allowed to `POST /api/enquiry` (e.g. `https://your-domain.vercel.app`). When unset, same-`Host` origin matching is enforced. |
| `BACKUP_WEBHOOK_URL` | Optional | Webhook URL (such as a Google Apps Script Web App writing to Google Sheets, or an external endpoint backed by Vercel KV) that receives a JSON copy of every valid enquiry. |
| `BACKUP_WEBHOOK_SECRET` | Optional | Shared secret sent in `X-Backup-Secret` header to `BACKUP_WEBHOOK_URL`. |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret key (see hardening guide below). |

### Delivery & Backup Behavior
- `api/enquiry.js` returns `200 OK` **only** when Resend returns an email `id`.
- If Resend fails or email env vars are missing **and** `BACKUP_WEBHOOK_URL` succeeds, `api/enquiry.js` returns `502`/`503` with `backupSaved: true` so the page tells the visitor their enquiry was logged in the backup system while still showing the direct phone (`tel:08047635117`) fallback.

### Rate Limiting Notes
- `api/enquiry.js` enforces an in-memory per-IP limit of **5 requests per 15 minutes**.
- Because Vercel serverless functions scale across ephemeral instances, in-memory rate limiting is **best-effort per instance**.

### Recommended Hardening: Enabling Cloudflare Turnstile
1. Create a Turnstile widget in Cloudflare and copy the **Site Key** and **Secret Key**.
2. Set `TURNSTILE_SECRET_KEY` in Vercel environment variables.
3. In `contact.html`, include the Turnstile script (`https://challenges.cloudflare.com/turnstile/v0/api.js`) and render `<div class="cf-turnstile" data-sitekey="YOUR_SITE_KEY"></div>` inside the `#turnstileSlot` hook.
4. In `js/contact.js`, `getTurnstileToken()` automatically reads `[name="cf-turnstile-response"]` when present and submits it as `turnstileToken` to `api/enquiry.js`, which verifies it against `challenges.cloudflare.com/turnstile/v0/siteverify`.

---

## Range Selector Cut-Outs & Image Rights
- Product cut-outs in `images/range/` are generated from the seller's own IndiaMART catalog photos via `scripts/make-cutouts.py` (using Python 3.12 in `.venv-cutouts` and `rembg` `isnet-general-use` with alpha matting).
- **Note for site owner:** Before publishing to production, please confirm you hold usage rights for all product photographs in `images/range/` and `data/products.json`.
