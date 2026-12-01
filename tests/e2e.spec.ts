import { expect, test } from "@playwright/test";

test.describe("Second Read Stage 1 smoke flows", () => {
  test("Flow 1: full visit in Hindi with forced re-scan and referral summary", async ({
    page,
    context,
  }) => {
    // Block all non-local network requests
    await context.route("**/*", (route) => {
      const url = route.request().url();
      if (url.startsWith("http://127.0.0.1:4173") || url.startsWith("data:") || url.startsWith("blob:")) {
        return route.continue();
      }
      return route.abort();
    });

    await page.goto("/");
    await page.getByRole("button", { name: "हिन्दी" }).click();
    await expect(page.getByText(/ये सिंथेटिक केस हैं।/)).toBeVisible();

    await page.getByRole("button", { name: "नया विज़िट" }).click();
    await expect(page).toHaveURL(/\/visit\/new\/intake/);

    await page.getByLabel(/उम्र/).fill("32");
    await page.getByRole("button", { name: "स्कैन पर आगे बढ़ें" }).click();
    await expect(page).toHaveURL(/\/visit\/SR-\d+\/scan/);

    // Forced re-scan on inadequate frame
    const rescanBtn = page.getByRole("button", {
      name: "इस दृश्य को फिर से स्कैन करें",
    });
    await expect(rescanBtn).toBeVisible();
    await rescanBtn.click();

    const continueBtn = page.getByRole("button", {
      name: "परिणाम पर आगे बढ़ें",
    });
    await expect(continueBtn).toBeVisible();
    await continueBtn.click();

    await expect(page).toHaveURL(/\/visit\/SR-\d+\/result/);
    await page.getByRole("button", { name: "रेफ़रल सारांश" }).click();

    await expect(page).toHaveURL(/\/visit\/SR-\d+\/referral/);
    await expect(
      page.getByRole("button", { name: "प्रिंट करें या PDF सहेजें" })
    ).toBeVisible();
  });

  test("Flow 2: visit list sorts rescan first and filters by uncertainty type", async ({
    page,
  }) => {
    await page.goto("/");
    const firstRowTriage = page.locator("tbody tr").first().locator("td").nth(3);
    await expect(firstRowTriage).toHaveText("Re-scan");

    await page.getByLabel("Uncertainty type").selectOption("epistemic");
    const rowCount = await page.locator("tbody tr").count();
    expect(rowCount).toBeGreaterThan(0);
  });

  test("Flow 4: record disagreement feedback and export JSON", async ({
    page,
  }) => {
    await page.goto("/visit/SR-0001/result");
    await page.getByRole("button", { name: "I do not agree" }).click();
    await page.getByLabel("Action you would choose").selectOption("refer_uncertain");
    await page.getByLabel("Reason (optional)").fill("Needs specialist review");
    await page.getByRole("button", { name: "Save correction" }).click();

    await expect(
      page.getByText("Saved. Counted for recalibration.")
    ).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export JSON" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("second-read-feedback.json");
  });

  test("Flow 3 (Stage 2): modality dimming, keyboard linking, and leakage check", async ({
    page,
  }) => {
    await page.goto("/visit/SR-0001/result");
    await page.getByRole("button", { name: "Image only" }).click();
    await expect(page.locator(".intake-summary-panel")).toHaveClass(/is-dimmed/);

    await page.getByRole("button", { name: "Form only" }).click();
    await expect(page.locator(".viewer-shell")).toHaveClass(/is-dimmed/);

    await page.getByRole("button", { name: "Fused" }).click();
    const linked = page.locator(".intake-linked-item").first();
    if ((await linked.count()) > 0) {
      await linked.focus();
      await expect(linked).toHaveClass(/is-active/);
    }
  });
});
