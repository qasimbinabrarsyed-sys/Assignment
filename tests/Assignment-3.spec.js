import {test, expect} from '@playwright/test';

async function login(page, email, password)
    {
        await page.getByPlaceholder('you@email.com').fill(email);
        await page.getByPlaceholder('••••••').fill(password);
        await page.getByRole('button', {name: 'Sign In'}).click();
    }

async function getEventCards(page) 
    {
        return page.locator('[data-testid="event-card"]');
    }

async function parseSeatsCount(eventSeatsText)
    {
      return parseInt(eventSeatsText);
    
    }
test('Assignment 3, Test 1', async ({page}) => 
    {
        // Login
        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await login(page, 'qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.getByRole('link', { name: 'Browse Events →' }).click();
        // Verify Filter
        await expect(page.getByRole('heading', { name: 'Upcoming Events' })).toBeVisible();
        await page.getByPlaceholder('Search events, venues…').fill('testing');
        await page.getByRole('combobox').nth(0).selectOption('Conference');
        await page.getByRole('combobox').nth(1).selectOption('Hyderabad');
        await expect(page.locator('div.bg-amber-50 span')).toContainText('9 bookings');
        await expect(page.locator('div.bg-amber-50 span')).toContainText('6 custom events');
        // Search for a specific event
        await page.getByPlaceholder('Search events, venues…').fill('World Tech Summit');
        await page.waitForLoadState('networkidle');
        const cards = await getEventCards(page);
        await expect(cards.first()).toBeVisible();
        const count = await cards.count();
        expect(count).toBeGreaterThan(0);
        const worldTechCard = cards.filter({ hasText: 'World Tech Summit' });
        await expect(worldTechCard).toHaveCount(1);
        await expect(worldTechCard).toBeVisible();
        // Getting the values of the event
        const eventTitle = await page.locator('div.p-4.flex.flex-col.flex-1 h3').textContent();
        const eventPriceText = await page.locator('.text-lg.font-bold.text-indigo-700').textContent();
        const eventSeatsText = await page.locator('.text-xs.font-semibold.text-emerald-600').textContent();
        // Asserting Event Values
        await expect(eventTitle).toBe('World Tech Summit');
        await expect(eventPriceText).toContain('$');
        const eventseats = await parseSeatsCount(eventSeatsText);
        await expect(eventseats).toBeGreaterThan(0);
        // Asserting Event Details Page
        await page.locator("div.flex.items-center.justify-between.pt-3.border-t.border-gray-100 > a#book-now-btn").click();
        await expect(page).toHaveURL(/.*events*/);
        await expect(page.locator('h1.text-2xl.sm\\:text-3xl.font-bold.text-gray-900.mb-4')).toHaveText(eventTitle);
        await expect(page.locator('.text-2xl.font-bold.text-indigo-700')).toHaveText(eventPriceText);
        //Test 2
        await page.goBack();
        await page.getByRole('button', { name: 'Clear filters' }).click();
        const cardCount = await page.getByTestId('event-card').count();
        expect(cardCount).toBeGreaterThanOrEqual(3);
        //  Event Cards Assertions
        const firstCardHeading = await page.getByTestId('event-card').first().locator('h3').innerText();
        const lastCardHeading = await page.getByTestId('event-card').last().locator('h3').innerText();
        const secondCardHeading = await page.getByTestId('event-card').nth(1).locator('h3').innerText();
        const titles = await page.getByTestId('event-card').locator('h3').allInnerTexts();
        expect(titles.every(title => title.trim() !== '')).toBe(true);
        await expect(firstCardHeading).not.toBe(lastCardHeading);
    }
)