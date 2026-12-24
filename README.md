# Maisa Alam — Portfolio

A responsive, editable portfolio inspired by the open-source [DeveloperFolio](https://github.com/saadpasta/developerFolio) layout. The implementation and styling are original. Built with native HTML, CSS, JavaScript and a small server-side Node.js admin API.

The name is the only personal detail prefilled. Maisa can add her own information without editing code.

## Features

- Home/about, education, skills, research, publications, projects, experience, achievements, contact details and social links.
- Responsive navigation, light/dark themes, reduced-motion-aware animations, project links, images, a dedicated CV section and PDF download, and SEO-friendly pre-rendered HTML.
- Admin panel at `/admin/`: edit profile and dedicated CV section, add/edit/duplicate/reorder/delete entries, upload images and a PDF, manage media, save browser drafts, preview, import/export JSON and publish.
- Static public pages; publishing commits `data/content.json` to `main` on GitHub. Git-connected hosting automatically rebuilds it.
- No scrolling logo strip, "Currently" section, or EmailJS/contact form. A direct email link and editable contact details remain.
- Credentials and GitHub access stay on the server; signed, expiring, HTTP-only sessions; same-origin checks and stale-content protection. There are no plaintext passwords or access tokens in the public source.

## Optional fields

Every portfolio content field is optional. Entries can be saved without a title, and social links can be saved without a platform label or URL. Completely empty entries are retained in the editor but not displayed publicly. Non-empty links, emails and uploads still need to use supported safe formats and meet size limits. Admin login credentials remain required.

## Section visibility

Use Admin → Section visibility to check or uncheck any public section (including Home / About, CV, and Contact). Preview the draft, then Publish. Hidden sections disappear from the public page, navigation, and related hero buttons; existing content stays available in the admin editor, GitHub content file, and backups. Check the section again and publish to restore it. Existing portfolios default to showing every section. Public build output excludes hidden section content, but hiding is not a privacy control: the repository and prior deployments may still contain the original data.

## Local development

Node.js 20 or newer:

```sh
npm run build
npm test
npm run dev
```

Open http://127.0.0.1:3000 and http://127.0.0.1:3000/admin/.

## Set up Maisa's admin login and publishing

The production site is at https://maisa-alam.vercel.app. To rotate the admin password or configure a new environment, choose a unique strong password and create the server-side hash:

```sh
npm run credentials
```

Enter the desired password when prompted (input is hidden). The script creates a Git-ignored, permission-restricted `.env.local` with these values:

- `ADMIN_USERNAME`: `maisa.alam`
- `ADMIN_PASSWORD_HASH`: salted scrypt password hash
- `SESSION_SECRET`: random signing secret
- `GITHUB_TOKEN`: fill in a fine-grained personal access token created by the repository owner, limited to **only** `jabedshariar/maisa` with Contents: Read and write, Metadata: Read. Set an expiry and rotate it before expiration. Do not share it with the portfolio editor or commit it.

To use the originally requested login, enter the requested password in the hidden credential prompt. The password was not committed and must be configured privately by the owner. Use a stronger unique password for a public production deployment, and rotate any password that has been shared in chat. The server uses a per-instance login throttle; for deployment also configure a persistent rate-limiting firewall rule for `POST /api/admin` if available.

### Vercel configuration

1. Import this repository into Vercel. The included `vercel.json` selects the build and static output; Node.js API functions provide the server-side admin.
2. Add the four values above under project Settings → Environment Variables (production; preview only if required). Add optional `SITE_URL` as your canonical https URL, without a trailing slash.
3. Deploy the project. Open `/admin/`, sign in, edit and preview the content, then click **Publish**. The commit triggers a new deployment.
4. Without the GitHub token, admin login and local drafts/preview work, but publication is disabled. Without the credential hash and session secret, admin sign-in is disabled. This is intentional.
5. No access to the host's Vercel or GitHub account is given to the website admin; the admin can manage all portfolio content through the dedicated panel.

The public portfolio is stored in a public GitHub repository. Only upload documents/images/contact information you intend to make public. Inline image uploads are resized and compressed; PDFs are limited to 1.8 MB and overall content to 3 MB. Larger media can be linked from a public HTTPS URL. Draft backup is recommended before changing devices.

Rotate credentials by generating a new `.env.local` (move the original first), updating the deployment variables, revoking the old GitHub token if applicable, and redeploying.

## Project layout

- `data/content.json` — all public portfolio content
- `lib/schema.mjs` — editable fields and validation
- `lib/render.mjs` — shared static/draft renderer
- `public/` — site and dashboard
- `api/admin.mjs` — server-side authentication and GitHub publication
- `scripts/` — local server, build and credential setup
- `tests/` — validation and authentication tests
