import { describe, it, expect } from 'vitest';
import { isAdmin } from '../lib/permissions';
import { GuildMember, PermissionFlagsBits, PermissionsBitField } from 'discord.js';

/** Builds a minimal GuildMember-like object with the given permissions. */
function makeMember(flags: bigint[]): GuildMember {
  return {
    permissions: new PermissionsBitField(flags),
  } as GuildMember;
}

describe('isAdmin', () => {
  it('returns true for a member with the Administrator permission', () => {
    const member = makeMember([PermissionFlagsBits.Administrator]);
    expect(isAdmin(member)).toBe(true);
  });

  it('returns false for a member with no permissions', () => {
    const member = makeMember([]);
    expect(isAdmin(member)).toBe(false);
  });

  it('returns false for a member with other permissions but not Administrator', () => {
    const member = makeMember([PermissionFlagsBits.ManageMessages, PermissionFlagsBits.KickMembers]);
    expect(isAdmin(member)).toBe(false);
  });

  it('returns true for a member with Administrator alongside other permissions', () => {
    const member = makeMember([PermissionFlagsBits.Administrator, PermissionFlagsBits.ManageMessages]);
    expect(isAdmin(member)).toBe(true);
  });
});
