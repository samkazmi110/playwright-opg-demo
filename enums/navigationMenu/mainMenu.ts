export const MAIN_MENU = {
  About: 'About',
  PowerGeneration: 'Power generation',
  ProjectsAndServices: 'Projects & services',
  Communities: 'Communities',
  NewsAndResources: 'News & resources'
} as const;

export type MainMenu = (typeof MAIN_MENU)[keyof typeof MAIN_MENU];
