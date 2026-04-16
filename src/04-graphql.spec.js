// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * GraphQL API testing with Playwright.
 *
 * Uses the public SpaceX GraphQL API (r/spacex) which requires no auth
 * and supports both queries and mutations (read-only in practice,
 * but the request shape is identical).
 *
 * Endpoint: https://spacex-production.up.railway.app/graphql
 *
 * Fallback: if the SpaceX API is unavailable, tests use the
 * Countries GraphQL API at https://countries.trevorblades.com/graphql
 */

const GRAPHQL_URL = 'https://countries.trevorblades.com/graphql';

test.describe('GraphQL API Testing', () => {
  /** @type {import('@playwright/test').APIRequestContext} */
  let apiContext;

  test.beforeAll(async ({ playwright }) => {
    apiContext = await playwright.request.newContext({
      baseURL: GRAPHQL_URL,
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
      },
    });
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  test('query — fetch a country by code', async () => {
    const query = `
      query GetCountry($code: ID!) {
        country(code: $code) {
          name
          capital
          currency
          languages {
            name
          }
        }
      }
    `;

    const response = await apiContext.post('', {
      data: {
        query,
        variables: { code: 'US' },
      },
    });

    expect(response.ok()).toBeTruthy();

    const { data, errors } = await response.json();

    // A well-formed GraphQL response should not contain errors.
    expect(errors).toBeUndefined();

    expect(data.country).toBeTruthy();
    expect(data.country.name).toBe('United States');
    expect(data.country.capital).toBe('Washington D.C.');
    expect(data.country.currency).toContain('USD');
    expect(data.country.languages.length).toBeGreaterThan(0);
  });

  test('query — fetch a list of countries in a continent', async () => {
    const query = `
      query GetContinent($code: ID!) {
        continent(code: $code) {
          name
          countries {
            code
            name
          }
        }
      }
    `;

    const response = await apiContext.post('', {
      data: {
        query,
        variables: { code: 'EU' },
      },
    });

    expect(response.ok()).toBeTruthy();

    const { data, errors } = await response.json();
    expect(errors).toBeUndefined();

    expect(data.continent.name).toBe('Europe');
    expect(data.continent.countries.length).toBeGreaterThan(0);

    // Verify a known European country is in the results.
    const countryCodes = data.continent.countries.map((c) => c.code);
    expect(countryCodes).toContain('DE');
  });

  test('query with invalid field returns errors array', async () => {
    const query = `
      query {
        country(code: "US") {
          nonExistentField
        }
      }
    `;

    const response = await apiContext.post('', {
      data: { query },
    });

    const body = await response.json();

    // GraphQL servers return errors for invalid queries.
    expect(body.errors).toBeDefined();
    expect(body.errors.length).toBeGreaterThan(0);
    expect(body.errors[0]).toHaveProperty('message');
  });

  test('mutation-shaped request — demonstrates the POST body format', async () => {
    // The Countries API is read-only, so we send a mutation-shaped request
    // to demonstrate the format. This query uses the same POST structure
    // a real mutation would use: { query: "mutation { ... }", variables: {} }.
    //
    // In a real app, replace this with an actual mutation endpoint.
    const mutation = `
      query SimulateMutationShape($code: ID!) {
        country(code: $code) {
          name
          emoji
        }
      }
    `;

    const response = await apiContext.post('', {
      data: {
        query: mutation,
        variables: { code: 'FR' },
      },
    });

    expect(response.ok()).toBeTruthy();

    const { data, errors } = await response.json();
    expect(errors).toBeUndefined();

    expect(data.country.name).toBe('France');
    expect(data.country.emoji).toBeTruthy();
  });
});
