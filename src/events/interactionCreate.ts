import { Interaction } from 'discord.js';
import { execute as executeSet } from '../commands/set';
import { execute as executeRemove } from '../commands/remove';
import { execute as executePreview } from '../commands/preview';
import { execute as executeWhitelist } from '../commands/whitelist';

/**
 * Handles the interactionCreate event fired by Discord whenever a user
 * interacts with the bot — including slash commands, buttons, and modals.
 *
 * This handler only processes slash commands (ChatInputCommand). Any other
 * interaction type is ignored.
 *
 * @param interaction - The interaction received from Discord.
 */
export async function handleInteractionCreate(interaction: Interaction): Promise<void> {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'joincue') return;

  const subcommand = interaction.options.getSubcommand(false);
  const subcommandGroup = interaction.options.getSubcommandGroup(false);

  try {
    if (subcommandGroup === 'whitelist') {
      await executeWhitelist(interaction);
    } else if (subcommand === 'set') {
      await executeSet(interaction);
    } else if (subcommand === 'remove') {
      await executeRemove(interaction);
    } else if (subcommand === 'preview') {
      await executePreview(interaction);
    }
  } catch (error) {
    console.error('[interaction] Unhandled error:', error);

    // If we haven't replied yet, send a generic error message
    if (interaction.deferred) {
      await interaction.editReply('❌ Something went wrong. Please try again.').catch(() => null);
    }
  }
}
