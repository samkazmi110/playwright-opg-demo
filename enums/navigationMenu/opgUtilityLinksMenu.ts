export const OPG_UTILITY_LINKS_MENU = {
  Careers: 'Careers',
  Investors: 'Investors',
  Reports: 'Reports'
} as const;

export type OpgUtilityLinksMenu = (typeof OPG_UTILITY_LINKS_MENU)[keyof typeof OPG_UTILITY_LINKS_MENU];