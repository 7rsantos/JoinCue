import 'dotenv/config';
import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

const command = new SlashCommandBuilder()
  .setName('joincue')
  .setDescription('Manage your join sound')
  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Set a join sound for yourself or another user')
      .addAttachmentOption((opt) =>
        opt.setName('file').setDescription('The sound file to upload (MP3, OGG, or WAV — max 10MB, 20 seconds)').setRequired(true)
      )
      .addUserOption((opt) =>
        opt.setName('user').setDescription('The user to set the sound for (admin only)').setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a join sound for yourself or another user')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('The user to remove the sound for (admin only)').setRequired(false)
      )
  )
  .addSubcommand((sub) =>
    sub
      .setName('preview')
      .setDescription('Hear your current join sound (you must be in a voice channel)')
  )
  .addSubcommandGroup((group) =>
    group
      .setName('whitelist')
      .setDescription('Manage which voice channels trigger join sounds')
      .addSubcommand((sub) =>
        sub
          .setName('add')
          .setDescription('Allow a channel to trigger join sounds')
          .addChannelOption((opt) =>
            opt.setName('channel').setDescription('The voice channel to whitelist').setRequired(true)
          )
      )
      .addSubcommand((sub) =>
        sub
          .setName('remove')
          .setDescription('Stop a channel from triggering join sounds')
          .addChannelOption((opt) =>
            opt.setName('channel').setDescription('The voice channel to remove').setRequired(true)
          )
      )
      .addSubcommand((sub) =>
        sub
          .setName('list')
          .setDescription('See all whitelisted channels')
      )
  );

const rest = new REST().setToken(process.env.DISCORD_TOKEN!);

async function deploy() {
  const clientId = process.env.DISCORD_CLIENT_ID!;
  const guildId = process.env.DISCORD_GUILD_ID;
  const body = [command.toJSON()];

  if (guildId) {
    // Guild-scoped registration — instant, used during development
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body });
    console.log(`Slash commands registered to guild ${guildId}.`);
  } else {
    // Global registration — takes up to 1 hour to propagate, used in production
    await rest.put(Routes.applicationCommands(clientId), { body });
    console.log('Slash commands registered globally.');
  }
}

deploy().catch(console.error);
