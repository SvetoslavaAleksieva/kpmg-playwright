import { test, expect, Page, Locator } from '@playwright/test';

// Demo clerk from .env (falls back to the app's seed clerk)
const clerkEmail = process.env.CLERK_EMAIL ?? 'mary.clerk@city.gov';
const clerkPassword = process.env.CLERK_PASSWORD ?? 'password123';

// ---------- Helpers ----------

// Every request in the inbox list is a button inside the list.
// The list itself has no accessible name, so we use its test id.
function inboxItems(page: Page): Locator {
  return page.getByTestId('cs-inbox-request-list').getByRole('button');
}

// Choose a status in the Status filter.
// The Status dropdown has no accessible name (its label is not linked to it), so we use its test id.
// In Firefox the click on the option is sometimes lost while the menu is opening,
// so toPass() repeats this block until the dropdown really shows the chosen status.
async function chooseStatus(page: Page, status: string): Promise<void> {
  // The test id is on the outer box (it also holds the "Status" label), the value is in the combobox inside it
  const statusFilter = page.getByTestId('cs-inbox-status-filter').getByRole('combobox');
  const option = page.getByRole('option', { name: status, exact: true });

  await expect(async () => {
    if (await option.isHidden()) {
      await statusFilter.click();
    }
    await option.click({ timeout: 2000 });
    await expect(statusFilter).toHaveText(status, { timeout: 1000 });
  }).toPass({ timeout: 15000 });
}

// ---------- Tests ----------

test.describe('Clerk Inbox', () => {

  // Every test logs in by itself, so it can run alone and in any order
  test.beforeEach(async ({ page }) => {
    await test.step('log in as a clerk', async () => {
      await page.goto('/login');
      await page.getByRole('textbox', { name: 'Email' }).fill(clerkEmail);
      await page.getByLabel('Password').fill(clerkPassword);
      await page.getByRole('button', { name: 'Login', exact: true }).click();

      // A clerk goes straight to the inbox after login
      await expect(page).toHaveURL('/clerk/inbox', { timeout: 15000 });
      await expect(page.getByRole('heading', { name: 'Inbox', level: 1 })).toBeVisible();
    });
  });

  test('the inbox lists service requests', async ({ page }) => {
    await test.step('the list shows requests and a counter', async () => {
      const counter = page.getByText(/^\d+ of \d+$/);

      await expect(page.getByRole('heading', { name: 'Service Requests' })).toBeVisible();
      await expect(counter).toBeVisible();
      await expect(inboxItems(page).first()).toBeVisible();
    });

    await test.step('every request shows its ID, priority and status', async () => {
      const firstItem = inboxItems(page).first();
      const requestId = /^[A-Z]+-\d{4}-\d+/;
      const priority = /URGENT|HIGH|MEDIUM|LOW/;
      const status = /SUBMITTED|TRIAGED|IN PROGRESS|WAITING ON CITIZEN|RESOLVED|CLOSED|REJECTED/;

      await expect(firstItem).toHaveText(requestId);
      await expect(firstItem).toContainText(priority);
      await expect(firstItem).toContainText(status);
    });
  });

  // Data-driven: the same test for a few statuses that the seed data has
  const statuses = [
    { option: 'Submitted', chip: 'SUBMITTED' },
    { option: 'Triaged', chip: 'TRIAGED' },
    { option: 'Resolved', chip: 'RESOLVED' },
    { option: 'Closed', chip: 'CLOSED' },
  ];

  for (const status of statuses) {
    test(`filtering by "${status.option}" shows only ${status.option} requests`, async ({ page }) => {
      await test.step(`choose "${status.option}" in the Status filter`, async () => {
        await chooseStatus(page, status.option);
      });

      await test.step(`every request in the list is ${status.chip}`, async () => {
        const items = inboxItems(page);
        // The status is shown as a chip with the exact text, e.g. "RESOLVED"
        const statusChip = page.getByText(status.chip, { exact: true });
        const otherItems = items.filter({ hasNot: statusChip });

        // First wait until the filtered list is loaded, then check that no other status is left
        await expect(items.first().getByText(status.chip, { exact: true })).toBeVisible();
        await expect(otherItems).toHaveCount(0);
      });
    });
  }

  test('clerk opens a request from the list', async ({ page }) => {
    const firstItem = inboxItems(page).first();
    const detailsPanel = page.getByTestId('cs-inbox-details-panel');
    let requestId = '';

    await test.step('read the ID of the first request', async () => {
      await expect(firstItem).toBeVisible();
      const itemText = (await firstItem.textContent()) ?? '';
      const match = itemText.match(/^[A-Z]+-\d{4}-\d+/);
      expect(match, 'the first request should start with its ID').not.toBeNull();
      requestId = match?.[0] ?? '';
    });

    await test.step('search for it, so exactly one request is left', async () => {
      await page.getByRole('textbox', { name: 'Search requests...' }).fill(requestId);
      await expect(inboxItems(page)).toHaveCount(1);
      await expect(inboxItems(page)).toContainText(requestId);
    });

    await test.step('open it and see its details', async () => {
      await inboxItems(page).click();

      await expect(detailsPanel.getByText(`Request ID: ${requestId}`)).toBeVisible();
      await expect(detailsPanel.getByRole('heading', { level: 5 })).toBeVisible();
      await expect(detailsPanel.getByRole('heading', { name: 'Description' })).toBeVisible();
      await expect(detailsPanel.getByRole('heading', { name: 'Location Information' })).toBeVisible();
    });
  });

  test('clerk filters by status and opens a request', async ({ page }) => {
    const status = { option: 'Resolved', chip: 'RESOLVED' };
    const detailsPanel = page.getByTestId('cs-inbox-details-panel');

    await test.step(`choose "${status.option}" in the Status filter`, async () => {
      await chooseStatus(page, status.option);
      await expect(inboxItems(page).first().getByText(status.chip, { exact: true })).toBeVisible();
    });

    await test.step('open the first request', async () => {
      await inboxItems(page).first().click();
    });

    await test.step(`the details show a ${status.chip} request`, async () => {
      await expect(detailsPanel.getByText(/^Request ID: /)).toBeVisible();
      await expect(detailsPanel.getByText(status.chip, { exact: true })).toBeVisible();
    });
  });

});
