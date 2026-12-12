import { test, expect, Page } from '@playwright/test';
import path from 'node:path';

// Demo citizen from .env (falls back to the app's seed user)
const userEmail = process.env.USER_EMAIL ?? 'john@example.com';
const userPassword = process.env.USER_PASSWORD ?? 'password123';

const validDescription = 'The street light in front of number 12 has not been working for three days now';

// ---------- Small helpers for each wizard step ----------

async function login(page: Page) {
  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
  await page.getByLabel('Password').fill(userPassword);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  // The app shows "Loading..." first, which can be slow when many tests run at once
  await expect(page).toHaveURL('/dashboard', { timeout: 15000 });
}

async function openNewRequestWizard(page: Page) {
  await page.getByRole('banner').getByRole('link', { name: 'New Request' }).click();
  await expect(page.getByRole('heading', { name: 'Basic Information', exact: true })).toBeVisible();
}

async function chooseCategory(page: Page, category: string) {
  // The Category dropdown has no accessible name, but it is the only combobox on step 1
  const categoryDropdown = page.getByRole('combobox');
  const option = page.getByRole('option', { name: category });

  // In Firefox the click on the option is sometimes lost while the menu is opening.
  // toPass() repeats this block until the dropdown really shows the chosen category.
  await expect(async () => {
    if (await option.isHidden()) {
      await categoryDropdown.click();
    }
    await option.click({ timeout: 2000 });
    await expect(categoryDropdown).toHaveText(category, { timeout: 1000 });
  }).toPass({ timeout: 15000 });
}

// Click Next and wait until the next step's heading is shown.
// In Firefox a click on Next is sometimes ignored while the form is still checking
// what we typed, so toPass() clicks again - but only while the next step is not shown yet.
async function goToNextStep(page: Page, nextStepHeading: string) {
  const heading = page.getByRole('heading', { name: nextStepHeading, exact: true });
  await expect(async () => {
    if (await heading.isHidden()) {
      await page.getByRole('button', { name: 'Next' }).click();
    }
    await expect(heading).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20000 });
}

async function fillBasicInformation(page: Page, title: string) {
  await page.getByRole('textbox', { name: 'Request Title' }).fill(title);
  await page.getByRole('textbox', { name: 'Description' }).fill(validDescription);
  await chooseCategory(page, 'Roads & Infrastructure');
  await page.getByRole('radio', { name: 'High' }).check();
  await goToNextStep(page, 'Location Details');
}

async function fillLocationDetails(page: Page) {
  await page.getByRole('textbox', { name: 'Street Address' }).fill('12 Vitosha Boulevard');
  await page.getByRole('textbox', { name: 'City' }).fill('Sofia');
  await page.getByRole('textbox', { name: 'Postal Code' }).fill('1000');
  await page.getByRole('textbox', { name: 'Location Description' }).fill('In front of the bakery, next to the bus stop');
  // Fill the coordinates ourselves, so we don't depend on the map loading in time
  await page.getByRole('spinbutton', { name: 'GPS Coordinates' }).fill('42.6977');
  await page.getByRole('spinbutton', { name: 'Longitude' }).fill('23.3219');
  await goToNextStep(page, 'Contact Information');
}

async function fillContactInformation(page: Page) {
  await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
  await page.getByRole('textbox', { name: 'Phone' }).fill('0888-123-456');
  await goToNextStep(page, 'Additional Details');
}

