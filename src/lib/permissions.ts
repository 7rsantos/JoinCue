import { GuildMember, PermissionFlagsBits } from 'discord.js';

/**
 * Returns true if the given guild member has the Administrator permission.
 * Used to gate admin-only slash command actions (e.g. setting sounds for other
 * users, managing whitelisted channels).
 *
 * @param member - The Discord guild member to check.
 */
export function isAdmin(member: GuildMember): boolean {
  return member.permissions.has(PermissionFlagsBits.Administrator);
}
