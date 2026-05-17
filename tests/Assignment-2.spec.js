import {test, expect} from '@playwright/test';

test('Assignment 2, Test 1', async ({page})=> 
    {
        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await expect(page).toHaveTitle(/EventHub/i);
        await expect(page.getByPlaceholder('you@email.com')).toBeVisible();
        await expect(page.getByRole('button', {name: 'Sign In'})).toBeVisible();
    }
)

test('Assignment 2, Test 2', async ({browser, page})=>
    {
        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await page.getByPlaceholder('you@email.com').fill('beginner@sample.com');
        await expect(page.locator('#email')).toHaveValue('beginner@sample.com');

        const context = await browser.newContext();
        const isopage = await context.newPage();

        await isopage.goto('https://eventhub.rahulshettyacademy.com/login');
        await expect(isopage.getByRole('heading', { name: 'Sign in to EventHub' })).toBeVisible();
        await expect(isopage.locator('#email')).toHaveValue('');
        await context.close();
    }
)

/*page fixture — like a tab that Playwright opens for you automatically when the test starts. Ready to use immediately.
browser context — like a separate incognito window. It has its own cookies, storage, and session. Completely isolated from other contexts.*/