import {test, expect, request} from '@playwright/test';

function buildMockEvents() {
  return [
    {
      id: 101,
      title: "Tech Conference Hyderabad 2026",
      description: "A premier technology conference in Hyderabad.",
      category: "Conference",
      venue: "Hyderabad Convention Center",
      city: "Hyderabad",
      eventDate: "2026-07-10T09:00:00.000Z",
      price: 1500,
      availableSeats: 200,
      totalSeats: 200,
      imageUrl: "https://example.com/conference.jpg"
    },
    {
      id: 102,
      title: "Delhi Music Festival 2026",
      description: "A grand music festival in the heart of Delhi.",
      category: "Festival",
      venue: "Delhi Grounds",
      city: "Delhi",
      eventDate: "2026-08-05T18:00:00.000Z",
      price: 800,
      availableSeats: 500,
      totalSeats: 500,
      imageUrl: "https://example.com/festival.jpg"
    },
    {
      id: 103,
      title: "Mumbai Night Concert 2026",
      description: "A spectacular night concert in Mumbai.",
      category: "Concert",
      venue: "Mumbai Arena",
      city: "Mumbai",
      eventDate: "2026-09-20T19:00:00.000Z",
      price: 2000,
      availableSeats: 300,
      totalSeats: 300,
      imageUrl: "https://example.com/concert.jpg"
    },
    {
      id: 104,
      title: "Bangalore Dev Workshop 2026",
      description: "A hands-on development workshop for engineers.",
      category: "Workshop",
      venue: "Bangalore Tech Park",
      city: "Bangalore",
      eventDate: "2026-10-15T10:00:00.000Z",
      price: 500,
      availableSeats: 50,
      totalSeats: 50,
      imageUrl: "https://example.com/workshop.jpg"
    }
  ];
}

async function installMockEventRoutes(page, mockEvents) {

  // Intercept the list call
  await page.route("https://api.eventhub.rahulshettyacademy.com/api/events?page=1&limit=12", route => {
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: mockEvents,
        pagination: {
          total: mockEvents.length,
          page: 1,
          limit: 12,
          totalPages: 1
        }
      })
    });
  });


  // Intercept the detail call
  await page.route("https://api.eventhub.rahulshettyacademy.com/api/events/*", route => {
    const url = route.request().url();
    const id = parseInt(url.split('/').pop());
    const event = mockEvents.find(e => e.id === id);
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: event
      })
    });
  });

}

async function login(page, email, password)
    {
        await page.getByPlaceholder('you@email.com').fill(email);
        await page.getByPlaceholder('••••••').fill(password);
        await page.getByRole('button', {name: 'Sign In'}).click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('p', { hasText: /From tech conferences to live concerts.*find experiences that inspire you/ })).toBeVisible();
    }

function findEventCardByTitle(page, title) 
    {
        return page.locator('article#event-card').filter({ hasText: title });
    }

