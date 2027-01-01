import { expect, test, type Page } from '@playwright/test';
import { baseURL, skipRoleOnboarding } from './helpers';

/** Avanza una frase: la ve, la destapa y marca que se la sabía. */
async function answerPhrase(page: Page, position: string) {
  await expect(page.getByText(position)).toBeVisible();
  await page.getByRole('button', { name: 'Ver cómo se dice' }).click();
  await page.getByRole('button', { name: /^Bien/ }).click();
}

test.describe('Mi turno', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(baseURL);
    await skipRoleOnboarding(page);
  });

  test('ronda entera desde la portada, sin enviar nada a la IA', async ({ page }) => {
    const toAi: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('workers.dev')) toAi.push(request.url());
    });

    await page.getByRole('link', { name: /Mi turno · 5 minutos/ }).click();
    for (let i = 1; i <= 5; i++) await answerPhrase(page, `Frase ${i} de 5`);

    await expect(page.getByRole('heading', { name: '¿Qué te han dicho?' })).toBeVisible();
    await page.getByLabel('Escribe lo que has oído').fill('no lo sé');
    await page.getByRole('button', { name: 'Comprobar' }).click();
    await expect(page.getByText(/Era esta/)).toBeVisible();
    await page.getByRole('button', { name: 'Saltar este paso' }).click();

    await page.getByRole('button', { name: 'Empezar', exact: true }).click();
    const finished = page.getByText('Situación terminada');
    for (let i = 0; i < 5; i++) {
      await page.getByLabel('Respuesta del alumno').fill('Of course. Let me check that for you, please.');
      await page.getByRole('button', { name: 'Enviar respuesta' }).click();
      if (await finished.isVisible()) break;
      await expect(page.getByLabel('Respuesta del alumno')).toBeVisible();
    }
    await page.getByRole('button', { name: 'Terminar', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Hecho por hoy' })).toBeVisible();
    await expect(page.getByText(/Vuelve (mañana|dentro de)/)).toHaveCount(5);
    expect(toAi).toEqual([]);
  });

  test('a medias se puede cerrar y sigue donde estaba', async ({ page }) => {
    await page.goto(`${baseURL}#/mi-turno`);
    await answerPhrase(page, 'Frase 1 de 5');
    await answerPhrase(page, 'Frase 2 de 5');
    await expect(page.getByText('Frase 3 de 5')).toBeVisible();
    await page.waitForTimeout(800); // el guardado en el dispositivo es asíncrono
    await page.goto(baseURL);
    await page.reload();
    await page.getByRole('link', { name: /Seguir mi turno/ }).click();
    await expect(page.getByText('Frase 3 de 5')).toBeVisible();
  });
});
