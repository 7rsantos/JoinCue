# JoinCue

A Discord bot that plays a custom sound when a user joins a voice channel. Self-hosted replacement for MagiBot.

## What it does

- Each user sets their own personal join sound via a slash command
- When they join a whitelisted voice channel, the bot plays their sound
- Server admins control which channels trigger sounds and can manage sounds on behalf of other users

## Commands

| Command | Who | Description |
|---|---|---|
| `/joincue set` | Anyone | Upload a sound file for yourself |
| `/joincue set @user` | Admin | Upload a sound file for another user |
| `/joincue remove` | Anyone | Remove your join sound |
| `/joincue remove @user` | Admin | Remove another user's join sound |
| `/joincue preview` | Anyone | Hear your current sound (must be in a voice channel) |
| `/joincue whitelist add #channel` | Admin | Allow a channel to trigger join sounds |
| `/joincue whitelist remove #channel` | Admin | Stop a channel from triggering join sounds |
| `/joincue whitelist list` | Admin | List all whitelisted channels |

**Sound file limits:** MP3, OGG, or WAV — max 10MB, max 20 seconds.

## Tech stack

- **Runtime:** Node.js + TypeScript
- **Discord:** discord.js v14 + @discordjs/voice
- **Audio:** ffmpeg-static (bundled FFmpeg — no system installation needed)
- **Database:** PostgreSQL via Prisma (hosted on Railway)
- **File storage:** Cloudflare R2
- **Hosting:** Railway
- **Tests:** Vitest

## Setup

See [`docs/infrastructure/deploy-checklist.md`](docs/infrastructure/deploy-checklist.md) for the full step-by-step setup guide covering Discord Developer Portal, Cloudflare R2, and Railway.

## Local development

1. Clone the repo
2. Copy `.env.example` to `.env` and fill in your values
3. Install dependencies:
   ```
   npm install
   ```
4. Apply database migrations:
   ```
   npx prisma migrate deploy
   ```
5. Register slash commands to your development server:
   ```
   npm run deploy-commands
   ```
6. Start the bot:
   ```
   npm run dev
   ```

## Running tests

```
npm test
```

With coverage:

```
npm test -- --coverage
```

## Project docs

| Document | Description |
|---|---|
| [`docs/design/overview.md`](docs/design/overview.md) | How the bot works, flow diagram, design decisions |
| [`docs/design/database-schema.md`](docs/design/database-schema.md) | Database tables and example queries |
| [`docs/design/user-feedback-messages.md`](docs/design/user-feedback-messages.md) | All bot response messages |
| [`docs/proposals/v1-scope.md`](docs/proposals/v1-scope.md) | What v1 includes and excludes |
| [`docs/infrastructure/deploy-checklist.md`](docs/infrastructure/deploy-checklist.md) | One-time setup steps |
| [`docs/infrastructure/environment-variables.md`](docs/infrastructure/environment-variables.md) | All environment variables and where to get them |
| [`docs/lessons-learned.md`](docs/lessons-learned.md) | Things that went wrong and how they were fixed |
