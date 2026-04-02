# Scholarship Daily Task

A small React application built with Vite for a scholarship workflow with three screens:

- Dashboard
- Daily Task
- Result

The Daily Task section includes a Generate action that calls a backend endpoint to create adaptive questions using ChatGPT 5.4 mini.

## Scripts

- `npm install`
- `npm run dev` (frontend + backend together)
- `npm run dev:web` (frontend only)
- `npm run api`
- `npm run dev:full`
- `npm run build`

## Backend Setup

1. Copy `.env.example` to `.env`.
2. Set `OPENAI_API_KEY` in `.env`.
3. Run `npm run dev:full` to start frontend and backend together.

## API

- `POST /api/generate-daily-questions`
- `GET /api/health`
