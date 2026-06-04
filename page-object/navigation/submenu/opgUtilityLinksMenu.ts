import { NavigationMenu } from '../../navigationMenu';
import { OPG_UTILITY_LINKS_MENU, OpgUtilityLinksMenu } from '../../../enums/navigationMenu/opgUtilityLinksMenu';

export class OpgUtilityLinksMenuActions {
  constructor(private navMenu: NavigationMenu) {}

  private async clickSecondaryMenuItem(item: OpgUtilityLinksMenu) {
    await this.navMenu.page.waitForLoadState('domcontentloaded');
    await this.navMenu.clickSecondaryMenuItem(item);
    await this.navMenu.page.waitForLoadState('domcontentloaded');
  }

  async careers() {
    await this.clickSecondaryMenuItem(OPG_UTILITY_LINKS_MENU.Careers);
  }

  async investors() {
    await this.clickSecondaryMenuItem(OPG_UTILITY_LINKS_MENU.Investors);
  }

  async reports() {
    await this.clickSecondaryMenuItem(OPG_UTILITY_LINKS_MENU.Reports);
  }
}