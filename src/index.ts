import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import { handleVoiceStateUpdate } from './events/voiceStateUpdate';
import { handleInteractionCreate } from './events/interactionCreate';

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
