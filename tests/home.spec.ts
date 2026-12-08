import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {

  test('home page loads', async ({ page }) => {
    await page.goto('/');

    // The app has the right title
    await expect(page).toHaveTitle('City Services Portal');

    // Not logged in, so the home page sends us to the login page
    await expect(page).toHaveURL('/login');
    await expect(page.getByTestId('cs-login-page')).toBeVisible();
  });

});
