import {test, request, expect} from "@playwright/test";

async function createAuthorizedApiContext(email, password) {
    const apiContext = await request.newContext();

    const login = await apiContext.post("https://api.eventhub.rahulshettyacademy.com/api/auth/login", {
        data: {
            "email": email,
            "password": password
        }
    });

    expect(login).toBeTruthy();
    const loginResponse = await login.json();
    console.log(loginResponse);
    const token = loginResponse.token;

    const authorizedContext = await request.newContext({
        baseURL: 'https://api.eventhub.rahulshettyacademy.com/api',
        extraHTTPHeaders: {
            Authorization: `Bearer ${token}`
        }
    });

    return { authorizedContext, token };
}

async function selectBookableEvent(authorizedContext, minimumSeats) {
    const response = await authorizedContext.get("https://api.eventhub.rahulshettyacademy.com/api/events");
    const eventResponse = await response.json();

    const bookableEvents = eventResponse.data.filter(event => event.availableSeats >= minimumSeats && event.id !== 3);
    const selectedEvent = bookableEvents[0];

    return {
        id: selectedEvent.id,
        title: selectedEvent.title,
        category: selectedEvent.category,
        city: selectedEvent.city,
        price: selectedEvent.price
    };
}

async function createBooking(authorizedContext, payload) {
    const response = await authorizedContext.post("https://api.eventhub.rahulshettyacademy.com/api/bookings", {
        data: payload
    });
    const bookingResponse = await response.json();
    console.log(bookingResponse);
    if (!bookingResponse.success) {
        throw new Error(`Booking failed: ${bookingResponse.error}`);
    }
    return bookingResponse;
}

async function lookupBookingByRef(authorizedContext, bookingRef) {
    const response = await authorizedContext.get(`https://api.eventhub.rahulshettyacademy.com/api/bookings/ref/${bookingRef}`);
    const bookingLookupResponse = await response.json();
    console.log(bookingLookupResponse);
    return bookingLookupResponse;
}

async function injectTokenBeforeNavigation(page, token) {

    await page.goto('https://eventhub.rahulshettyacademy.com');
    await page.evaluate((t) => {
        localStorage.setItem('eventhub_token', t);
    }, token);
}

function findBookingCardByRef(page, bookingRef) {
    return page.locator('[data-testid="booking-card"]')
        .filter({ has: page.locator('.booking-ref', { hasText: bookingRef }) });
}

function parseCurrency(text) {
    return Number(text.replace(/[$,]/g, ''));
}

test("Test 1, Step 1", async ({page}) => 
    {
        // Step 1 — Select a live event and create a booking through the API
        const { authorizedContext, token } = await createAuthorizedApiContext('qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.goto('https://eventhub.rahulshettyacademy.com');
        await page.evaluate((t) => {
            localStorage.setItem('eventhub_token', t);
        }, token);

        await page.goto('https://eventhub.rahulshettyacademy.com/events');
        await page.waitForLoadState('networkidle');

        const selectedEvent = await selectBookableEvent(authorizedContext, 2);

        const bookingPayload = {
            eventId: selectedEvent.id,
            quantity: 2,
            customerName: "Qasim Syed",
            customerEmail: "qasimbinabrarsyed@gmail.com",
            customerPhone: "03001234567"
        };

        const bookingResponse = await createBooking(authorizedContext, bookingPayload);
        const booking = bookingResponse.data;
        const bookingId = booking.id;
        const bookingRef = booking.bookingRef;
        const totalPrice = booking.totalPrice;

        // Step 2 — Verify the same booking can be found by reference through the API
        const lookupResponse = await lookupBookingByRef(authorizedContext, bookingRef);

        expect(lookupResponse.success).toBeTruthy();
        expect(lookupResponse.data.id).toBe(bookingId);
        expect(lookupResponse.data.bookingRef).toBe(bookingRef);
        expect(lookupResponse.data.quantity).toBe(2);
        expect(lookupResponse.data.totalPrice).toBe(totalPrice);

        // Step 3 — Open My Bookings and locate the same record in the UI
        await injectTokenBeforeNavigation(page, token);
        await page.goto('https://eventhub.rahulshettyacademy.com/bookings');
        await page.waitForLoadState('networkidle');

        await expect(page.getByRole('heading', { name: 'My Bookings' })).toBeVisible();

        const bookingCard = findBookingCardByRef(page, bookingRef);

        await expect(bookingCard.locator('h3')).toHaveText(selectedEvent.title);
        await expect(bookingCard).toContainText('2 tickets');
        const cardTotal = await bookingCard.locator('.text-indigo-700').textContent();
        expect(parseCurrency(cardTotal)).toBe(Number(totalPrice));

        // Test 2 Step 1 — Open the booking detail page from the matched card
        await bookingCard.getByRole('button', { name: 'View Details' }).click();
        await page.waitForLoadState('networkidle');
        await expect(page).toHaveURL(`https://eventhub.rahulshettyacademy.com/bookings/${bookingId}`);
        await expect(page.locator('nav span.font-mono')).toHaveText(bookingRef);
        await expect(page.getByRole('heading', { name: 'Event Details' })).toBeVisible();
        await expect(page.locator('h1')).toHaveText(selectedEvent.title);
        await expect(page.getByText(selectedEvent.category)).toBeVisible();
        await expect(page.getByText(selectedEvent.city, { exact: true })).toBeVisible();

        await expect(page.getByText('2', { exact: true })).toBeVisible();
        const detailTotal = await page.locator('.text-indigo-700').textContent();
        expect(parseCurrency(detailTotal)).toBe(Number(totalPrice));
        await expect(page.getByRole('main').getByText('qasimbinabrarsyed@gmail.com')).toBeVisible();

        // Step 2 — Cancel the booking through the API and verify the UI is updated
        const deleteResponse = await authorizedContext.delete(`https://api.eventhub.rahulshettyacademy.com/api/bookings/${bookingId}`);
        const deleteJson = await deleteResponse.json();
        console.log(deleteJson);
        expect(deleteJson.success).toBeTruthy();

        const deletedLookup = await lookupBookingByRef(authorizedContext, bookingRef);
        expect(deletedLookup.success).toBeFalsy();

        await page.goto('https://eventhub.rahulshettyacademy.com/bookings');
        await page.waitForLoadState('networkidle');

        await expect(findBookingCardByRef(page, bookingRef)).not.toBeVisible();

        await authorizedContext.dispose();
       
    }
);