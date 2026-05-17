import {test, expect} from '@playwright/test';

test('Assignment 1, Test 1', async ({browser}) => 
    {
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await expect(page.getByPlaceholder('you@email.com')).toBeVisible();
        await expect(page.getByRole('button', {name: 'Sign In'})).toBeVisible();

    }
)

test('Assignment 1, Test 2', async ({browser}) => 
    {
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await expect(page.getByLabel('Password')).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Sign in to EventHub' })).toBeVisible();
        await expect(page).toHaveURL(/\/login/);
    }
)