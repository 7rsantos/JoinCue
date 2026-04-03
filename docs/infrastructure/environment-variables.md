# Environment Variables (Secrets)

Environment variables are settings that contain sensitive information — like passwords or API keys. They live in a `.env` file on your machine and on Railway, and are **never committed to git** (the `.gitignore` already excludes `.env`).

Think of them like connection strings in a C# `appsettings.json` — except instead of checking them in, you keep them separate so they never accidentally end up in source control.

## Required variables

### Discord

| Variable | Description | Where to get it |
|---|---|---|
| `DISCORD_TOKEN` | The bot's secret login key | Discord Developer Portal → Your App → Bot → Token |
| `DISCORD_CLIENT_ID` | The bot's application ID — needed to register slash commands | Discord Developer Portal → Your App → General Information → Application ID |

### Cloudflare R2

| Variable | Description | Where to get it |
|---|---|---|
| `R2_ACCOUNT_ID` | Your Cloudflare account ID | Cloudflare Dashboard → R2 → Overview |
| `R2_ACCESS_KEY_ID` | R2 access key (like a username for the API) | Cloudflare Dashboard → R2 → Manage API Tokens |
| `R2_SECRET_ACCESS_KEY` | R2 secret key (like a password for the API) | Same as above — only shown once, save it immediately |
| `R2_BUCKET_NAME` | The name of your R2 bucket (e.g. `joincue-sounds`) | You choose this when creating the bucket |
| `R2_PUBLIC_URL` | The public URL for your R2 bucket (used to stream sounds) | Cloudflare Dashboard → R2 → Your Bucket → Settings |

### Development only

| Variable | Description | Where to get it |
|---|---|---|
| `DISCORD_GUILD_ID` | Your Discord server's ID — when set, slash commands are registered to this server only (instant). Leave unset in production for global registration. | Discord: right-click your server → Copy Server ID (Developer Mode must be on) |

> Leave this variable out of your Railway environment entirely. It is only for local development.

### Database

| Variable | Description | Where to get it |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Railway Dashboard → Your PostgreSQL service → Connect → Connection URL |

## What your `.env` file will look like

```env
# Discord
DISCORD_TOKEN=your-bot-token-here
DISCORD_CLIENT_ID=your-application-id-here

# Development only — remove or leave unset in production
# DISCORD_GUILD_ID=your-server-id-here

# Cloudflare R2
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ACCESS_KEY_ID=your-r2-access-key
R2_SECRET_ACCESS_KEY=your-r2-secret-key
R2_BUCKET_NAME=joincue-sounds
R2_PUBLIC_URL=https://pub-xxxx.r2.dev

# Database (PostgreSQL — Railway provides this connection string)
DATABASE_URL="postgresql://user:password@host:5432/joincue"
```

## Setting these on Railway

Railway has a built-in place for environment variables — you don't upload the `.env` file. Instead, you paste each key/value pair into Railway's dashboard under **Variables**. Railway injects them into your app automatically when it runs.
