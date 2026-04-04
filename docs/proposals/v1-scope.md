# Proposal: JoinCue v1 Scope

## Goal

Build the simplest version of JoinCue that actually works and is useful.

## What's IN scope for v1

### Bot commands (slash commands)

| Command | Who can use it | What it does |
|---|---|---|
| `/joincue set` | Any user | Upload a sound file for yourself |
| `/joincue set @user` | Admin only | Upload a sound file on behalf of another user |
| `/joincue remove` | Any user | Remove your personal sound |
| `/joincue remove @user` | Admin only | Remove another user's sound |
| `/joincue preview` | Any user | Hear your current sound (user must be in a voice channel — any channel, not just whitelisted ones). Bypasses cooldown and queue cap, goes to the front of the queue. Still blocked if the bot is busy in a different voice channel. |
| `/joincue whitelist add #channel` | Admin only | Allow a channel to trigger sounds |
| `/joincue whitelist remove #channel` | Admin only | Stop a channel from triggering sounds |
| `/joincue whitelist list` | Admin only | See all whitelisted channels |

> **Implementation note:** `/joincue set` and `/joincue set @user` are the same slash command in discord.js — `@user` is an optional `user` parameter on the command, not a separate command. Same applies to `/joincue remove`. The bot checks whether the `user` parameter was provided and applies admin permission enforcement only when it is.

### Automatic behavior

- **What triggers a sound:** Joining a channel from outside, OR switching from one channel to another. Muting, unmuting, deafening, or any other state change that doesn't involve moving channels does NOT trigger a sound.
- When a user enters a whitelisted voice channel → bot plays their sound (if they have one set)
- Bot joins the channel, plays the sound, then leaves immediately after the queue clears
- **Queue:** Sounds play first-come-first-served. If multiple users join at the same time, the first event received wins and others are queued behind it
- **Queue cap:** Maximum 3 sounds in the queue at once — any joins beyond that are dropped
- **Cooldown:** After the queue clears, a 2-second cooldown (per server) starts before new sounds can be triggered (prevents spam from someone leaving and rejoining repeatedly)
- **Busy behavior:** If the bot is already playing in one voice channel, joins in other channels are ignored until the bot is free
- **Join failure:** If the bot fails to join a voice channel (e.g. permissions revoked, channel deleted), that sound is dropped from the queue, the error is logged, and the bot moves on to the next item. The user is not notified.

### Sound file rules (v1)

- Max file size: 10MB
- Accepted formats: MP3, OGG, WAV
- Max duration: 20 seconds
- Validation happens at upload time — files that exceed the size/duration limit or are the wrong format are rejected immediately with a clear error message
- Format is validated by reading the file's magic bytes using the `file-type` npm package — not by extension or MIME type, both of which can be spoofed by renaming a file
- Duration is validated using the `music-metadata` npm package, which reads audio metadata from the file buffer. This is separate from `file-type` — format detection and duration reading require different tools


### Storage

- Sound files are stored in **Cloudflare R2** (persists across deployments, free tier available)
- When a user sets a new sound, the old file in R2 is deleted to avoid orphaned files building up. If the R2 delete fails, the DB update still proceeds and the error is logged — the user is not blocked by a cleanup failure
- The database stores the R2 file reference per user
- Database is **PostgreSQL**, hosted as a free Railway add-on (survives redeployments)

### Permissions

- **Admin commands** (e.g. `/joincue set @user`, whitelisting) require Discord's built-in **Administrator** permission
- Server owners have this automatically
- Rationale: JoinCue is a private bot for a trusted group of friends — a custom role is unnecessary complexity for v1

## Testing

Unit tests cover the logic that doesn't require a real Discord connection or network calls. The goal is to catch bugs in the rules we've defined before they ever reach production.

### What gets tested

| Area | What we test |
|---|---|
| File validation | Correctly rejects files over 10MB, over 20 seconds, or wrong format |
| Queue logic | Respects the cap of 3, cooldown timer, first-come-first-served order |
| Permission checks | Correctly identifies admin vs. non-admin users |

### What does NOT get tested (v1)

- Actual audio playback — requires a live Discord connection
- R2 file uploads — requires a real network call
- End-to-end slash command flows — too much setup for v1

### Testing library

**Vitest** — TypeScript-native, fast, minimal setup. Same idea as xUnit in C#: write a test file, describe what you're testing, assert the expected result.

## What's OUT of scope for v1

- Exit sounds (when user leaves)
- Per-server sound libraries / soundboards
- Web dashboard
- Analytics or usage tracking
- Salt ranking or karaoke mode (MagiBot extras)
- YouTube/URL-based sounds (legal gray area, complex to implement)

## Success criteria

- Bot stays online 24/7 on Railway
- Sounds play reliably within 1-2 seconds of a user joining
- At least 1 Discord server (yours) using it successfully

## Next steps after v1

1. Add exit sounds
2. Add a sound preview in a DM (so you can test before setting)
3. Add a per-server sound library / soundboard
4. Consider a simple web dashboard
