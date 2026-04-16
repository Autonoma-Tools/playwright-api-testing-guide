// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

/**
 * Pattern 1: Token capture in beforeAll with Authorization header reuse.
 *
 * This pattern authenticates once, stores the token, and reuses it
 * across all tests in the describe block via a shared request context.
 */
test.describe('Pattern 1 — Bearer token reuse', () => {
  /** @type {import('@playwright/test').APIRequestContext} */
  let authedContext;

  test.beforeAll(async ({ playwright }) => {
    // Step 1: Authenticate and capture a token.
    // Using reqres.in which provides a real auth endpoint for testing.
    const loginContext = await playwright.request.newContext({
      baseURL: 'https://reqres.in',
    });

    const loginResponse = await loginContext.post('/api/login', {
      data: {
        email: 'eve.holt@reqres.in',
        password: 'cityslicka',
      },
    });

    expect(loginResponse.ok()).toBeTruthy();
    const { token } = await loginResponse.json();
    expect(token).toBeTruthy();

    await loginContext.dispose();

    // Step 2: Create a new context that injects the token on every request.
    authedContext = await playwright.request.newContext({
      baseURL: 'https://reqres.in',
      extraHTTPHeaders: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });
  });

  test.afterAll(async () => {
    await authedContext.dispose();
  });

  test('authenticated GET /api/users/2 returns user data', async () => {
    const response = await authedContext.get('/api/users/2');

    expect(response.ok()).toBeTruthy();

    const { data } = await response.json();
    expect(data).toHaveProperty('id', 2);
    expect(data).toHaveProperty('email');
    expect(data).toHaveProperty('first_name');
  });

  test('authenticated GET /api/users returns paginated list', async () => {
    const response = await authedContext.get('/api/users?page=1');

    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toHaveProperty('page', 1);
    expect(body.data.length).toBeGreaterThan(0);
  });
});

/**
 * Pattern 2: storageState serialization to a file.
 *
 * Useful when you want to authenticate once and share cookies/localStorage
 * across browser-based tests. Here we demonstrate the serialization mechanism.
 */
test.describe('Pattern 2 — storageState serialization', () => {
  const storagePath = path.join(__dirname, '..', '.auth', 'storage-state.json');

  test.beforeAll(async ({ playwright }) => {
    const dir = path.dirname(storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Authenticate and capture the storage state.
    const context = await playwright.request.newContext({
      baseURL: 'https://reqres.in',
    });

    const loginResponse = await context.post('/api/login', {
      data: {
        email: 'eve.holt@reqres.in',
        password: 'cityslicka',
      },
    });

    expect(loginResponse.ok()).toBeTruthy();

    // Save the storage state (cookies + origins) to a JSON file.
    await context.storageState({ path: storagePath });
    await context.dispose();
  });

  test('storageState file is created and valid JSON', async () => {
    expect(fs.existsSync(storagePath)).toBeTruthy();

    const raw = fs.readFileSync(storagePath, 'utf-8');
    const state = JSON.parse(raw);

    // storageState always contains these top-level keys.
    expect(state).toHaveProperty('cookies');
    expect(state).toHaveProperty('origins');
  });

  test('new context can load from saved storageState', async ({ playwright }) => {
    const restoredContext = await playwright.request.newContext({
      baseURL: 'https://reqres.in',
      storageState: storagePath,
    });

    // The restored context carries forward cookies from the auth session.
    const response = await restoredContext.get('/api/users/2');
    expect(response.ok()).toBeTruthy();

    await restoredContext.dispose();
  });

  test.afterAll(() => {
    // Clean up the auth file after tests.
    if (fs.existsSync(storagePath)) {
      fs.unlinkSync(storagePath);
      const dir = path.dirname(storagePath);
      if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
        fs.rmdirSync(dir);
      }
    }
  });
});

/**
 * Pattern 3: HTTP Basic authentication.
 *
 * Playwright's request context accepts httpCredentials directly,
 * which sets the Authorization: Basic header on every request.
 */
test.describe('Pattern 3 — HTTP Basic auth', () => {
  test('request with httpCredentials sends Basic header', async ({ playwright }) => {
    const context = await playwright.request.newContext({
      baseURL: 'https://httpbin.org',
      httpCredentials: {
        username: 'testuser',
        password: 'testpass',
      },
    });

    const response = await context.get('/basic-auth/testuser/testpass');

    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toHaveProperty('authenticated', true);
    expect(body).toHaveProperty('user', 'testuser');

    await context.dispose();
  });
});
