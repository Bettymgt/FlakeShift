import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("./checkout.html", import.meta.url), "utf8");

export async function mount(
  page: Page,
  delay: number,
  broken: boolean,
  quantity: number,
): Promise<void> {
  await page.setContent(html);
  await page.evaluate(setup, { delay, broken, quantity });
}

export function setup({
  delay,
  broken,
  quantity,
}: {
  delay: number;
  broken: boolean;
  quantity: number;
}): void {
  const qty = document.querySelector<HTMLInputElement>("input#qty");
  const pay = document.querySelector<HTMLButtonElement>("button#pay");
  const total = document.querySelector<HTMLOutputElement>("output#total");
  const receipt = document.querySelector<HTMLElement>("div#receipt");

  if (!qty || !pay || !total || !receipt) {
    throw new Error("Required elements not found");
  }

  qty.value = quantity.toString();

  pay.addEventListener("click", () => {
    const input = qty;

    if (!input.checkValidity()) {
      input.reportValidity();
      return;
    }

    pay.disabled = true;
    const timestamp = performance.now();
    console.info(`Payment attempt at ${timestamp}`);

    const price = Number(input.value) * 12 + (broken ? 1 : 0);

    const finish = () => {
      const receiptTimestamp = performance.now();
      total.value = price.toString();
      receipt.hidden = false;
      console.info(
        `Receipt generated at ${receiptTimestamp} for amount ${price}`,
      );
    };

    if (delay === 0) {
      finish();
    } else {
      setTimeout(finish, delay);
    }
  });
}
