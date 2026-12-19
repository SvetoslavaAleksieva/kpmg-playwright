import { test, expect, Page } from '@playwright/test';
import path from 'node:path';

// Demo citizen from .env (falls back to the app's seed user)
const userEmail = process.env.USER_EMAIL ?? 'john@example.com';
const userPassword = process.env.USER_PASSWORD ?? 'password123';

// ---------- Firefox helpers ----------

// Choose a category in the Category dropdown.
// In Firefox the click on the option is sometimes lost while the menu is opening,
// so toPass() repeats this block until the dropdown really shows the chosen category.
async function chooseCategory(page: Page, category: string): Promise<void> {
  // The Category dropdown has no accessible name, but it is the only combobox on step 1
  const categoryDropdown = page.getByRole('combobox');
  const option = page.getByRole('option', { name: category });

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
async function goToNextStep(page: Page, nextStepHeading: string): Promise<void> {
  const heading = page.getByRole('heading', { name: nextStepHeading, exact: true });

  await expect(async () => {
    if (await heading.isHidden()) {
      await page.getByRole('button', { name: 'Next' }).click();
    }
    await expect(heading).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20000 });
}

// For negative tests: click Next and wait for the error message.
// Clicking Next again on an invalid step is harmless, so toPass() can retry the click.
async function clickNextUntilErrorShows(page: Page, errorMessage: string): Promise<void> {
  await expect(async () => {
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText(errorMessage).first()).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

// ---------- Wizard steps ----------

// Step 1: Basic Information
async function fillBasicInformation(page: Page, title: string): Promise<void> {
  await test.step('step 1: Basic Information', async () => {
    const description = 'The street light in front of number 12 has not been working for three days now';
    const category = 'Roads & Infrastructure';

    await page.getByRole('textbox', { name: 'Request Title' }).fill(title);
    await page.getByRole('textbox', { name: 'Description' }).fill(description);
    await chooseCategory(page, category);
    await page.getByRole('radio', { name: 'High' }).check();

    await goToNextStep(page, 'Location Details');
  });
}

// Step 2: Location Details
async function fillLocationDetails(page: Page): Promise<void> {
  await test.step('step 2: Location Details', async () => {
    const streetAddress = '12 Vitosha Boulevard';
    const city = 'Sofia';
    const postalCode = '1000';
    const locationDescription = 'In front of the bakery, next to the bus stop';
    const latitude = '42.6977';
    const longitude = '23.3219';

    await page.getByRole('textbox', { name: 'Street Address' }).fill(streetAddress);
    await page.getByRole('textbox', { name: 'City' }).fill(city);
    await page.getByRole('textbox', { name: 'Postal Code' }).fill(postalCode);
    await page.getByRole('textbox', { name: 'Location Description' }).fill(locationDescription);
    // Fill the coordinates ourselves, so we don't depend on the map loading in time
    await page.getByRole('spinbutton', { name: 'GPS Coordinates' }).fill(latitude);
    await page.getByRole('spinbutton', { name: 'Longitude' }).fill(longitude);

    await goToNextStep(page, 'Contact Information');
  });
}

// Step 3: Contact Information
async function fillContactInformation(page: Page): Promise<void> {
  await test.step('step 3: Contact Information', async () => {
    const phone = '0888-123-456';

    await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
    await page.getByRole('textbox', { name: 'Phone' }).fill(phone);

    await goToNextStep(page, 'Additional Details');
  });
}

// ---------- Tests ----------

test.describe('New Request wizard', () => {

  // Log in as a citizen and open the New Request wizard
  test.beforeEach(async ({ page }) => {
    await test.step('log in as a citizen', async () => {
      await page.goto('/login');
      await page.getByRole('textbox', { name: 'Email' }).fill(userEmail);
      await page.getByLabel('Password').fill(userPassword);
      await page.getByRole('button', { name: 'Login', exact: true }).click();
      // The app shows "Loading..." first, which can be slow when many tests run at once
      await expect(page).toHaveURL('/dashboard', { timeout: 15000 });
    });

    await test.step('open the New Request wizard', async () => {
      await page.getByRole('banner').getByRole('link', { name: 'New Request' }).click();
      await expect(page.getByRole('heading', { name: 'Basic Information', exact: true })).toBeVisible();
    });
  });

  // ----- Homework 16 -----

  test('citizen can complete steps 1 and 2', async ({ page }) => {
    const title = 'Broken street light on Vitosha Boulevard';

    await fillBasicInformation(page, title);
    await fillLocationDetails(page);

    // We reached step 3, so steps 1 and 2 were accepted
    await expect(page.getByRole('heading', { name: 'Contact Information', exact: true })).toBeVisible();
  });

  // ----- Homework 17 -----

  test('happy path: citizen creates a request with a photo and sees it in My Requests', async ({ page }) => {
    // A unique title, so we can find exactly this request later
    const title = `Broken street light ${Date.now()}`;

    await fillBasicInformation(page, title);
    await fillLocationDetails(page);
    await fillContactInformation(page);

    // Step 4: Additional Details
    await test.step('step 4: Additional Details - attach a photo', async () => {
      const photo = path.join(__dirname, '..', 'test-data', 'street-light.png');
      const termsCheckbox = page.getByRole('checkbox', { name: 'Agree to terms and conditions' });

      await page.getByLabel('Upload File').setInputFiles(photo);
      await expect(page.getByRole('img', { name: 'Preview' })).toBeVisible();
      await expect(page.getByText('street-light.png')).toBeVisible();

      await termsCheckbox.check();
      await expect(termsCheckbox).toBeChecked();

      await goToNextStep(page, 'Review Your Request');
    });

    // Step 5: Review and submit
    await test.step('step 5: Review and submit', async () => {
      // Note: the demo app has a feature flag (API_UploadIntermittentFail) that makes about
      // 1 in 15 uploads fail on purpose. Then the app shows "Upload failed due to a temporary
      // server issue", stays on this page and this test fails - which is correct, it found the bug.
      await expect(page.getByText(title)).toBeVisible();
      await expect(page.getByRole('img', { name: 'Attached image' })).toBeVisible();
      await page.getByRole('button', { name: 'Submit Request' }).click();

      // The app shows a success message and after 2 seconds opens My Requests by itself.
      // We wait for that, otherwise the redirect could happen in the middle of our checks.
      await expect(page).toHaveURL('/citizen/requests', { timeout: 15000 });
    });

    // Step 6: the new request is in My Requests
    await test.step('the request is shown in My Requests', async () => {
      const category = 'Roads & Infrastructure';
      const priority = 'High';
      const status = 'Submitted';
      const newRow = page.getByRole('row').filter({ hasText: title });

      await expect(page.getByRole('heading', { name: 'My Requests' })).toBeVisible();
      await expect(newRow).toBeVisible();
      await expect(newRow.getByRole('cell', { name: category })).toBeVisible();
      await expect(newRow.getByRole('cell', { name: priority, exact: true })).toBeVisible();
      await expect(newRow.getByRole('cell', { name: status, exact: true })).toBeVisible();
    });

    // Step 7: the photo was saved with the request
    await test.step('the details page shows the photo', async () => {
      const newRow = page.getByRole('row').filter({ hasText: title });

      await newRow.getByRole('button', { name: 'View Details' }).click();
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await expect(page.getByRole('img', { name: 'street-light.png' })).toBeVisible();
    });
  });

  test('negative: a required field (Category) is missing', async ({ page }) => {
    await test.step('fill step 1 without a Category', async () => {
      const title = 'Broken street light';
      const description = 'The street light in front of number 12 has not been working for three days now';

      await page.getByRole('textbox', { name: 'Request Title' }).fill(title);
      await page.getByRole('textbox', { name: 'Description' }).fill(description);
    });

    await test.step('Next shows an error and we stay on step 1', async () => {
      const errorMessage = 'Category is required';

      await clickNextUntilErrorShows(page, errorMessage);
      await expect(page.getByRole('heading', { name: 'Basic Information', exact: true })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Location Details', exact: true })).toBeHidden();
    });
  });

  test('negative: the title is too short', async ({ page }) => {
    const titleInput = page.getByRole('textbox', { name: 'Request Title' });

    await test.step('fill step 1 with a 3-letter title', async () => {
      // Title needs at least 5 characters, "abc" has 3
      const shortTitle = 'abc';
      const description = 'The street light in front of number 12 has not been working for three days now';
      const category = 'Roads & Infrastructure';

      await titleInput.fill(shortTitle);
      await page.getByRole('textbox', { name: 'Description' }).fill(description);
      await chooseCategory(page, category);
    });

    await test.step('Next shows an error and we stay on step 1', async () => {
      const errorMessage = 'Title must be at least 5 characters';

      await clickNextUntilErrorShows(page, errorMessage);
      await expect(titleInput).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByRole('heading', { name: 'Location Details', exact: true })).toBeHidden();
    });
  });

  test('negative: a file that is not an image is refused', async ({ page }) => {
    const title = 'Broken street light';

    await fillBasicInformation(page, title);
    await fillLocationDetails(page);
    await fillContactInformation(page);

    // Step 4: Additional Details
    await test.step('step 4: upload a .txt file', async () => {
      const textFile = path.join(__dirname, '..', 'test-data', 'not-an-image.txt');
      const errorMessage = 'Please upload an image file (JPG, PNG, GIF)';

      await page.getByLabel('Upload File').setInputFiles(textFile);

      // The app shows an error and does not keep the file
      await expect(page.getByRole('alert').filter({ hasText: errorMessage })).toBeVisible();
      await expect(page.getByText('not-an-image.txt')).toBeHidden();
    });
  });

});
