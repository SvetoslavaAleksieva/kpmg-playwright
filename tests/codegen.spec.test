import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {

  await page.goto('http://localhost:5173/login');
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByTestId('cs-prefill-citizen').click();
  await page.getByTestId('cs-login-submit').click();

  // make login test.beforeEach(async ({page}) => {
  // emailInput = page.getByTestId('cs-login-email').getByRole('textbox');
  // });
  //New request

  await page.getByTestId('cs-app-header').getByTestId('cs-nav-new-request').click();
  await page.getByRole('textbox', { name: 'Request Title' }).click();
  await page.getByRole('textbox', { name: 'Request Title' }).fill('test 546467');
  await page.getByRole('textbox', { name: 'Description' }).click();
  await page.getByRole('textbox', { name: 'Description' }).fill('ttttttttt t tttt  ttterter gdsgdsfgdsfh gsgsdfgsfhg sdgwrg edw t wet we t we');
  await page.getByTestId('cs-new-request-category').click();
  await page.getByRole('option', { name: 'Roads & Infrastructure' }).click();  
  await page.getByRole('radio', { name: 'High' }).check();

  await page.getByTestId('cs-new-request-wizard-next').click();
  await page.getByRole('textbox', { name: 'Street Address' }).click();
  await page.getByRole('textbox', { name: 'Street Address' }).click();
  await page.getByRole('textbox', { name: 'Street Address' }).fill('bla ba');
  await page.getByRole('textbox', { name: 'City' }).click();
  await page.getByRole('textbox', { name: 'City' }).fill('Sofia');
  await page.getByRole('textbox', { name: 'Postal Code' }).click();
  await page.getByRole('textbox', { name: 'Postal Code' }).fill('1000');
  await page.getByRole('spinbutton', { name: 'GPS Coordinates' }).click();
  await page.getByRole('spinbutton', { name: 'Longitude' }).click();
  await page.getByRole('textbox', { name: 'Location Description' }).click();
  await page.getByRole('textbox', { name: 'Location Description' }).fill('test bla bla bla');

  await page.getByTestId('cs-new-request-wizard-next').click();
  await page.getByRole('option', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill('sss@sss.ss');
  await page.getByRole('textbox', { name: 'Phone' }).click();
  await page.getByRole('textbox', { name: 'Phone' }).fill('658712682');
  await page.getByRole('textbox', { name: 'Street Address' }).click();
  await page.getByRole('textbox', { name: 'Street Address' }).fill('hkhbugujnm 5412');
  await page.getByRole('textbox', { name: 'City' }).click();
  await page.getByRole('textbox', { name: 'City' }).fill('Sofia');
  await page.getByRole('textbox', { name: 'Postal Code' }).click();
  await page.getByRole('textbox', { name: 'Postal Code' }).fill('1000');
  await page.getByRole('combobox', { name: 'Select affected services' }).click();
  await page.getByRole('option', { name: 'Electrical' }).click();

  await page.getByTestId('cs-new-request-wizard-next').click();
  await page.getByText('I agree to the terms and').click();
  await page.getByRole('checkbox', { name: 'Agree to terms and conditions' }).check();
  
  await page.getByTestId('cs-new-request-wizard-next').click();

  await page.getByTestId('cs-new-request-wizard-submit').click();

});
