//import all pages here and use it in tests
import { Page } from '@playwright/test';
import { HomePage } from '../page-object/homePage';
import { OpgUtilityLinksPage } from '../page-object/opgUtilityLinksPage';
import { NavigationMenu } from '../page-object/navigationMenu';

export class PageManager {
    readonly page: Page
    readonly homePage: HomePage
    readonly opgUtilityLinksPage: OpgUtilityLinksPage
    readonly navigationMenu: NavigationMenu

    constructor(page: Page){
        this.page = page
        this.homePage = new HomePage(page)
        this.opgUtilityLinksPage = new OpgUtilityLinksPage(page)
        this.navigationMenu = new NavigationMenu(page)
    }
}