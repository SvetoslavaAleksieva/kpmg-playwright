import { test, expect } from '@playwright/test';

// Demo citizen from .env (falls back to the app's seed user)
const userEmail = process.env.USER_EMAIL ?? 'john@example.com';
const userPassword = process.env.USER_PASSWORD ?? 'password123';

// Statuses that John (the demo citizen) has requests in
const statuses = ['Submitted', 'Resolved', 'Closed'];

test.describe('My Requests', () => {

  // Log in as a citizen and open My Requests
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
    await page.getByLabel('Password').fill(userPassword);
    await page.getByRole('button', { name: 'Login', exact: true }).click();

    await page.getByRole('banner').getByRole('link', { name: 'My Requests' }).click();
    await expect(page.getByRole('heading', { name: 'My Requests' })).toBeVisible();
  });

  // One test per status (data-driven)
  for (const status of statuses) {
    test(`filtering by "${status}" shows only ${status} requests`, async ({ page }) => {
      // Arrange
      // Table rows have a "View Details" button, the header row does not
      const rows = page.getByRole('row').filter({ has: page.getByRole('button', { name: 'View Details' }) });
      // Find which column is "Status" (0 = first column)
      const headers = await page.getByRole('columnheader').allInnerTexts();
      const statusColumn = headers.indexOf('Status');

      // Act: choose the status in the filter
      // The filter dropdowns have no accessible name, so we use the test id
      await page.getByTestId('cs-requests-status-filter').click();
      await page.getByRole('option', { name: status, exact: true }).click();

      // Assert
      // Wait until the filter is applied: no row without that status is left
      const otherRows = rows.filter({ hasNot: page.getByRole('cell', { name: status, exact: true }) });
      await expect(otherRows).toHaveCount(0);
      await expect(rows.first()).toBeVisible(); // the list is not empty

      // Check the Status cell of every visible row
      const rowCount = await rows.count();
      for (let i = 0; i < rowCount; i++) {
        const statusCell = rows.nth(i).getByRole('cell').nth(statusColumn);
        await expect(statusCell).toHaveText(status);
      }
    });
  }

});
