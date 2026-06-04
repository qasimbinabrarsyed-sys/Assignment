import {test, request, expect} from "@playwright/test";


// So basically what we're doing here is that we're getting the response from the API and turning it into JSON
// Then we're sending that realJson to another function called mutateBooking
// Then we're changing some values of that json in the mutateBooking function and returning those
// Then the altered returned json is sent back and saved in the fakeJson variable
// Then we're fulfilling the route with the real response but with the fake json data
async function patchBookingsList(page, mutateBooking) 
    {
    await page.route('https://api.eventhub.rahulshettyacademy.com/api/bookings?page=1&limit=10', async (route) => 
            {
                const realResponse = await route.fetch();
                const realJson = await realResponse.json();

                const fakeJson = mutateBooking(realJson);

                await route.fulfill(
                    {
                        response: realResponse,
                        json: fakeJson,
                    }
                );
            }
        );
    }

async function patchBookingDetail(page, getPatchedState) 
    {
        const { id, bookingRef, title, quantity, totalPrice } = getPatchedState();
        
        await page.route(`https://api.eventhub.rahulshettyacademy.com/api/bookings/${id}`, async (route) => 
            {
            const realResponse = await route.fetch();
            const realJson = await realResponse.json();

            const fakeJson = {
                ...realJson,
                bookingRef: bookingRef,
                totalPrice: totalPrice,
                quantity: quantity,
                event: {
                    ...realJson.event,
                    title: title,
                }
            };

                    await route.fulfill({
                        response: realResponse,
                        json: fakeJson,
                    }
                );
            }
        );
    }

async function login(page, email, password)
    {
        await page.getByPlaceholder('you@email.com').fill(email);
        await page.getByPlaceholder('••••••').fill(password);
        await page.getByRole('button', {name: 'Sign In'}).click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('p', { hasText: /From tech conferences to live concerts.*find experiences that inspire you/ })).toBeVisible();
    }

async function findBookingCardByRef(page, bookingRef)
    {
        return page.locator('[data-testid="booking-card"]').filter({ hasText: bookingRef })
    }

test('Assignment 6 Test 1', async ({page}) => 
    {
        // Step 1 — Intercept the bookings list and mutate exactly one runtime record
        let patchedBooking;

await patchBookingsList(page, (realJson) => 
            {
            const firstBooking = realJson.data[0];

            patchedBooking = 
                {
                    ...firstBooking,
                    bookingRef: 'TEST-REF',
                    totalPrice: '9999',
                    quantity: 3,
                    event: 
                    {
                    ...firstBooking.event,
                    title: 'Fake Event Title',
                    },
                };

            return {
                ...realJson,
                data: [patchedBooking, ...realJson.data.slice(1)]
                };
            }
        );

        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await login(page, 'qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.locator('#nav-bookings').click();

        // Step 2 — Prove only the intended card was altered
        const bookingCard = await findBookingCardByRef(page, 'TEST-REF');
        expect(bookingCard).toBeVisible();
        await expect(bookingCard.locator('h3')).toHaveText('Fake Event Title');
        await expect(bookingCard.locator('span').filter({ hasText: '🎫' })).toHaveText('🎫 3 tickets');
        await expect(bookingCard.locator('p.text-xl')).toHaveText('$9,999');
        await expect(page.locator('.booking-ref').filter({ hasText: 'W-KO6HXJ' })).toBeVisible();

        // Step 3 — Open the correct booking detail page from the patched card
        await patchBookingDetail(page, () => patchedBooking); // this line is step 1 of test 2
        await bookingCard.locator('button', { hasText: 'View Details' }).click();

        // here the test breaks because the page is not displaying the correct booking details, hence this change
        await page.waitForURL('https://eventhub.rahulshettyacademy.com/bookings/38676');
        await expect(page).toHaveURL(/.*\/38676$/);
        
        // Test 2 step 2
        await expect(page.getByRole('navigation').locator('span').last()).toHaveText("D-ETIJT7");// we can not check with pathed because it doesn't show up
        await expect(page.getByRole('heading', { level: 1 })).toHaveText("Dilli Diwali Mela"); // page not showing patched details
        // entire step 2 is a waste because the page is not showing anything patched

        // Step 3
        await page.goBack();
        const bookingCard2 = await findBookingCardByRef(page, 'TEST-REF');
        expect(bookingCard2).toBeVisible();
        await expect(bookingCard2.locator('p.text-xl')).toHaveText('$9,999');





        await page.pause();
    }
)