// For negative tests: click Next and wait for the error message.
// In Firefox the first click is sometimes ignored while the form is still checking
// what we typed. Clicking Next again on an invalid step is harmless, so toPass() retries.
async function clickNextUntilErrorShows(page: Page, errorMessage: string) {
  await expect(async () => {
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(errorMessage).first()).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

// ---------- Tests ----------

test.describe('New Request wizard', () => {

  // Log in as a citizen and open the New Request wizard
  test.beforeEach(async ({ page }) => {
    await login(page);
    await openNewRequestWizard(page);
  });

  // ----- Homework 16 -----

  test('citizen can complete steps 1 and 2', async ({ page }) => {
    await fillBasicInformation(page, 'Broken street light on Vitosha Boulevard');
    await fillLocationDetails(page);

    // We reached step 3, so steps 1 and 2 were accepted
    await expect(page.getByRole('heading', { name: 'Contact Information', exact: true })).toBeVisible();
  });

  // ----- Homework 17 -----

  test('happy path: citizen creates a request with a photo and sees it in My Requests', async ({ page }) => {
    // A unique title, so we can find exactly this request later
    const title = `Broken street light ${Date.now()}`;

    // Steps 1-3
    await fillBasicInformation(page, title);
    await fillLocationDetails(page);
    await fillContactInformation(page);

    // Step 4: Additional Details - attach a photo and agree to the terms
    const photo = path.join(__dirname, '..', 'test-data', 'street-light.png');
    await page.getByLabel('Upload File').setInputFiles(photo);
    await expect(page.getByRole('img', { name: 'Preview' })).toBeVisible();
    await expect(page.getByText('street-light.png')).toBeVisible();

    await page.getByRole('checkbox', { name: 'Agree to terms and conditions' }).check();
    await goToNextStep(page, 'Review Your Request');

    // Step 5: Review & Submit - our title and the attached photo are shown
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.getByRole('img', { name: 'Attached image' })).toBeVisible();
    await page.getByRole('button', { name: 'Submit Request' }).click();

    // The app shows a success message and after 2 seconds opens My Requests by itself.
    // We wait for that, otherwise the redirect could happen in the middle of our checks.
    // Note: the demo app has a feature flag (API_UploadIntermittentFail) that makes about
    // 1 in 15 uploads fail on purpose. Then the app shows "Upload failed due to a temporary
    // server issue", stays on this page and this test fails - which is correct, it found the bug.
    await expect(page).toHaveURL('/citizen/requests', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'My Requests' })).toBeVisible();

    const newRow = page.getByRole('row').filter({ hasText: title });
    await expect(newRow).toBeVisible();
    await expect(newRow.getByRole('cell', { name: 'Roads & Infrastructure' })).toBeVisible();
    await expect(newRow.getByRole('cell', { name: 'High', exact: true })).toBeVisible();
    await expect(newRow.getByRole('cell', { name: 'Submitted', exact: true })).toBeVisible();

    // Open the request: the photo was saved with it
    await newRow.getByRole('button', { name: 'View Details' }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await expect(page.getByRole('img', { name: 'street-light.png' })).toBeVisible();
  });

  test('negative: a required field (Category) is missing', async ({ page }) => {
    // Fill everything on step 1 except Category
    await page.getByRole('textbox', { name: 'Request Title' }).fill('Broken street light');
    await page.getByRole('textbox', { name: 'Description' }).fill(validDescription);
    await clickNextUntilErrorShows(page, 'Category is required');

    // We stay on step 1
    await expect(page.getByRole('heading', { name: 'Basic Information', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Location Details', exact: true })).toBeHidden();
  });

  test('negative: the title is too short', async ({ page }) => {
    // Title needs at least 5 characters, "abc" has 3
    const titleInput = page.getByRole('textbox', { name: 'Request Title' });
    await titleInput.fill('abc');
    await page.getByRole('textbox', { name: 'Description' }).fill(validDescription);
    await chooseCategory(page, 'Roads & Infrastructure');
    await clickNextUntilErrorShows(page, 'Title must be at least 5 characters');

    // The title is marked as invalid and we stay on step 1
    await expect(titleInput).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByRole('heading', { name: 'Location Details', exact: true })).toBeHidden();
  });

  test('negative: a file that is not an image is refused', async ({ page }) => {
    // Get to step 4
    await fillBasicInformation(page, 'Broken street light');
    await fillLocationDetails(page);
    await fillContactInformation(page);

    // Try to upload a .txt file from the test-data folder
    const textFile = path.join(__dirname, '..', 'test-data', 'not-an-image.txt');
    await page.getByLabel('Upload File').setInputFiles(textFile);

    // The app shows an error and does not keep the file
    await expect(page.getByRole('alert').filter({ hasText: 'Please upload an image file (JPG, PNG, GIF)' })).toBeVisible();
    await expect(page.getByText('not-an-image.txt')).toBeHidden();
  });

});
