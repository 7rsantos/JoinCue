# JoinCue — Context for Claude

## What this project is

JoinCue is a Discord bot that plays a custom sound when a user joins a voice channel. It is a self-hosted replacement for MagiBot (which went offline when Heroku removed free hosting in 2022).

## User

Ricardo has several years of programming experience, primarily in **SQL, C#, and Java**. He also knows some React and uses TypeScript at work. He is new to **Node.js** specifically. Explain things in simple, direct terms rather than dense technical language — he knows how to code, he just doesn't want to get lost in unfamiliar ecosystem jargon.

## Project docs

- `docs/research/magibot-research.md` — Research on MagiBot (the inspiration)
- `docs/design/overview.md` — Overall design, tech stack, and flow diagram
- `docs/design/database-schema.md` — Prisma schema with table definitions and example queries
- `docs/infrastructure/hosting-options.md` — Where to host the bot (Railway decided)
- `docs/infrastructure/environment-variables.md` — All secrets/env vars and where to get them
- `docs/infrastructure/deploy-checklist.md` — One-time manual setup steps (Discord Portal, R2, Railway, command registration)
- `docs/design/user-feedback-messages.md` — All bot response messages per command and situation
- `docs/proposals/v1-scope.md` — What v1 should and should not include
- `docs/lessons-learned.md` — Things that went wrong during development and how they were fixed

## Tech stack (decided)

- **Language:** TypeScript (Node.js)
- **Discord library:** discord.js v14
- **Audio:** @discordjs/voice + ffmpeg-static (bundles FFmpeg as an npm package — no system installation needed)
- **Testing:** Vitest (unit tests for validation logic, queue logic, and permission checks)
- **Database:** PostgreSQL (via Prisma) — hosted as a free Railway add-on alongside the bot
- **Hosting:** Railway
- **File storage:** Cloudflare R2 (sound files — persists across deployments)
- **Secrets:** Stored in `.env` file (never committed to git)

## Key technical facts

- Bot needs `GuildVoiceStates` intent enabled in code or voice events won't fire (not a privileged intent — no portal toggle needed)
- Bot needs `GuildMembers` privileged intent enabled in the Discord Developer Portal to resolve @user mentions in slash commands (`/joincue set @user`, `/joincue remove @user`)
- Bot needs `Connect`, `Speak`, `Use Voice Activity` permissions
- Audio must go through FFmpeg to convert to Opus format for Discord
- `voiceStateUpdate` event: check `newState.channelId !== null && oldState.channelId !== newState.channelId` to detect any channel entry (fresh join OR channel switch), while ignoring mute/unmute/deafen
- Bot can only be in one voice channel per server at a time

## Git commit convention

All commits must use one of these prefixes:
- `Feature:` — new functionality added
- `Fix:` — bug or error corrected
- `Chore:` — setup, config, dependencies, tooling, documentation
- `Refactor:` — code restructured without changing behavior

## Development environment

- Windows 11
- Working directory: `C:\Users\ricar\git\JoinCue`
