import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';
import { isAdmin } from '../lib/permissions';
import { validateSoundFile } from '../validation/soundFile';
import { uploadFile, deleteFile } from '../lib/r2';
import prisma from '../lib/db';

/** Maps a validation failure reason to the error message shown to the user. */
const VALIDATION_MESSAGES = {
  too_large: '❌ That file is too large. Maximum size is 5MB.',
  wrong_format: '❌ Unsupported format. Please upload an MP3, OGG, or WAV file.',
  too_long: '❌ That file is too long. Maximum duration is 20 seconds.',
};

/**
 * Handles the /joincue set subcommand.
 *
 * Accepts a sound file upload and optionally a target user (admin only).
 * Validates the file, uploads it to R2, deletes the old file if one existed,
 * and saves the reference to the database.
 *
 * @param interaction - The slash command interaction from Discord.
 */
export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  // Defer the reply immediately — file downloads and uploads can take a moment
  // and Discord requires a response within 3 seconds. ephemeral = only visible to the user.
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const targetUser = interaction.options.getUser('user');
  const attachment = interaction.options.getAttachment('file', true);

  // If a target user was provided, this is an admin action — enforce the permission check
  if (targetUser) {
    const member = await interaction.guild!.members.fetch(interaction.user.id);
    if (!isAdmin(member)) {
      await interaction.editReply('❌ You need Administrator permission to set sounds for other users.');
      return;
    }
  }

  const userId = targetUser?.id ?? interaction.user.id;
  const guildId = interaction.guildId!;

  // Download the file from Discord's CDN into a buffer for validation
  let buffer: Buffer;
  try {
    const response = await fetch(attachment.url);
    buffer = Buffer.from(await response.arrayBuffer());
  } catch {
    await interaction.editReply('❌ Failed to download the file. Please try again.');
    return;
  }

  // Validate format, size, and duration
  const result = await validateSoundFile(buffer, attachment.size);
  if (!result.valid) {
    await interaction.editReply(VALIDATION_MESSAGES[result.reason]);
    return;
  }

  // Build the R2 file key using the detected extension (not the filename extension,
  // which could be anything the user named the file)
  const fileKey = `${guildId}/${userId}/${Date.now()}.${result.ext}`;

  // Look up any existing sound so we can delete the old R2 file after uploading the new one
  const existing = await prisma.userSound.findUnique({
    where: { userId_guildId: { userId, guildId } },
  });

  // Upload the new file to R2
  await uploadFile(fileKey, buffer, result.mime);

  // Delete the old R2 file if one existed — failure is non-fatal, just log the orphan
  if (existing) {
    deleteFile(existing.fileKey).catch((err) =>
      console.error(`[r2] Failed to delete old file ${existing.fileKey}:`, err)
    );
  }

  // Save the new file reference to the database (insert or update)
  await prisma.userSound.upsert({
    where: { userId_guildId: { userId, guildId } },
    update: { fileKey, fileName: attachment.name },
    create: { userId, guildId, fileKey, fileName: attachment.name },
  });

  if (targetUser) {
    await interaction.editReply(`✅ Join sound set to **${attachment.name}** for ${targetUser}.`);
  } else {
    await interaction.editReply(`✅ Your join sound has been set to **${attachment.name}**.`);
  }
}
