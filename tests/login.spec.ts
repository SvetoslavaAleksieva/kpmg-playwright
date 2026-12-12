import { test, expect, Locator } from '@playwright/test';

const userEmail = process.env.USER_EMAIL ?? 'john@example.com';
const userPassword = process.env.USER_PASSWORD ?? 'password123';

test.describe('Login Tests', () => {

  let emailInput: Locator;
  let passwordInput: Locator;
  let submitButton: Locator;

   test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    emailInput = page.getByTestId('cs-login-email').getByRole('textbox');
    passwordInput = page.getByTestId('cs-login-password').locator('input');
    submitButton = page.getByTestId('cs-login-submit');
  });

  test('login page shows all its fields', async ({ page }) => {
    await expect(page.getByTestId('cs-login-title')).toBeVisible();
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(submitButton).toBeVisible();
    await expect(page.getByTestId('cs-login-forgot-password-link')).toBeVisible();
    await expect(page.getByTestId('cs-login-register-link')).toBeVisible();
  });

  test('invalid login shows an error', async ({ page }) => {
    await emailInput.fill(userEmail);
    await passwordInput.fill('wrong-password');
    await submitButton.click();

    await expect(page.getByTestId('cs-login-error')).toBeVisible();
    await expect(page).toHaveURL('/login');
  });

  test('login submit is accepted with Valid User', async ({ page }) => {
    await emailInput.fill(userEmail);
    await passwordInput.fill(userPassword);
    await submitButton.click();
    //await page.getByRole('button', { name: 'Login', exact: true }).click();

    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByTestId('cs-all-requests-page').locator('h1')).toBeVisible();
  });

}); 
