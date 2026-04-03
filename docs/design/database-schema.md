# Database Schema

JoinCue uses **PostgreSQL** managed through **Prisma**. PostgreSQL is hosted as a free add-on on Railway — no separate setup needed beyond clicking "Add" in the Railway dashboard.

If you've used Entity Framework in C#, Prisma works the same way — you define your tables in a schema file, run a command to apply the changes, and then use generated code to query the database. No raw SQL needed (though you can if you want).

## Tables

### `UserSound`

Stores the sound file assigned to each user, per server.

> Why "per server"? Because the same person might be in multiple Discord servers and want a different sound in each one.

| Column | Type | Description |
|---|---|---|
| `id` | Integer | Auto-incrementing primary key |
| `userId` | String | The Discord user's ID (unique number Discord assigns every user) |
| `guildId` | String | The Discord server's ID (Discord calls servers "guilds" internally) |
| `fileKey` | String | The path/key of the file in Cloudflare R2. Format: `{guildId}/{userId}/{timestamp}.{ext}` (e.g. `456/123/1711929600000.mp3`) — timestamp ensures uniqueness and avoids conflicts |
| `fileName` | String | The original filename (e.g. `mysound.mp3`) — for display purposes |
| `createdAt` | DateTime | When the sound was first set |
| `updatedAt` | DateTime | When the sound was last changed |

**Rule:** One sound per user per server (`userId` + `guildId` must be unique together).

---

### `WhitelistedChannel`

Stores which voice channels are allowed to trigger join sounds, per server.

| Column | Type | Description |
|---|---|---|
| `id` | Integer | Auto-incrementing primary key |
| `guildId` | String | The Discord server's ID |
| `channelId` | String | The voice channel's ID |
| `createdAt` | DateTime | When the channel was whitelisted |

**Rule:** No duplicate entries — each channel can only be whitelisted once per server (`guildId` + `channelId` must be unique together).

---

## Prisma Schema (the actual config file)

This goes in `prisma/schema.prisma`. Prisma reads this file to know what your database looks like.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model UserSound {
  id        Int      @id @default(autoincrement())
  userId    String
  guildId   String
  fileKey   String
  fileName  String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([userId, guildId])
}

model WhitelistedChannel {
  id        Int      @id @default(autoincrement())
  guildId   String
  channelId String
  createdAt DateTime @default(now())

  @@unique([guildId, channelId])
}
```

## How queries will look (examples)

**Get a user's sound:**
```typescript
const sound = await prisma.userSound.findUnique({
  where: { userId_guildId: { userId: '123', guildId: '456' } }
});
```

**Save or replace a user's sound:**
```typescript
await prisma.userSound.upsert({
  where: { userId_guildId: { userId: '123', guildId: '456' } },
  update: { fileKey: '456/123/1711929600000.mp3', fileName: 'new.mp3' },
  create: { userId: '123', guildId: '456', fileKey: '456/123/1711929600000.mp3', fileName: 'new.mp3' }
});
```

> `upsert` means "update if it exists, insert if it doesn't" — same concept as `MERGE` in SQL.

**Check if a channel is whitelisted:**
```typescript
const entry = await prisma.whitelistedChannel.findUnique({
  where: { guildId_channelId: { guildId: '456', channelId: '789' } }
});
const isWhitelisted = entry !== null;
```
