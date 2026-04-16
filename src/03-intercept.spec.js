// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Network interception patterns using page.route().
 *
 * These tests launch a real browser page and demonstrate three core
 * interception strategies: fulfill, abort, and continue-with-modification.
 */
test.describe('Network Interception with page.route()', () => {
  test('route.fulfill() — return static JSON without hitting the server', async ({ page }) => {
    const mockTodos = [
      { id: 1, title: 'Write Playwright tests', completed: true },
      { id: 2, title: 'Ship to production', completed: false },
    ];

    // Intercept any request to /todos and return a canned response.
    await page.route('**/todos', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockTodos),
      });
    });

    // Navigate to a page that would fetch /todos.
    // We use a data URI so no real page load is needed — the route
    // intercepts the fetch regardless of origin.
    await page.goto('data:text/html,<script>fetch("https://jsonplaceholder.typicode.com/todos").then(r=>r.json()).then(d=>document.title=JSON.stringify(d))</script>');

    // Wait for the fetch to resolve and update the title.
    await page.waitForFunction(() => {
      try { return JSON.parse(document.title).length > 0; } catch { return false; }
    });

    const title = await page.title();
    const parsed = JSON.parse(title);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].title).toBe('Write Playwright tests');
  });

  test('route.abort() — simulate network failure', async ({ page }) => {
    // Abort all requests to the /posts endpoint.
    await page.route('**/posts', (route) => {
      route.abort('failed');
    });

    // Use a data URI page that attempts a fetch and catches the error.
    await page.goto('data:text/html,<script>fetch("https://jsonplaceholder.typicode.com/posts").then(()=>document.title="ok").catch(()=>document.title="network-error")</script>');

    await page.waitForFunction(() => document.title !== '');

    const title = await page.title();
    expect(title).toBe('network-error');
  });

  test('route.continue() — modify the response body on the fly', async ({ page }) => {
    // Intercept /users/1 and rewrite the response body.
    await page.route('**/users/1', async (route) => {
      // Let the real request go through, then modify the response.
      const response = await route.fetch();
      const originalBody = await response.json();

      const modifiedBody = {
        ...originalBody,
        name: 'Overridden Name',
        company: { ...originalBody.company, name: 'Playwright Corp' },
      };

      await route.fulfill({
        response,
        body: JSON.stringify(modifiedBody),
      });
    });

    // Navigate to a data URI that fetches /users/1.
    await page.goto('data:text/html,<script>fetch("https://jsonplaceholder.typicode.com/users/1").then(r=>r.json()).then(d=>document.title=JSON.stringify(d))</script>');

    await page.waitForFunction(() => {
      try { return JSON.parse(document.title).name !== undefined; } catch { return false; }
    });

    const title = await page.title();
    const user = JSON.parse(title);

    expect(user.name).toBe('Overridden Name');
    expect(user.company.name).toBe('Playwright Corp');
    // Original fields are still present.
    expect(user).toHaveProperty('id', 1);
    expect(user).toHaveProperty('email');
  });
});
