// Parcourt tous les onglets, vérifie qu'il n'y a aucune erreur JS et prend une capture de chaque écran.
const { test, expect } = require("@playwright/test");

for (const withDemo of [false, true]) {
  test(`chaque onglet s'affiche sans erreur (${withDemo ? "avec" : "sans"} données)`, async ({ page }, info) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => m.type() === "error" && errors.push(m.text()));

    await page.goto("/");
    if (withDemo) {
      await page.evaluate(() => loadDemo());
      await page.reload();
    }
    const tabs = page.locator("#tabbar [data-tab]");
    await expect(tabs.first()).toBeVisible();

    const count = await tabs.count();
    for (let i = 0; i < count; i++) {
      const id = await tabs.nth(i).getAttribute("data-tab");
      await page.locator(`#tabbar [data-tab="${id}"]`).click();
      await expect(page.locator(`#tabbar [data-tab="${id}"]`)).toHaveAttribute("aria-current", "page");
      await expect(page.locator("#screen")).not.toBeEmpty();
      await page.screenshot({ path: info.outputPath(`${withDemo ? "demo-" : ""}${id}.png`) });
    }

    expect(errors).toEqual([]);
  });
}

test("les données survivent à un rechargement", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => Store.update(s => s.transactions.push({
    id: "t1", date: Model.todayISO(), kind: "expense", amount: 1234, cat: "repas", poste: null, source: null, note: "Test", pending: false
  })));
  await page.reload();
  expect(await page.evaluate(() => Store.get().transactions.length)).toBe(1);
  await expect(page.locator(".hero-value")).toContainText("12,34");
});
