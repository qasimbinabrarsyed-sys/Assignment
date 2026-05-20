import {test, expect} from '@playwright/test';

async function login(page, email, password)
    {
        await page.getByPlaceholder('you@email.com').fill(email);
        await page.getByPlaceholder('••••••').fill(password);
        await page.getByRole('button', {name: 'Sign In'}).click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('p', { hasText: /From tech conferences to live concerts.*find experiences that inspire you/ })).toBeVisible();
    }

async function createBookingFromFilters(page, eventName, eventType, eventLocation, quantity, customerName, customerEmail, phone)
    {   
        await page.locator("input[placeholder='Search events, venues…']").fill(eventName);
        await page.getByRole('combobox').nth(0).selectOption(eventType);
        await page.getByRole('combobox').nth(1).selectOption(eventLocation);
        const exactEventTitle = await page.getByRole('article').filter({ hasText: eventName }).getByRole('heading').textContent();
        await page.getByRole('article').filter({ hasText: eventName }).getByRole('link', { name: 'Book Now' }).click();
        await expect(page.locator("h2[class='text-lg font-bold text-gray-900']")).toBeVisible();
        await page.locator("#customerName").fill(customerName);
        await page.locator("#customer-email").fill(customerEmail);
        await page.locator("#phone").fill(phone);
        let totalAmount = parseInt((await page.locator('div:has-text("Total") > div').last().textContent() || '').replace(/\D/g, ''), 10);
        const currentCountText = await page.locator('#ticket-count').textContent();
        const currentCount = parseInt(currentCountText || '1', 10);
        if (quantity > currentCount) {
            const plusButton = page.locator('div.flex.items-center.gap-3 button').filter({ hasText: '+' });
            const clicksNeeded = quantity - currentCount;
            for (let i = 0; i < clicksNeeded; i++) {
                await plusButton.click();
            }
        }
        const ticketCount = parseInt(await page.locator('#ticket-count').textContent() || '0', 10);
        await page.locator('#confirm-booking').click();
        await page.waitForLoadState('networkidle');
        const bookingRef = await page.locator('.booking-ref.font-mono.font-bold.text-indigo-600').textContent();
        totalAmount = totalAmount * ticketCount;
        return [bookingRef, exactEventTitle, ticketCount, totalAmount, customerEmail];
    }

async function findBookingCardByRef(page, bookingRef)
    {
        const targetBookingCard = page.getByTestId('booking-card').filter({ has: page.locator('.booking-ref', { hasText: bookingRef }) });
        return targetBookingCard;
    }

async function openBookingDetailFromCard(card)
    {
        await card.getByRole('button', { name: 'View Details' }).click();
    }

