# RozhEx project handoff

This file gives Claude project-specific context. The repository is the source of truth; do not rely on old chat history when it conflicts with the current code.

## Project

- RozhEx studio portfolio website for Zheer and Armand.
- Live production site: https://rozhex.vercel.app/
- GitHub repository: https://github.com/zheerkamal33-rgb/AZ-website
- Active working branch at handoff: `cursor-latest`
- Framework: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui.
- Site content is bilingual (English and Kurdish Sorani). Use the existing language provider and translation patterns for all user-facing changes.

## Current state

- Latest pushed commit at handoff: `5277336` (`Use Kurdish screenshots for the cashier gallery`).
- The cashier gallery uses five Kurdish screenshots under `public/work/cashier/kurdish/WebP/` and `src/components/cashier-gallery.tsx`.
- The cashier gallery has an animated enlarged viewer with previous/next buttons, keyboard navigation, and swipe navigation. Preserve these interactions when changing its images or layout.
- Other portfolio project screenshots and galleries live under `public/work/`. Check their existing gallery components before changing assets or presentation.
- The contact form has server-side email configuration options. Never commit `.env.local`, credentials, or API keys; use `.env.example` for variable names.

## Local development

From the repository root:

```bash
npm install
npm run dev
```

The dev server uses port `4317`. Production builds use `npm run build`; lint uses `npm run lint`.

## Important repository instruction

Read `AGENTS.md` before editing. This project uses Next.js `16.4.2`, which has version-specific changes. The repository instructions require reading the relevant installed Next.js guide under `node_modules/next/dist/docs/` before implementing Next.js code changes. Follow the existing patterns and verify behavior on desktop and mobile when making UI changes.

## Working with the owner

- The owner prefers polished, complete design work and asks for concise explanations.
- Keep the existing black-and-gold RozhEx brand where appropriate; project-specific artwork may use its own palette.
- Kurdish content should use the existing Kurdish font and right-to-left layout conventions.
- Avoid replacing screenshot-based portfolio galleries with generic mockups. Preserve the original screenshots and their proportions.
- Before publishing, review the diff and ensure the intended branch is connected to the Vercel production deployment. Do not claim a change is live until deployment is confirmed.
