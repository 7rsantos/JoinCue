# Deploy Checklist

These are the manual steps required before JoinCue can run. Most of these are one-time setup tasks in external dashboards.

## 1. Discord Developer Portal

Go to: https://discord.com/developers/applications

### Create the application
1. Click **New Application** → give it a name (e.g. `JoinCue`)
2. Go to **General Information** → copy the **Application ID** → this is your `DISCORD_CLIENT_ID`

### Create the bot
1. Go to **Bot** → click **Add Bot**
2. Under **Token** → click **Reset Token** → copy it → this is your `DISCORD_TOKEN` (only shown once)
3. Under **Privileged Gateway Intents**, enable **both** of these:
   - `Server Members Intent` — required to resolve @user mentions in slash commands
   - `Voice State Intent` — required to detect when users join voice channels
   - ⚠️ Without these, the bot silently fails to respond to voice joins and @user commands

### Invite the bot to your server
1. Go to **OAuth2 → URL Generator**
2. Under **Scopes**, check: `bot` and `applications.commands`
3. Under **Bot Permissions**, check: `Connect`, `Speak`, `Use Voice Activity`
4. Copy the generated URL, open it in your browser, and add the bot to your server

---

## 2. Cloudflare R2

1. Create a Cloudflare account if you don't have one
2. Go to **R2** → create a new bucket (e.g. `joincue-sounds`)
3. Go to **R2 → Manage API Tokens** → create a token with **Object Read & Write** permissions → copy the **Access Key ID** and **Secret Access Key**
4. Go to your bucket → **Settings** → enable **Public Access** → copy the public URL (e.g. `https://pub-xxxx.r2.dev`)

---

## 3. Railway

1. Create a Railway account and link your GitHub repo
2. Add a **PostgreSQL** service to your project (Railway add-on — free)
3. Copy the **Connection URL** from the PostgreSQL service → this is your `DATABASE_URL`
4. Go to your bot service → **Variables** → add all values from `.env.example`

---

## 4. Slash command registration

Slash commands must be registered with Discord's API before they appear in servers. This is a separate step from starting the bot.

- **Development:** Register to a single server for instant updates — set `DISCORD_GUILD_ID` in your `.env` and run:
  ```
  npm run deploy-commands
  ```
- **Production:** Register globally (visible in all servers, takes up to 1 hour to propagate) — leave `DISCORD_GUILD_ID` unset and run the same command

You only need to re-run this when you add, remove, or rename a slash command. Normal bot restarts do not require it.

---

## 5. First run checklist

- [ ] `.env` file populated with all required variables
- [ ] Privileged intents enabled in Discord Developer Portal
- [ ] Bot invited to your server with correct permissions
- [ ] PostgreSQL provisioned on Railway and `DATABASE_URL` set
- [ ] R2 bucket created and public access enabled
- [ ] Slash commands registered (`npm run deploy-commands`)
- [ ] At least one voice channel whitelisted (`/joincue whitelist add`)
