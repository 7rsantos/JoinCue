-- CreateTable
CREATE TABLE "UserSound" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "guildId" TEXT NOT NULL,
    "fileKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhitelistedChannel" (
    "id" SERIAL NOT NULL,
    "guildId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WhitelistedChannel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserSound_userId_guildId_key" ON "UserSound"("userId", "guildId");

-- CreateIndex
CREATE UNIQUE INDEX "WhitelistedChannel_guildId_channelId_key" ON "WhitelistedChannel"("guildId", "channelId");