test('Assignment 4, Test 1', async ({page}) => 
    {
        // Test 1 - Step 1: Login and book the first event
        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await login(page, 'qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.locator('#nav-events').click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.text-3xl.font-bold.text-gray-900')).toBeVisible();
        let values = [];
        values = await createBookingFromFilters(page, 'World', 'Conference', 'Hyderabad', 1, 'Qasim Bin Abrar Syed', 'qasimbinabarsyed@gmail.com', '+919876543210');
        await expect(values[1]).toBe('World Tech Summit');
        await expect(values[2]).toBe(1);
        await expect(values[0]).not.toBeNull();

        // Test 1 - Step 2: Return to event catalog and book a second event
        await page.locator('#nav-events').click();
        let values2 = [];
        values2 = await createBookingFromFilters(page, 'Dilli', 'Festival', 'Delhi', 2, 'Qasim Bin Abrar Syed', 'qasimbinabarsyed@gmail.com', '+919876543210');
        await expect(values[0]).not.toBe(values2[0]);
        await expect(values2[1]).not.toBe(values[1]);
        await expect(values2[2]).toBe(2);

        // Test 2 - Step 1: Open My Bookings and find both cards dynamically
        await page.locator('#nav-bookings').click();
        const heading = page.locator('.text-3xl.font-bold.text-gray-900');
        await expect(heading).toBeVisible();
        await expect(heading).toHaveText('My Bookings');
        const firstBookingCard = await findBookingCardByRef(page, values[0]);
        const secondBookingCard = await findBookingCardByRef(page, values2[0]);
        await expect(firstBookingCard).toBeVisible();
        await expect(secondBookingCard).toBeVisible();
        await expect(firstBookingCard).toContainText('confirmed');
        await expect(secondBookingCard).toContainText('confirmed');

        // Test 2 - Step 2: Validate list-level summaries for both bookings
        let fvalues = [];
        let svalues = [];
        const rawPriceText = await firstBookingCard.locator('p', { hasText: '$' }).textContent() || '';
        fvalues[0] = parseInt(rawPriceText.replace(/\D/g, ''), 10);
        fvalues[1] = await firstBookingCard.getByRole('heading', { level: 3 }).textContent();
        const rawTicketText = await firstBookingCard.locator('span', { hasText: /ticket/ }).textContent() || '';
        fvalues[2] = parseInt(rawTicketText.replace(/\D/g, ''), 10);
        fvalues[3] = await firstBookingCard.locator('span', { hasText: '-' }).textContent() || '';
        fvalues[4] = (await firstBookingCard.getByTestId('booking-id').textContent() || '').replace('#', '').trim();
        await expect(fvalues[0]).toBe(values[3]);
        await expect(fvalues[1]).toBe(values[1]);
        await expect(fvalues[2]).toBe(values[2]);

        const rawPriceText2 = await secondBookingCard.locator('p', { hasText: '$' }).textContent() || '';
        svalues[0] = parseInt(rawPriceText2.replace(/\D/g, ''), 10);
        svalues[1] = await secondBookingCard.getByRole('heading', { level: 3 }).textContent();
        const rawTicketText2 = await secondBookingCard.locator('span', { hasText: /ticket/ }).textContent() || '';
        svalues[2] = parseInt(rawTicketText2.replace(/\D/g, ''), 10);
        svalues[3] = await secondBookingCard.locator('span', { hasText: '-' }).textContent() || '';
        await expect(svalues[0]).toBe(values2[3]);
        await expect(svalues[1]).toBe(values2[1]);
        await expect(svalues[2]).toBe(values2[2]);
        await expect(svalues[3]).not.toBe(fvalues[3]);

        // Test 2 - Step 3: Open first booking detail page and cross-check all sections
        await openBookingDetailFromCard(firstBookingCard);
        await expect(page).toHaveURL(new RegExp('.*' + fvalues[4] + '$'));
        await expect(page.getByRole('heading', { name: fvalues[1], exact: true })).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Customer Details' }).locator('..').getByText('qasimbinabarsyed@gmail.com', { exact: true })).toBeVisible();
        const ticketsText = await page.locator('div:has-text("Tickets") > span.text-gray-900').textContent() || '';
        const totalPaidText = await page.locator('span.text-indigo-700').textContent() || '';
        const ticketsCount = parseInt(ticketsText, 10);
        const totalPaidAmount = parseInt(totalPaidText.replace(/[$,]/g, ''), 10);
        await expect(ticketsCount).toBe(fvalues[2]);
        await expect(totalPaidAmount).toBe(fvalues[0]);
        await expect(fvalues[4]).toMatch(/^\d+$/);

        // Test 2 - Step 4: Return and validate the second booking detail page
        await page.locator('#nav-bookings').click();
        await page.waitForLoadState('networkidle');
        const secondBookingCardAgain = await findBookingCardByRef(page, values2[0]);
        await openBookingDetailFromCard(secondBookingCardAgain);
        await expect(page.getByRole('heading', { name: svalues[1], exact: true })).toBeVisible();
        const ticketsText2 = await page.locator('div:has-text("Tickets") > span.text-gray-900').textContent() || '';
        const totalPaidText2 = await page.locator('span.text-indigo-700').textContent() || '';
        const ticketsCount2 = parseInt(ticketsText2, 10);
        const totalPaidAmount2 = parseInt(totalPaidText2.replace(/[$,]/g, ''), 10);
        await expect(ticketsCount2).toBe(2);
        await expect(totalPaidAmount2).toBe(svalues[0]);
        await expect(page).not.toHaveURL(new RegExp('.*' + fvalues[4] + '$'));

        await page.pause();
    }
)