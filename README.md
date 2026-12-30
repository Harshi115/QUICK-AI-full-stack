# QuickAI

A full-stack AI SaaS platform built with React, Express, Neon PostgreSQL and Clerk. Users can generate articles, blog titles and images, remove image backgrounds or objects, review résumés, and manage their creations.

## Tech stack

- React and Vite for the frontend
- Express and Node.js for the API
- Neon PostgreSQL for saved creations
- Clerk for sign-in and premium-plan checks
- Gemini, Clipdrop and Cloudinary for AI and image features

## Local development

Prerequisites: Node.js compatible with Vite 7, npm, and accounts for the services you want to use.

```bash
git clone https://github.com/Harshi115/QUICK-AI-full-stack.git
cd QUICK-AI-full-stack
cd server
npm ci
cd ../client
npm ci
```

Create `server/.env` using the included `server/.env.example` as a template. Configure Clerk, Neon, Gemini, Clipdrop and Cloudinary with your own credentials. The database must contain a `creations` table with the columns used by the API: `id`, `user_id`, `prompt`, `content`, `type`, `publish`, `likes` (text array) and `created_at`. Run the additive SQL migration in `server/migrations/001_creations.sql` in the Neon SQL editor. It creates the missing table and indexes without deleting existing rows.

Create `client/.env` using `client/.env.example`. The backend URL should match the local server port (3000 by default).

Start the two apps in separate terminals from the repository root:

```bash
cd server
npm run server
```

```bash
cd client
npm run dev
```

Open the frontend URL printed by Vite. To check the backend is running, visit http://localhost:3000/health. This checks database readiness and whether required configuration is present; it does not validate provider credentials.

For premium features, configure the corresponding premium plan in Clerk. Never place private server keys in the client environment or commit real .env files.

## Reliability checks

Run `npm test` in `server/` for unit and route tests using mock providers, and `npm run build` in `client/` for a production build. The tools report clear errors when provider credentials, credits, or services are unavailable. Uploads are limited to 4 MB (JPG, PNG, WEBP or text-based PDF as appropriate). Text tools use the native Gemini generateContent API with Gemini 3.8 Flash and a supported LOW thinking setting. The default model can be overridden with `GEMINI_MODEL`; Flash-Lite is used with a simpler request configuration if the requested model is unavailable or rejects generation parameters. Invalid credentials and rate limits are not retried. Credentials remain server-side. Set `FRONTEND_ORIGIN` to comma-separated deployed frontend origins if you want to restrict CORS. Actual generation needs valid provider keys and account entitlements.

Résumé review also supports rule-based document checks: standard headings, contact patterns, common technical terms, action verbs, and measurable result patterns. The server automatically uses these checks for recoverable Gemini failures. Premium users can also use Private résumé checks directly in their browser, without uploading the PDF or saving the result to history. The checks analyze actual extracted text, not an AI review or an ATS prediction. Scanned or encrypted PDFs may need to be exported as unlocked, selectable-text PDFs.

## Project layout

- `client/` — frontend pages and reusable components
- `server/controllers/` — AI and user operations
- `server/routes/` — API endpoints
- `server/configs/` — database, file upload and image service configuration

The client and server each have Vercel configuration files. For deployment, set the same environment variables on the relevant Vercel project and point the frontend to the deployed API URL.

## Contributing

Open an issue to report a problem or suggest a feature. For code changes, use a separate branch and describe how you tested the change in your pull request.
