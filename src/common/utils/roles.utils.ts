import { DISCORD_ROLE_MAPPING, USER_ROLES, ROLE_HIERARCHY } from '../constants/app.constants';

export function normalizeDiscordRole(name: string): string {
  return (name || '').trim().toLowerCase();
}

export function mapDiscordRolesToInternalRole(discordRoles: string[]): string {
  const normalized = (discordRoles || []).map(normalizeDiscordRole);
  const mappedRoles = normalized
    .map((discordRole) => DISCORD_ROLE_MAPPING[discordRole as keyof typeof DISCORD_ROLE_MAPPING])
    .filter((role) => !!role);

  if (mappedRoles.length === 0) {
    return USER_ROLES.USER;
  }

  const roleOrder = ROLE_HIERARCHY as readonly string[];
  let highestRole: string = USER_ROLES.USER;
  let highestIndex = roleOrder.indexOf(highestRole);

  for (const role of mappedRoles) {
    const idx = roleOrder.indexOf(role);
    if (idx !== -1 && idx < highestIndex) {
      highestRole = role;
      highestIndex = idx;
    }
  }

  return highestRole;
}