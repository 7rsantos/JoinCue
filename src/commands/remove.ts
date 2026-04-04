import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';
import { isAdmin } from '../lib/permissions';
import { deleteFile } from '../lib/r2';
import prisma from '../lib/db';

/**
 * Handles the /joincue remove subcommand.
 *
 * Removes the sound assigned to the calling user, or to a target user if one
 * is provided (admin only). Deletes the file from R2 and removes the database record.
 *
 * @param interaction - The slash command interaction from Discord.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const targetUser = interaction.options.getUser('user');

  // If a target user was provided, this is an admin action — enforce the permission check
  if (targetUser) {
    const member = await interaction.guild!.members.fetch(interaction.user.id);
    if (!isAdmin(member)) {
      await interaction.editReply('❌ You need Administrator permission to remove sounds for other users.');
      return;
    }
  }

  const userId = targetUser?.id ?? interaction.user.id;
  const guildId = interaction.guildId!;

  // Look up the existing sound record
  const existing = await prisma.userSound.findUnique({
    where: { userId_guildId: { userId, guildId } },
  });

  if (!existing) {
    if (targetUser) {
      await interaction.editReply(`ℹ️ ${targetUser} doesn't have a join sound set.`);
    } else {
      await interaction.editReply("ℹ️ You don't have a join sound set.");
    }
    return;
  }

  // Delete the database record first, then the R2 file
  await prisma.userSound.delete({
    where: { userId_guildId: { userId, guildId } },
  });

  // Delete the file from R2 — failure is non-fatal, just log the orphan
  deleteFile(existing.fileKey).catch((err) =>
    console.error(`[r2] Failed to delete file ${existing.fileKey}:`, err)
  );

  if (targetUser) {
    await interaction.editReply(`✅ Join sound removed for ${targetUser}.`);
  } else {
    await interaction.editReply('✅ Your join sound has been removed.');
  }
}
