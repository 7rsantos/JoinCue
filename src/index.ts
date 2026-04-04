import 'dotenv/config';
import path from 'path';
import ffmpegPath from 'ffmpeg-static';
import { Client, GatewayIntentBits } from 'discord.js';
import { handleVoiceStateUpdate } from './events/voiceStateUpdate';
import { handleInteractionCreate } from './events/interactionCreate';

// Add ffmpeg-static's binary directory to PATH so @discordjs/voice can find it.
// Railway does not have FFmpeg installed system-wide, so without this the bot
// joins voice channels but plays nothing.
if (ffmpegPath) {
  process.env.PATH = `${process.env.PATH}${path.delimiter}${path.dirname(ffmpegPath)}`;
  console.log(`[ffmpeg] Binary found at: ${ffmpegPath}`);
} else {
  console.error('[ffmpeg] ffmpeg-static binary not found — audio will not work');
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
  ],
});

client.once('clientReady', () => {
  console.log(`Logged in as ${client.user?.tag}`);
});

client.on('voiceStateUpdate', handleVoiceStateUpdate);
client.on('interactionCreate', handleInteractionCreate);

client.login(process.env.DISCORD_TOKEN);
