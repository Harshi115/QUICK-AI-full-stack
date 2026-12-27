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

Create `server/.env` using the included `server/.env.example` as a template. Configure Clerk, Neon, Gemini, Clipdrop and Cloudinary with your own credentials. The database must contain a `creations` table with the columns used by the API: `id`, `user_id`, `prompt`, `content`, `type`, `publish`, `likes` (text array) and `created_at`. The repository does not currently include a database migration.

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

Open the frontend URL printed by Vite. To check the backend is running, visit http://localhost:3000/ and look for its health response.

For premium features, configure the corresponding premium plan in Clerk. Never place private server keys in the client environment or commit real .env files.

## Project layout

- `client/` — frontend pages and reusable components
- `server/controllers/` — AI and user operations
- `server/routes/` — API endpoints
- `server/configs/` — database, file upload and image service configuration

The client and server each have Vercel configuration files. For deployment, set the same environment variables on the relevant Vercel project and point the frontend to the deployed API URL.

## Contributing

Open an issue to report a problem or suggest a feature. For code changes, use a separate branch and describe how you tested the change in your pull request.
