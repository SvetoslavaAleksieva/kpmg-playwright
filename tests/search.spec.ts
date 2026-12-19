import { test, expect, Page, Locator } from '@playwright/test';

// Demo citizen from .env (falls back to the app's seed user)
const userEmail = process.env.USER_EMAIL ?? 'john@example.com';
const userPassword = process.env.USER_PASSWORD ?? 'password123';

// ---------- Helpers ----------

// Table rows without the header row: only real request rows have a "View Details" button
function requestRows(page: Page): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: 'View Details' }) });
}

// The text of one cell of the first row, e.g. column 0 = Request ID, column 1 = Title
async function firstRowCell(page: Page, column: number): Promise<string> {
  const cell = requestRows(page).first().getByRole('cell').nth(column);
  await expect(cell).not.toBeEmpty();
  return (await cell.textContent()) ?? '';
}

async function loginAsCitizen(page: Page): Promise<void> {
  await test.step('log in as a citizen', async () => {
    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
    await page.getByLabel('Password').fill(userPassword);
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    // The app shows "Loading..." first, which can be slow when many tests run at once
    await expect(page).toHaveURL('/dashboard', { timeout: 15000 });
  });
}

// ---------- Tests ----------

test.describe('Search in My Requests', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsCitizen(page);

    await test.step('open My Requests', async () => {
      await page.getByRole('banner').getByRole('link', { name: 'My Requests' }).click();
      await expect(page.getByRole('heading', { name: 'My Requests', level: 1 })).toBeVisible();
      await expect(requestRows(page).first()).toBeVisible();
    });
  });

  test('searching by a title shows only that request', async ({ page }) => {
    // The search box above the table. (The table has its own "Search" box too,
    // but that one has the role "searchbox", not "textbox".)
    const searchBox = page.getByRole('textbox', { name: 'Search' });
    let title = '';

    await test.step('read the title of the first request', async () => {
      title = await firstRowCell(page, 1);
    });

    await test.step('search for the title', async () => {
      await searchBox.fill(title);

      // Our test titles have a unique number in them, so exactly one request is left
      await expect(requestRows(page)).toHaveCount(1);
      await expect(requestRows(page).getByRole('cell', { name: title, exact: true })).toBeVisible();
    });
  });

  test('searching by a request ID finds that request', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search' });
    let requestId = '';

    await test.step('read the ID of the first request', async () => {
      requestId = await firstRowCell(page, 0);
      expect(requestId).toMatch(/^[A-Z]+-\d{4}-\d+$/);
    });

    await test.step('search for the ID', async () => {
      await searchBox.fill(requestId);

      await expect(requestRows(page)).toHaveCount(1);
      await expect(requestRows(page).getByRole('cell', { name: requestId, exact: true })).toBeVisible();
    });
  });

  test('searching for text that does not exist shows no requests', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search' });

    await test.step('search for nonsense text', async () => {
      const nonsense = `no-such-request-${Date.now()}`;

      await searchBox.fill(nonsense);
    });

    await test.step('the table is empty', async () => {
      const emptyMessage = 'No data available';

      await expect(page.getByText(emptyMessage)).toBeVisible();
      await expect(requestRows(page)).toHaveCount(0);
    });
  });

  test('clearing the search shows all requests again', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search' });
    let rowsBefore = 0;

    await test.step('count the requests before searching', async () => {
      rowsBefore = await requestRows(page).count();
      expect(rowsBefore).toBeGreaterThan(1);
    });

    await test.step('search for nonsense text, the table is empty', async () => {
      const nonsense = `no-such-request-${Date.now()}`;

      await searchBox.fill(nonsense);
      await expect(requestRows(page)).toHaveCount(0);
    });

    await test.step('clear the search, the requests are back', async () => {
      // We empty the box ourselves. The "Clear Filters" button has a bug: its text is
      // "filters.clearFilters" (a missing translation), see README.
      await searchBox.clear();
      await expect(requestRows(page)).toHaveCount(rowsBefore);
    });
  });

});

test.describe('Search in Resolved Cases', () => {

  test.beforeEach(async ({ page }) => {
    await loginAsCitizen(page);

    await test.step('open Resolved Cases', async () => {
      await page.getByRole('banner').getByRole('link', { name: 'Resolved Cases' }).click();
      await expect(page.getByRole('heading', { name: /^Resolved Cases \(\d+\)$/, level: 1 })).toBeVisible();
      await expect(requestRows(page).first()).toBeVisible();
    });
  });

  test('searching by a request ID finds that case', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search resolved cases...' });
    let requestId = '';

    await test.step('read the ID of the first case', async () => {
      requestId = await firstRowCell(page, 0);
      expect(requestId).toMatch(/^[A-Z]+-\d{4}-\d+$/);
    });

    await test.step('search for the ID', async () => {
      await searchBox.fill(requestId);

      // The heading shows how many cases were found
      await expect(page.getByRole('heading', { name: 'Resolved Cases (1)', level: 1 })).toBeVisible();
      await expect(requestRows(page)).toHaveCount(1);
      await expect(requestRows(page).getByRole('cell', { name: requestId, exact: true })).toBeVisible();
    });
  });

  test('searching for text that does not exist shows no cases', async ({ page }) => {
    const searchBox = page.getByRole('textbox', { name: 'Search resolved cases...' });

    await test.step('search for nonsense text', async () => {
      const nonsense = `no-such-case-${Date.now()}`;

      await searchBox.fill(nonsense);
    });

    await test.step('the heading says 0 and the table is empty', async () => {
      const emptyMessage = 'No rows';

      await expect(page.getByRole('heading', { name: 'Resolved Cases (0)', level: 1 })).toBeVisible();
      await expect(page.getByText(emptyMessage, { exact: true })).toBeVisible();
      await expect(requestRows(page)).toHaveCount(0);
    });
  });

});
