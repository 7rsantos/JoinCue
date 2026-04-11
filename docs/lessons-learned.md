# Lessons Learned

Things that went wrong or were surprising during development, recorded so they don't happen again.

---

## 1. Prisma 7 broke the schema format

**What happened:** Running `npx prisma init` installed Prisma 7 by default. Prisma 7 removed support for the `url` property inside `schema.prisma` and requires a separate `prisma.config.ts` file instead — a significant breaking change from every tutorial and guide online.

**Fix:** Downgraded to Prisma 5 (`npm install @prisma/client@^5` and `npm install --save-dev prisma@^5`), which uses the traditional schema format.

**Lesson:** When installing tools that have major version releases, check whether the latest version has breaking changes before assuming the docs apply.

---

## 2. `file-type` is ESM-only from v15 onwards

**What happened:** Installed `file-type@16` expecting CommonJS support. The import worked syntactically but `fileTypeFromBuffer` was `undefined` at runtime because the package is ESM-only and tsx converts dynamic `import()` to `require()` under the hood, which can't load ESM modules.

**Fix:** Downgraded to `file-type@14` (last CJS-compatible version) and updated the call from `fileTypeFromBuffer(buffer)` to `FileType.fromBuffer(buffer)`.

**Lesson:** Several popular npm packages (file-type, music-metadata, chalk, etc.) have gone ESM-only in recent major versions. If staying with CommonJS, pin these to the last CJS-compatible version.

---

## 3. `ffmpeg-static` doesn't add itself to PATH

**What happened:** `ffmpeg-static` was installed and provided the FFmpeg binary, but `@discordjs/voice` (via prism-media) spawns `ffmpeg` as a system command and looks for it in the system PATH. On Railway, system FFmpeg is not installed, so the bot would join a voice channel and immediately leave without playing anything — no error, no logs.

**Fix:** Added this to `src/index.ts` at startup:
```typescript
import ffmpegPath from 'ffmpeg-static';
import path from 'path';
if (ffmpegPath) {
  process.env.PATH = `${process.env.PATH}${path.delimiter}${path.dirname(ffmpegPath)}`;
}
```

**Lesson:** Bundled binaries (like `ffmpeg-static`) don't register themselves anywhere. You have to manually make them discoverable.

---

## 4. FFmpeg cannot make HTTP requests inside Railway containers

**What happened:** Even after fixing the PATH issue, audio still didn't play on Railway. The original code passed the R2 public URL as a string to `createAudioResource()`, which tells FFmpeg to fetch the URL itself. FFmpeg's outbound HTTP requests are blocked in Railway's container network, even though Node.js HTTP requests work fine.

**Fix:** Fetch the audio file in Node.js first, then pass the buffer as a Readable stream to `createAudioResource` with `StreamType.Arbitrary`. FFmpeg receives the data via stdin and never needs to make a network request.

```typescript
const response = await fetch(url);
const buffer = Buffer.from(await response.arrayBuffer());
const resource = createAudioResource(Readable.from(buffer), { inputType: StreamType.Arbitrary });
```

**Lesson:** Node.js and child processes (like FFmpeg) don't share the same network context in containerized environments. If a child process needs data from the internet, fetch it in Node.js and pipe it in.

---

## 5. Railway has two database connection URLs

**What happened:** Railway provides an internal URL (`postgres.railway.internal`) and a public URL (`junction.proxy.rlwy.net`). The internal URL only works within Railway's own network. Using it in a local `.env` for development causes a connection failure.

**Fix:** Always use the public URL in your local `.env`. The internal URL is only useful if you have multiple Railway services that need to talk to each other.

---

## 6. `GuildVoiceStates` is not a privileged intent

**What happened:** Documentation referenced enabling `GuildVoiceStates` in the Discord Developer Portal alongside `GuildMembers`. `GuildVoiceStates` doesn't appear in the Privileged Gateway Intents list because it isn't privileged — it only needs to be declared in code.

**Fix:** Only `GuildMembers` (and `Presence` if needed) require manual enablement in the portal. `GuildVoiceStates` is enabled by including it in the `intents` array when creating the Discord client.

---

## 7. discord.js deprecated the `ephemeral` flag

**What happened:** Passing `{ ephemeral: true }` to `deferReply()` produced a deprecation warning in discord.js v14. The API changed to use `MessageFlags` instead.

**Fix:**
```typescript
// Old
await interaction.deferReply({ ephemeral: true });

// New
import { MessageFlags } from 'discord.js';
await interaction.deferReply({ flags: MessageFlags.Ephemeral });
```

---

## 8. Global slash command registration takes up to 1 hour

**What happened:** Running `npm run deploy-commands` without `DISCORD_GUILD_ID` set registers commands globally. They don't appear in Discord immediately — propagation takes up to 1 hour.

**Fix:** During development, set `DISCORD_GUILD_ID` in `.env` to register commands to your server only (instant). Remove it (or leave it unset) for production global registration.

---

## 9. Audio player errors are silently swallowed without a listener

**What happened:** The `AudioPlayer` emits `error` events. Without an explicit `.on('error', ...)` listener, these errors disappear silently — the bot joins a channel, nothing plays, and it leaves. No log output at all.

**Fix:** Added an error listener when creating the player:
```typescript
state.player.on('error', (error) => {
  console.error(`[audio] Player error for guild ${guildId}:`, error);
});
```

**Lesson:** In Node.js, unhandled `error` events on EventEmitters crash the process (or are silently dropped depending on context). Always add error listeners to audio/stream objects.
