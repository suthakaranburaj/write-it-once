import { expect, test } from '@playwright/test';

test('the start page opens without an error', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (entry) => {
    if (entry.type() === 'error') problems.push(entry.text());
  });
  await page.goto('/');
  await expect(page).toHaveTitle(/.+/);
  await expect(page.getByRole('main')).toBeAttached();
  expect(problems).toEqual([]);
});
