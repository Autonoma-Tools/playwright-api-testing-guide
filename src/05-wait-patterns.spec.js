// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * Advanced wait patterns for network requests in Playwright.
 *
 * Demonstrates waitForResponse, waitForRequest, and the
 * Promise-race pattern for capturing responses that fire
 * as a result of user actions.
 */
test.describe('Wait Patterns for Network Requests', () => {
  test('Promise-race pattern — start waiting before triggering the action', async ({ page }) => {
    // Navigate to a page that will make a fetch on button click.
    await page.goto('data:text/html,' + encodeURIComponent(`
      <button id="load">Load Post</button>
      <pre id="result"></pre>
      <script>
        document.getElementById('load').addEventListener('click', async () => {
          const res = await fetch('https://jsonplaceholder.typicode.com/posts/1');
          const data = await res.json();
          document.getElementById('result').textContent = JSON.stringify(data);
        });
      </script>
    `));

    // Start waiting BEFORE clicking — this is the Promise-race pattern.
    // If you click first and then wait, you might miss the response.
    const [response] = await Promise.all([
      page.waitForResponse('**/posts/1'),
      page.click('#load'),
    ]);

    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('id', 1);
    expect(body).toHaveProperty('title');
  });

  test('predicate-form waitForResponse — match on URL and status', async ({ page }) => {
    await page.goto('data:text/html,' + encodeURIComponent(`
      <button id="fetch-users">Fetch Users</button>
      <script>
        document.getElementById('fetch-users').addEventListener('click', async () => {
          await fetch('https://jsonplaceholder.typicode.com/users');
        });
      </script>
    `));

    const [response] = await Promise.all([
      page.waitForResponse(
        (resp) => resp.url().includes('/users') && resp.status() === 200
      ),
      page.click('#fetch-users'),
    ]);

    const users = await response.json();
    expect(Array.isArray(users)).toBeTruthy();
    expect(users.length).toBeGreaterThan(0);
    expect(users[0]).toHaveProperty('email');
  });

  test('waitForRequest with postDataJSON() inspection', async ({ page }) => {
    await page.goto('data:text/html,' + encodeURIComponent(`
      <button id="create-post">Create Post</button>
      <script>
        document.getElementById('create-post').addEventListener('click', async () => {
          await fetch('https://jsonplaceholder.typicode.com/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: 'Wait Pattern Demo',
              body: 'Inspecting request payloads with Playwright.',
              userId: 42,
            }),
          });
        });
      </script>
    `));

    // Wait for the outgoing request and inspect its payload.
    const [request] = await Promise.all([
      page.waitForRequest((req) => {
        if (!req.url().includes('/posts') || req.method() !== 'POST') {
          return false;
        }
        const postData = req.postDataJSON();
        return postData && postData.userId === 42;
      }),
      page.click('#create-post'),
    ]);

    // Verify the captured request.
    expect(request.method()).toBe('POST');

    const payload = request.postDataJSON();
    expect(payload.title).toBe('Wait Pattern Demo');
    expect(payload.userId).toBe(42);
  });

  test('wait for multiple sequential responses', async ({ page }) => {
    await page.goto('data:text/html,' + encodeURIComponent(`
      <button id="load-all">Load All</button>
      <script>
        document.getElementById('load-all').addEventListener('click', async () => {
          await fetch('https://jsonplaceholder.typicode.com/posts/1');
          await fetch('https://jsonplaceholder.typicode.com/posts/2');
        });
      </script>
    `));

    // Capture both responses in order.
    const [firstResponse, secondResponse] = await Promise.all([
      page.waitForResponse('**/posts/1'),
      page.waitForResponse('**/posts/2'),
      page.click('#load-all'),
    ]);

    const first = await firstResponse.json();
    const second = await secondResponse.json();

    expect(first.id).toBe(1);
    expect(second.id).toBe(2);
  });
});
