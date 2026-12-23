import { expect, type Page } from '@playwright/test';

export async function checkout(page: Page, quantity: number): Promise<void> {
  await page.fill('#qty', String(quantity));
  await expect(page.locator('#qty')).toHaveValue(String(quantity));
  await page.getByRole('button', { name: 'Pay' }).click();
  // SYNC_POINT
  expect(await page.locator('#total').textContent()).toBe(String(12 * quantity));
  await expect(page.getByRole('button', { name: 'Pay' })).toBeDisabled();
}
