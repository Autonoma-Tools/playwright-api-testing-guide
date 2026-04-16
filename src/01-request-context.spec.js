// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('API Request Context', () => {
  /** @type {import('@playwright/test').APIRequestContext} */
  let apiContext;

  test.beforeAll(async ({ playwright }) => {
    apiContext = await playwright.request.newContext({
      baseURL: 'https://jsonplaceholder.typicode.com',
      extraHTTPHeaders: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  test('GET /posts/1 returns a valid post', async () => {
    const response = await apiContext.get('/posts/1');

    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toHaveProperty('id', 1);
    expect(body).toHaveProperty('userId');
    expect(body).toHaveProperty('title');
    expect(body).toHaveProperty('body');
  });

  test('GET /posts returns an array of posts', async () => {
    const response = await apiContext.get('/posts');

    expect(response.ok()).toBeTruthy();

    const posts = await response.json();
    expect(Array.isArray(posts)).toBeTruthy();
    expect(posts.length).toBeGreaterThan(0);
    expect(posts[0]).toHaveProperty('id');
  });

  test('POST /posts creates a new post', async () => {
    const newPost = {
      title: 'Playwright API Testing',
      body: 'Testing POST requests with Playwright.',
      userId: 1,
    };

    const response = await apiContext.post('/posts', { data: newPost });

    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(201);

    const created = await response.json();
    expect(created).toHaveProperty('id');
    expect(created.title).toBe(newPost.title);
    expect(created.body).toBe(newPost.body);
    expect(created.userId).toBe(newPost.userId);
  });

  test('PUT /posts/1 updates an existing post', async () => {
    const updatedPost = {
      id: 1,
      title: 'Updated Title',
      body: 'Updated body content.',
      userId: 1,
    };

    const response = await apiContext.put('/posts/1', { data: updatedPost });

    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body.title).toBe(updatedPost.title);
  });

  test('DELETE /posts/1 removes a post', async () => {
    const response = await apiContext.delete('/posts/1');

    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);
  });
});
