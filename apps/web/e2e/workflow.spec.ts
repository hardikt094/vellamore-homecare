import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'Password123!';
const SHOTS = '../../docs/screenshots';
const TITLE = 'Bathroom extractor fan not working';

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/requests$/);
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test('homeowner submits a request, staff completes it, homeowner sees the result', async ({
  page,
}) => {
  // Homeowner: sign in and submit a request.
  await signIn(page, 'alice@example.com');
  await expect(page.getByRole('heading', { name: 'My requests' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/1-homeowner-list.png`, fullPage: true });

  await page.getByRole('link', { name: 'New request' }).click();
  await page.getByRole('button', { name: 'Submit request' }).click();
  await expect(page.getByText('Title must be at least 3 characters')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/2-form-validation.png`, fullPage: true });

  await page.getByLabel(/Title/).fill(TITLE);
  await page
    .getByLabel(/Description/)
    .fill('The extractor fan in the upstairs bathroom does not turn on at all.');
  await page.getByRole('radio', { name: /High/ }).check();
  await page.getByRole('button', { name: 'Submit request' }).click();

  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
  await expect(page.getByText('Request submitted as New')).toBeVisible();
  // Homeowners never see status controls.
  await expect(page.getByRole('button', { name: /In progress|Complete/ })).toHaveCount(0);
  const requestUrl = page.url();
  await signOut(page);

  // Another homeowner cannot open it, even with the direct link.
  await signIn(page, 'bob@example.com');
  await expect(page.getByText(TITLE)).toHaveCount(0);
  await page.goto(requestUrl);
  await expect(page.getByRole('alert')).toContainText('Request not found');
  await signOut(page);

  // Staff: find it under the New filter and move it to Complete.
  await signIn(page, 'staff@example.com');
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(page).toHaveURL(/status=NEW/);
  await page.getByRole('link', { name: new RegExp(TITLE) }).click();
  await page.getByRole('button', { name: /move to In progress/ }).click();
  await expect(page.getByText('Moved from New to In progress')).toBeVisible();
  await page.getByRole('button', { name: 'Mark as Complete' }).click();
  await expect(page.getByText('Moved from In progress to Complete')).toBeVisible();
  await expect(page.getByText('This request is complete.')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/3-staff-detail-complete.png`, fullPage: true });
  await signOut(page);

  // Homeowner sees the final status and who changed it.
  await signIn(page, 'alice@example.com');
  await page.getByRole('button', { name: 'Complete', exact: true }).click();
  await page.getByRole('link', { name: new RegExp(TITLE) }).click();
  await expect(page.getByText('By Sam Patel (Staff)')).toHaveCount(2);
});

test('works on a phone-sized screen and with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');

  // Keyboard only: tab to each field, type, and press Enter.
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Email')).toBeFocused();
  await page.keyboard.type('staff@example.com');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Password')).toBeFocused();
  await page.keyboard.type(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'All requests' })).toBeVisible();

  // No horizontal scrolling on a narrow screen.
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
  await page.screenshot({ path: `${SHOTS}/4-staff-list-mobile.png`, fullPage: true });
});
