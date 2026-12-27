# Vendored skills

Copied on 2026-12-27 from [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) at commit `18e8440`. They are Vercel's work, not Sparkie's.

- `composition-patterns`, `react-best-practices`, `react-view-transitions`: MIT, as their `SKILL.md` states.
- `web-design-guidelines`: rules from [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines) (MIT), pinned by upstream.
- `writing-guidelines`: rules from [vercel-labs/writing-guidelines](https://github.com/vercel-labs/writing-guidelines) (MIT), pinned here (upstream fetched them live).

Some of these rules are written for Next.js or Vercel's docs. Sparkie is a Vite app on Render, so rules about server components, `next/*` or Vercel's docs system don't apply.

## Motion AI Kit

`motion/` (skill), `../agents/motion-reviewer.md` and the `motion` server in `/.mcp.json` (`https://mcp.motion.dev`, no key) come from Motion's [motion-ai](https://github.com/motiondivision/ai-kit) 14.5.0 (MIT), installed by hand on 2026-12-27 with its defaults for a project and Claude Code on a personal plan, because its installer needs an interactive terminal. The skill only points to the skills Motion's server provides, so they stay current. Re-run `npx motion-ai` in a terminal to update.
