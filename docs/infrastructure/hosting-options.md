# Hosting Options for JoinCue

Since MagiBot went down because of Heroku removing free hosting, here are better options for hosting JoinCue.

## Option 1: Railway (Recommended)

- **What it is:** A modern hosting platform, like Heroku but with a free tier that still exists
- **Free tier:** $5/month in credits included, enough for a small bot
- **Pros:** Easy to deploy, connects directly to GitHub, simple dashboard
- **Cons:** Will eventually cost money if your bot gets popular
- **Link:** https://railway.app

## Option 2: Render

- **What it is:** Similar to Railway
- **Free tier:** Yes, but services spin down after inactivity (bad for bots)
- **Pros:** Free, easy setup
- **Cons:** Free tier sleeps when inactive — your bot will miss joins if it's asleep
- **Link:** https://render.com

## Option 3: Fly.io

- **What it is:** Runs your bot in a Docker container (a portable box your bot lives in)
- **Free tier:** Generous free tier, does NOT sleep
- **Pros:** Reliable free tier, global servers
- **Cons:** Slightly more technical to set up
- **Link:** https://fly.io

## Option 4: A VPS (Virtual Private Server)

- **What it is:** A real computer in a data center that runs your code 24/7
- **Examples:** DigitalOcean ($6/month), Hetzner ($4/month), Linode
- **Pros:** Full control, reliable, cheap at scale
- **Cons:** You manage everything yourself — requires Linux knowledge
- **Recommended for:** After you're comfortable with the basics

## Option 5: Self-host on your own PC

- **What it is:** Run the bot on your own Windows machine
- **Pros:** Free, you own it
- **Cons:** Bot goes offline when your PC is off, requires port setup

## Decision

For now: **Railway** is the best starting point. Easy, has GitHub integration, and won't surprise you with downtime like Render's free tier.

## What the bot needs to run

- Node.js runtime
- FFmpeg — handled automatically via the `ffmpeg-static` npm package (no system installation needed on Railway)
- **Railway PostgreSQL add-on** — free hosted database for storing user sounds and whitelisted channels (survives redeployments; Railway's own filesystem resets on every deploy, so SQLite is not suitable)
- **Cloudflare R2** — for storing the actual sound files

> **Note on audio files:** Sound files are stored in **Cloudflare R2** from v1 — not on Railway's filesystem. Railway's filesystem resets on every deploy, which would wipe all uploaded sounds. R2 is permanent, separate storage that survives redeployments.
