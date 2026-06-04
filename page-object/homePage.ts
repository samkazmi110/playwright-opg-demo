import { expect, Page } from "@playwright/test"
import { BasePage } from "./basePage"


export class HomePage extends BasePage {



    constructor(page: Page){
        super(page)
    }

    async goto() {
        await this.page.goto('/')
    }

    async assertLoaded() {
        await expect(this.page).toHaveTitle(/Home.*OPG/i)
        await expect(this.page.getByRole('heading', { name: /ELECTRICITY IS ONTARIO'S SUPERPOWER/i })).toBeVisible()
    }

    async openBuildCampaignPage() {
        await this.page.locator('a[href*="/build"]').first().click()
    }

}