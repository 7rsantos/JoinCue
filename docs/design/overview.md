# JoinCue — Design Overview

## What is JoinCue?

JoinCue is a Discord bot that plays a custom sound when a user joins a voice channel. Think of it as your own personal version of MagiBot that you control and host yourself.

## Core Features (v1 — MVP)

- [ ] Each user can assign themselves a personal sound clip
- [ ] When a user joins a voice channel, the bot plays their sound
- [ ] Server admins can whitelist which channels trigger sounds
- [ ] Slash commands for users to manage their sounds

## How it will work (plain English)

```
User joins voice channel
       ↓
Discord notifies the bot (voiceStateUpdate event)
       ↓
Did the user actually change channels? ──No──→ Stop, do nothing
(e.g. mute/unmute/deafen with no channel change)
       ↓ Yes
Is the server in cooldown? ──Yes──→ Stop, do nothing
       ↓ No
Is this channel whitelisted? ──No──→ Stop, do nothing
       ↓ Yes
Does this user have a sound set? ──No──→ Stop, do nothing
       ↓ Yes
Is the bot already busy in another channel? ──Yes──→ Stop, do nothing
       ↓ No
Is the queue already at 3 sounds? ──Yes──→ Stop, drop the request
       ↓ No
Add sound to the queue
       ↓
Bot joins the voice channel (if not already there)
       ↓
Bot plays the next sound in the queue
       ↓
More sounds in queue? ──Yes──→ Play next
       ↓ No
Bot leaves the voice channel
       ↓
2-second cooldown before new sounds can trigger
```

## Audio playback flow

When a sound needs to play:

1. Bot fetches the file from Cloudflare R2 via its public HTTPS URL
2. The URL is passed to `createAudioResource` from `@discordjs/voice`, which pipes it through FFmpeg
3. FFmpeg converts the audio to Opus format (what Discord requires)
4. The Opus stream is sent to the voice channel

No file is saved to disk at any point. The stream goes directly from R2 → FFmpeg → Discord.

## "Bot is busy" definition

The bot is considered **busy** in a server any time it has an active voice connection — whether it is currently playing audio or briefly idle between queue items. It only becomes free once it fully disconnects after the queue empties.

This means: if a user joins while the bot is between sounds (queue has more items), their join is still ignored. The bot does not accept new events mid-queue.

## In-memory state

The queue and per-server cooldown are stored in memory (not the database). This means:

- A bot restart clears any active queue and resets cooldowns — acceptable given the queue is short-lived and the cooldown is only 2 seconds
- No extra DB tables or queries needed for transient state

Both are implemented as a `Map<guildId, ...>` in the bot process.

## Proposed Tech Stack

| Component | Choice | Why |
|---|---|---|
| Language | TypeScript (Node.js) | Same as MagiBot, large community, lots of guides |
| Discord library | discord.js v14 | Most popular, best documentation |
| Audio | @discordjs/voice + ffmpeg-static | Official Discord voice library; ffmpeg-static bundles FFmpeg as an npm package so no system installation is needed on Railway |
| Testing | Vitest | TypeScript-native test framework — like xUnit in C#; used for unit testing logic layers |
| Database | PostgreSQL via Prisma | Free Railway add-on; survives redeployments unlike SQLite on Railway's filesystem |
| File storage | Cloudflare R2 | Permanent storage for sound files — survives redeployments |
| Hosting | Railway | Free tier, GitHub integration, simple dashboard |

## Permissions the bot needs

- `Connect` — to join voice channels
- `Speak` — to play audio in voice channels
- `Use Voice Activity` — required for audio bots

## Project Structure (planned)

```
JoinCue/
├── docs/              ← You are here (design, research, proposals)
│   ├── design/
│   ├── infrastructure/
│   ├── research/
│   └── proposals/
├── prisma/            ← Database schema (Prisma)
├── src/               ← The actual bot code (added later)
│   └── tests/         ← Unit tests (Vitest)
├── .env               ← Secret keys (never committed to git)
├── .env.example       ← Placeholder template — safe to commit
└── README.md
```

> Note: Sound files are stored in **Cloudflare R2**, not on disk. There is no local `sounds/` folder.
