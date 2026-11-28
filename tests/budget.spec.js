// Calculs (formules de l'Excel) et parcours de saisie d'une opération.
const { test, expect } = require("@playwright/test");

test("les calculs reprennent les formules de l'Excel", async ({ page }) => {
  await page.goto("/");
  const r = await page.evaluate(() => {
    const key = "2026-03";
    Store.replace({
      version: 2, settings: {},
      months: {
        [key]: {
          opening: 50000,
          income: { salaire: 200000 },
          postes: [{ id: "p1", cat: "sante", label: "Kiné", planned: 10000 }]
        }
      },
      transactions: [
        { id: "a", date: "2026-03-02", kind: "expense", amount: 6000, cat: "sante", poste: "p1", note: "", pending: false },
        { id: "b", date: "2026-03-10", kind: "refund", amount: 2000, cat: "sante", poste: "p1", note: "", pending: false },
        { id: "c", date: "2026-03-12", kind: "expense", amount: 3000, cat: "sante", poste: "p1", note: "", pending: true }
      ]
    });
    const s = Model.summary(key);
    const kine = s.categories.find(c => c.cat.id === "sante").postes[0];
    return {
      real: kine.real, rest: kine.rest, balance: s.balance, forecast: s.forecast, gap: s.gap,
      bank: s.bankBalance, nextOpening: Model.summary("2026-04").opening
    };
  });
  // Réel = Dépensé (60 + 30) − Remboursé (20) = 70 ; Reste = 100 − 70 = 30
  expect(r.real).toBe(7000);
  expect(r.rest).toBe(3000);
  // Solde = 500 + 0 (aucun revenu réel) − 70 = 430
  expect(r.balance).toBe(43000);
  // Prévisionnel = 500 + 2000 (revenus prévus, car aucun réel) − 100 = 2400
  expect(r.forecast).toBe(240000);
  expect(r.gap).toBe(240000 - 43000);
  // En banque = solde + 30 (chèque pas encore débité)
  expect(r.bank).toBe(46000);
  // Report automatique sur le mois suivant
  expect(r.nextOpening).toBe(43000);
});

test("ajouter puis supprimer une dépense", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter une opération" }).click();
  await page.locator('#tx-form [name="amount"]').fill("42,5");
  await page.locator('#tx-form [name="cat"]').selectOption("sorties");
  await page.locator('#tx-form [name="note"]').fill("Concert");
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expect(page.locator("#sheet")).not.toBeVisible();
  await expect(page.locator(".hero-value")).toContainText("42,50");

  await page.locator('#tabbar [data-tab="operations"]').click();
  await page.getByText("Concert").click();
  page.once("dialog", d => d.accept());
  await page.getByRole("button", { name: "Supprimer" }).click();
  await expect(page.getByText("Concert")).toHaveCount(0);
});

test("un montant vide est refusé", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ajouter une opération" }).click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.locator("#form-error")).toContainText("montant");
  await expect(page.locator("#sheet")).toBeVisible();
});
