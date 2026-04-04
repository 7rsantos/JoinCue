import { ChatInputCommandInteraction, PermissionFlagsBits, MessageFlags, ChannelType, GuildChannel } from 'discord.js';
import { isAdmin } from '../lib/permissions';
import prisma from '../lib/db';

/**
 * Handles the /joincue whitelist subcommand group.
 *
 * All whitelist commands are admin-only. Routes to the appropriate handler
 * based on which subcommand was used (add, remove, or list).
 *
 * @param interaction - The slash command interaction from Discord.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  // All whitelist commands require Administrator permission
  const member = await interaction.guild!.members.fetch(interaction.user.id);
  if (!isAdmin(member)) {
    await interaction.editReply('❌ You need Administrator permission to manage whitelisted channels.');
    return;
  }

  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'add') {
    await handleAdd(interaction);
  } else if (subcommand === 'remove') {
    await handleRemove(interaction);
  } else if (subcommand === 'list') {
    await handleList(interaction);
  }
}

/**
 * Adds a voice channel to the whitelist for this server.
 * Once whitelisted, user join sounds will trigger in that channel.
 *
 * @param interaction - The slash command interaction from Discord.
 */
async function handleAdd(interaction: ChatInputCommandInteraction): Promise<void> {
  const channel = interaction.options.getChannel('channel', true);
  const guildId = interaction.guildId!;

  // Only voice channels can trigger join sounds
  if (channel.type !== ChannelType.GuildVoice && channel.type !== ChannelType.GuildStageVoice) {
    await interaction.editReply('❌ That is not a voice channel. Please select a voice channel.');
    return;
  }

  // Check that the bot has permission to join and speak in the channel.
  // This catches private channels the bot cannot access before they get whitelisted.
  const guildChannel = channel as GuildChannel;
  const botPermissions = guildChannel.permissionsFor(interaction.client.user!);
  if (!botPermissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak])) {
    await interaction.editReply(`❌ I don't have permission to join **${channel.name}**. Make sure I have View Channel, Connect, and Speak permissions there first.`);
    return;
  }

  const existing = await prisma.whitelistedChannel.findUnique({
    where: { guildId_channelId: { guildId, channelId: channel.id } },
  });

  if (existing) {
    await interaction.editReply(`ℹ️ **${channel.name}** is already whitelisted.`);
    return;
  }

  await prisma.whitelistedChannel.create({
    data: { guildId, channelId: channel.id },
  });

  await interaction.editReply(`✅ **${channel.name}** will now trigger join sounds.`);
}

/**
 * Removes a voice channel from the whitelist for this server.
 * Join sounds will no longer trigger in that channel.
 *
 * @param interaction - The slash command interaction from Discord.
 */
async function handleRemove(interaction: ChatInputCommandInteraction): Promise<void> {
  const channel = interaction.options.getChannel('channel', true);
  const guildId = interaction.guildId!;

  const existing = await prisma.whitelistedChannel.findUnique({
    where: { guildId_channelId: { guildId, channelId: channel.id } },
  });

  if (!existing) {
    await interaction.editReply(`ℹ️ **${channel.name}** is not whitelisted.`);
    return;
  }

  await prisma.whitelistedChannel.delete({
    where: { guildId_channelId: { guildId, channelId: channel.id } },
  });

  await interaction.editReply(`✅ **${channel.name}** will no longer trigger join sounds.`);
}

/**
 * Lists all whitelisted voice channels for this server.
 *
 * @param interaction - The slash command interaction from Discord.
 */
async function handleList(interaction: ChatInputCommandInteraction): Promise<void> {
  const guildId = interaction.guildId!;

  const channels = await prisma.whitelistedChannel.findMany({
    where: { guildId },
  });

  if (channels.length === 0) {
    await interaction.editReply('ℹ️ No channels are whitelisted yet. Use /joincue whitelist add to add one.');
    return;
  }

  // Resolve channel IDs to names using the guild's channel cache
  const channelNames = channels
    .map((c) => interaction.guild!.channels.cache.get(c.channelId)?.name ?? `unknown (${c.channelId})`)
    .map((name) => `**${name}**`)
    .join(', ');

  await interaction.editReply(`📋 Whitelisted channels: ${channelNames}`);
}