test('Assignment 5, Test 1', async ({page}) =>
    {
      // Step 1 — Create deterministic event data and register routes before navigation
        const mockEvents = buildMockEvents();
        const installMockEvents = await installMockEventRoutes(page, mockEvents);

        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await login(page, 'qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.locator('#nav-events').click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.text-3xl.font-bold.text-gray-900')).toBeVisible();
        await page.locator('#nav-events').click();
        await expect(page.getByRole('heading', { name: 'Upcoming Events' })).toBeVisible();


        // Step 2 — Assert the page renders only mocked cards
        await expect(page.locator('#event-card')).toHaveCount(4);
        await expect(page.locator('article#event-card h3').nth(0)).toHaveText('Tech Conference Hyderabad 2026');
        await expect(page.locator('article#event-card h3').nth(1)).toHaveText('Delhi Music Festival 2026');
        await expect(page.locator('article#event-card h3').nth(2)).toHaveText('Mumbai Night Concert 2026');
        await expect(page.locator('article#event-card h3').nth(3)).toHaveText('Bangalore Dev Workshop 2026');
        await expect(page.locator('article#event-card h3', { hasText: 'World Tech Summit' })).toHaveCount(0);
        await expect(page.locator('article#event-card p').nth(0)).toHaveText('$1,500');
        await expect(page.locator('article#event-card p').nth(1)).toHaveText('$800');
        await expect(page.locator('article#event-card p').nth(2)).toHaveText('$2,000');
        await expect(page.locator('article#event-card p').nth(3)).toHaveText('$500');
        await expect(page.locator('article#event-card a:has(h3)').nth(0)).toHaveAttribute('href', '/events/101');
        await expect(page.locator('article#event-card a[data-testid="book-now-btn"]').nth(0)).toHaveAttribute('href', '/events/101');
        await expect(page.locator('article#event-card a:has(h3)').nth(1)).toHaveAttribute('href', '/events/102');
        await expect(page.locator('article#event-card a[data-testid="book-now-btn"]').nth(1)).toHaveAttribute('href', '/events/102');
        await expect(page.locator('article#event-card a:has(h3)').nth(2)).toHaveAttribute('href', '/events/103');
        await expect(page.locator('article#event-card a[data-testid="book-now-btn"]').nth(2)).toHaveAttribute('href', '/events/103');
        await expect(page.locator('article#event-card a:has(h3)').nth(3)).toHaveAttribute('href', '/events/104');
        await expect(page.locator('article#event-card a[data-testid="book-now-btn"]').nth(3)).toHaveAttribute('href', '/events/104');
        // await page.pause();


        // bug unless i create a real event here the routed event wont show when the search is commenced, 
        // this is because the search is being done on the client side and the mocked data is not being used for the search, 
        // so i need to create a real event that matches the search criteria in order for the search to work, this is a bug in the application 
        // and needs to be fixed by using the mocked data for the search as well
        // Step 3 — Use live filters against the mocked dataset
        await page.getByPlaceholder('Search events, venues…').fill('Tech Conference Hyderabad 2026');
        await page.getByRole('combobox').nth(0).selectOption('Conference');
        await page.getByRole('combobox').nth(1).selectOption('Hyderabad');
        
        await expect(page.locator('#event-card')).toHaveCount(1);
        const filteredCard = page.locator('article[data-testid="event-card"]');
        const price = await filteredCard.locator('p.text-lg.font-bold.text-indigo-700').textContent();
        const seats = await filteredCard.locator('span.text-xs.font-semibold.text-emerald-600').textContent();
        await expect(page.locator('article#event-card p').nth(0)).toHaveText(price);
        await expect(page.locator('article#event-card span.text-xs.font-semibold.text-emerald-600').nth(0)).toHaveText(seats);
    }
)

test('Assignment 5, Test 2', async ({page}) =>
  {
    // Step 1 — Open the selected card and resolve the detail response dynamically
        const mockEvents = buildMockEvents();
        const installMockEvents = await installMockEventRoutes(page, mockEvents);

        await page.goto('https://eventhub.rahulshettyacademy.com/login');
        await login(page, 'qasimbinabrarsyed@gmail.com', 'Code!2345');
        await page.locator('#nav-events').click();
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.text-3xl.font-bold.text-gray-900')).toBeVisible();
        await page.locator('#nav-events').click();
        await expect(page.getByRole('heading', { name: 'Upcoming Events' })).toBeVisible();

        const title = await page.locator('article#event-card h3').nth(0).textContent();
        const price = await page.locator('article#event-card p').nth(0).textContent();
        const venue = await page.locator('article#event-card').nth(0).locator('span.line-clamp-1').nth(1).textContent();
        const seats = await page.locator('article#event-card span.text-xs.font-semibold.text-emerald-600').nth(0).textContent();
        const mockedId = "101";

        await page.locator('article#event-card').nth(0).locator('#book-now-btn').click();
        await page.waitForURL('**/events/' + mockedId);

        await expect(page.url()).toContain('/events/' + mockedId);
        await expect(page.getByRole('heading', { name: 'Tech Conference Hyderabad 2026' })).toHaveText(title);
        await expect(page.getByRole('paragraph').filter({ hasText: '$1,500' })).toHaveText(price);
        const grabbedVenue = await page.locator('p').filter({ hasText: 'Hyderabad Convention Center' }).textContent();
        const grabbedCity = await page.getByText('Hyderabad', { exact: true }).textContent();
        const grabbedConcat = grabbedVenue + ", " + grabbedCity;
        await expect(grabbedConcat).toBe(venue);

        // Step 2 — Validate booking math against mocked pricing
        let ticketCountInput = await page.locator('span#ticket-count').textContent()
        await expect(ticketCountInput).toBe('1');
        let grabbedTotal = await page.locator('p.text-sm.text-gray-800').filter({ hasText: '$1,500' }).textContent();
        await expect(grabbedTotal).toBe(price);
        await page.getByRole('button', { name: '+' }).click();
        ticketCountInput = await page.locator('span#ticket-count').textContent();
        await expect(ticketCountInput).toBe('2');
        const grabbedTotal2 = await page.locator('span.text-indigo-700').filter({ hasText: '$3,000' }).textContent();
        // await expect(grabbedTotal2).toBe(price * 2);
        let priceInt = parseInt(price.replace(/[$,]/g, ''));
        priceInt = priceInt * 2;
        priceInt = '$' + priceInt.toLocaleString();
        await expect(grabbedTotal2).toBe(priceInt);
  }
)