import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';
import prisma from '../lib/db';
import { enqueuePreview, isBusyInAnotherChannel } from '../lib/audio';

/**
 * Handles the /joincue preview subcommand.
 *
 * Plays the calling user's current join sound in the voice channel they are in.
 * The user must be in a voice channel — any channel, not just whitelisted ones.
 *
 * Preview bypasses the cooldown and queue cap, and goes to the front of the queue.
 * It is still blocked if the bot is currently busy in a different voice channel.
 *
 * @param interaction - The slash command interaction from Discord.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const member = await interaction.guild!.members.fetch(interaction.user.id);
  const channelId = member.voice.channelId;

  // User must be in a voice channel to preview
  if (!channelId) {
    await interaction.editReply('❌ You need to be in a voice channel to preview your sound.');
    return;
  }

  const userId = interaction.user.id;
  const guildId = interaction.guildId!;

  // Check if the user has a sound set
  const userSound = await prisma.userSound.findUnique({
    where: { userId_guildId: { userId, guildId } },
  });

  if (!userSound) {
    await interaction.editReply("ℹ️ You don't have a join sound set yet. Use /joincue set to add one.");
    return;
  }

  // Preview is blocked if the bot is busy in a different channel
  if (isBusyInAnotherChannel(guildId, channelId)) {
    await interaction.editReply('❌ The bot is currently busy in another channel. Try again in a moment.');
    return;
  }

  // Add to the front of the queue, bypassing cooldown and queue cap
  enqueuePreview(guildId, channelId, userSound.fileKey, interaction.guild!);

  await interaction.editReply('✅ Playing your sound now.');
}
