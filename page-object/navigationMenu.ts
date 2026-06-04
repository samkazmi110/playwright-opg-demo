import { OpgUtilityLinksMenuActions } from "./navigation/submenu/opgUtilityLinksMenu";
import {  MainMenu } from '../enums/navigationMenu/mainMenu';
import { Page, Locator } from '@playwright/test';




export class NavigationMenu {
  readonly page: Page;
  readonly opgUtilityLinks: OpgUtilityLinksMenuActions;

  constructor(page: Page) {
    this.page = page;
    this.opgUtilityLinks = new OpgUtilityLinksMenuActions(this);
  }

  
  getMainMenuItem(name: MainMenu | string): Locator {
    return this.page.getByRole('link', { name: new RegExp(`^${name}$`, 'i') }).first();
  }

  getSecondaryMenuItem(name: string): Locator {
    return this.page.getByRole('link', { name: new RegExp(`^${name}$`, 'i') }).first();
  }

  async clickMainMenuItem(name: MainMenu | string) {
    await this.getMainMenuItem(name).click();
  }

  async clickSecondaryMenuItem(name: string) {
    await this.getSecondaryMenuItem(name).click();
  }

  async hoverMainMenuItem(name: MainMenu | string) {
    await this.getMainMenuItem(name).hover();
  }
}
