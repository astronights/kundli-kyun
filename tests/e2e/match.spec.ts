import { expect, test, type Page } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFile } from 'node:fs/promises';
import { RULES, moonDay } from './fixture.ts';

test.beforeEach(({ page }) => page.route('**/api/rules', (route) => route.fulfill({ json: RULES })));

const person = (page: Page, role: 'Bride' | 'Groom') => page.getByRole('group', { name: role });
async function fill(page: Page, role: 'Bride' | 'Groom', d: { name?: string; date?: string; time?: string | null; place?: string }) {
  const p = person(page, role);
  if (d.name) await p.getByLabel('Name', { exact: true }).fill(d.name);
  if (d.date) await p.getByLabel('Birth date').fill(d.date);
  if (d.time === null) await p.getByLabel('Birth time not known').check();
  else if (d.time) await p.getByLabel('Birth time', { exact: true }).fill(d.time);
  if (d.place) await p.getByLabel('Birth place').fill(d.place);
}
const BRIDE = { name: 'Asha', date: '1996-03-14', time: '07:25', place: 'Jaipur' };
const GROOM = { name: 'Vikram', date: '1994-07-09', time: '21:10', place: 'Pune' };
const submit = (page: Page) => page.getByRole('button', { name: 'Match kundlis' }).click();
const score = (page: Page) => page.getByRole('img', { name: /out of 36/ });
const noSidewaysScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

async function download(page: Page) {
  await page.getByRole('button', { name: 'Make the PDF' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download the PDF' }).click()]);
  const pdf = await getDocument({ data: new Uint8Array(await readFile(await file.path())), verbosity: 0 }).promise;
  const pages = await Promise.all(Array.from({ length: pdf.numPages }, async (_, i) => (await (await pdf.getPage(i + 1)).getTextContent()).items.map((x) => ('str' in x ? x.str : '')).join(' ')));
  return { name: file.suggestedFilename(), pages, text: pages.join('\n'), title: ((await pdf.getMetadata()).info as { Title: string }).Title };
}
/** Stands in for api/share.js, which has its own tests against Postgres. */
async function server(page: Page, rows = new Map<string, string>()) {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''} ${JSON.stringify(r.headers())}`));
  await page.route('**/api/share*', (route) => {
    const r = route.request();
    const expires = new Date(Date.now() + 30 * 864e5).toISOString();
    if (r.method() === 'POST') { const id = String(rows.size).padStart(22, 'a'); rows.set(id, r.postDataJSON().body); return route.fulfill({ status: 201, json: { id, code: 'c'.repeat(22), expires } }); }
    if (r.method() === 'DELETE') { rows.delete(r.postDataJSON().id); return route.fulfill({ json: {} }); }
    const body = rows.get(new URL(r.url()).searchParams.get('id')!);
    return body ? route.fulfill({ json: { body, expires } }) : route.fulfill({ status: 404, json: {} });
  });
  return { rows, sent };
}

test('a normal match, from the home page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Match two kundlis' }).click();
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', GROOM);
  await noSidewaysScroll(page);
  await submit(page);
  await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asha and Vikram');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByText('Pisces ascendant, Moon in Sagittarius')).toBeVisible();
  await noSidewaysScroll(page);
  await page.locator('summary', { hasText: 'Why: Theme alpha' }).click();
  await expect(page.getByText('The Moon is in Sagittarius.')).toBeVisible();
  await expect(page.getByText('Asha more than Vikram')).toBeVisible();
  await expect(page.getByText('Bride: Asha · Groom: Vikram')).toBeVisible();
});

const kept = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]));

test('details can be edited but are never saved', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('kundli-kyun:couple:2', '[{"name":"Old"}]'));
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', GROOM);
  await submit(page);
  await expect(score(page)).toBeVisible();
  await page.getByRole('button', { name: 'Edit details' }).click();
  await expect(person(page, 'Bride').getByLabel('Birth place')).toHaveValue('Jaipur, Rajasthan, India');
  await page.goBack();
  await expect(score(page)).toBeVisible();
  expect(await kept(page)).toBe('[{},{}]'); // Including what an earlier version left.

  const name = person(page, 'Bride').getByLabel('Name', { exact: true });
  await page.reload();
  await expect(name).toHaveValue('');
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', GROOM);
  await submit(page);
  await page.getByRole('link', { name: 'New match' }).click();
  await expect(name).toHaveValue('');
  await page.goto('/');
  await page.getByRole('link', { name: 'Match two kundlis' }).click();
  await expect(name).toHaveValue('');
});

test('the back button returns from the results to the form', async ({ page }) => {
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', GROOM);
  await submit(page);
  await expect(score(page)).toBeVisible();
  await page.goBack();
  await expect(person(page, 'Groom').getByLabel('Name', { exact: true })).toHaveValue('Vikram');
});

test('an unknown birth time on a day the Moon moved on', async ({ page }) => {
  await page.goto('/match');
  await fill(page, 'Bride', { ...BRIDE, date: moonDay(true), time: null });
  await fill(page, 'Groom', GROOM);
  await expect(person(page, 'Bride').getByLabel('Birth time', { exact: true })).toBeDisabled();
  await submit(page);
  await expect(page.getByText(/Asha’s birth time is not known\. The .* changed that day\./)).toBeVisible();
  await expect(page.getByText(/This score is for noon|The score is the same whatever/)).toBeVisible();
  await expect(page.getByText('Ascendant not known, Moon in')).toBeVisible();
  await expect(page.getByText('“ascendant” means the Moon sign')).toBeVisible();
});

test('an unknown birth time on a day the Moon stayed put', async ({ page }) => {
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', { ...GROOM, date: moonDay(false), time: null });
  await submit(page);
  await expect(page.getByText('The birth star and Moon sign stayed the same all day.')).toBeVisible();
});

test('an unlisted city', async ({ page }) => {
  await page.goto('/match');
  await fill(page, 'Bride', { ...BRIDE, place: 'Somewhere near Jaipur' });
  await fill(page, 'Groom', GROOM);
  const bride = person(page, 'Bride');
  await bride.getByLabel('Latitude').fill('26.91');
  await bride.getByLabel('Longitude').fill('75.79');
  await bride.getByLabel('Time zone').selectOption('Asia/Kolkata');
  await submit(page);
  await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
  await expect(page.getByText('Pisces ascendant, Moon in Sagittarius')).toBeVisible();
});

test('the button works straight after typing an unlisted city', async ({ page }) => {
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  for (const place of ['Somewhere', 'Bilaspur']) {
    await fill(page, 'Groom', { ...GROOM, place });
    if (place === 'Bilaspur') await page.keyboard.press('Escape'); // Its suggestions cover the button on a phone.
    await submit(page);
    await expect(person(page, 'Groom').getByLabel('Birth place')).toBeFocused();
    await expect(page.getByText('One thing needs fixing above.')).toBeVisible();
    await expect(person(page, 'Groom').getByLabel('Latitude')).toBeVisible();
  }
});

test('choosing between places with the same name', async ({ page }) => {
  await page.goto('/match');
  const place = person(page, 'Bride').getByLabel('Birth place');
  await place.pressSequentially('bilaspur');
  await expect(page.getByRole('option').first()).toContainText('Chhattisgarh');
  await noSidewaysScroll(page);
  await page.getByRole('option', { name: 'Himachal Pradesh' }).click();
  await expect(place).toHaveValue('Bilaspur, Himachal Pradesh, India');
  await expect(person(page, 'Bride').getByLabel('Latitude')).toHaveCount(0);

  // With the keyboard alone.
  await place.fill('bilaspur');
  await expect(page.getByRole('option').first()).toBeVisible();
  await place.press('ArrowDown');
  await place.press('Enter');
  await expect(place).toHaveValue('Bilaspur, Chhattisgarh, India');
  await expect(page.getByRole('option')).toHaveCount(0);
});

test('a place typed before the list arrives', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/places-*.txt', async (route) => { await held; await route.continue(); });
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  await person(page, 'Groom').getByLabel('Name', { exact: true }).focus();
  release();
  await expect(person(page, 'Bride').getByLabel('Birth place')).toHaveValue('Jaipur, Rajasthan, India');
});

test('the button pressed before the list arrives', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route('**/places-*.txt', async (route) => { await held; await route.continue(); });
  await page.goto('/match');
  await fill(page, 'Bride', BRIDE);
  await fill(page, 'Groom', GROOM);
  await submit(page);
  await expect(page.getByText('Looking up the birth place…')).toBeVisible();
  release();
  await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
});

test('a position can be typed if the list cannot be loaded', async ({ page }) => {
  await page.route('**/places-*.txt', (route) => route.abort());
  await page.goto('/match');
  await fill(page, 'Bride', { place: 'Jaipur' });
  await expect(page.getByText('The list of places could not be loaded.')).toBeVisible();
  for (const [role, d, at] of [['Bride', BRIDE, ['26.91', '75.79']], ['Groom', GROOM, ['18.52', '73.86']]] as const) {
    await fill(page, role, d);
    await person(page, role).getByLabel('Latitude').fill(at[0]);
    await person(page, role).getByLabel('Longitude').fill(at[1]);
  }
  await submit(page);
  await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
});

test.describe('form errors', () => {
  const thisYear = new Date().getFullYear();
  const cases: [string, Parameters<typeof fill>[2] & { latitude?: string; longitude?: string }, string, string][] = [
    ['no date', { ...BRIDE, date: '' }, 'Birth date', 'Add the birth date.'],
    ['a date before 1900', { ...BRIDE, date: '1899-12-31' }, 'Birth date', 'Dates before 1900 are not supported.'],
    ['a date in the future', { ...BRIDE, date: `${thisYear + 1}-01-01` }, 'Birth date', 'This date is in the future.'],
    ['someone under 18', { ...BRIDE, date: `${thisYear - 10}-01-01` }, 'Birth date', 'Both people must be 18 or older.'],
    ['no time', { ...BRIDE, time: '' }, 'Birth time', 'Add the birth time, or tick'],
    ['no place', { ...BRIDE, place: '' }, 'Birth place', 'Add the birth place.'],
    ['a latitude that is not a number', { ...BRIDE, place: 'Xyz', latitude: 'north', longitude: '20' }, 'Latitude', 'Enter the latitude as a number'],
    ['a listed place beyond 66°', { ...BRIDE, place: 'Tromsø' }, 'Birth place', 'Places beyond 66° north or south are not supported.'],
    ['a typed latitude beyond 66°', { ...BRIDE, place: 'Xyz', latitude: '69.6', longitude: '18.9' }, 'Latitude', 'Places beyond 66° north or south are not supported.'],
    ['a longitude out of range', { ...BRIDE, place: 'Xyz', latitude: '20', longitude: '200' }, 'Longitude', 'Enter the longitude as a number'],
  ];
  for (const [name, bride, label, message] of cases) {
    test(name, async ({ page }) => {
      await page.goto('/match');
      await fill(page, 'Bride', bride);
      await fill(page, 'Groom', GROOM);
      const p = person(page, 'Bride');
      if (bride.latitude) await p.getByLabel('Latitude').fill(bride.latitude);
      if (bride.longitude) await p.getByLabel('Longitude').fill(bride.longitude);
      await submit(page);
      const input = p.getByLabel(label, { exact: true });
      await expect(input).toBeFocused();
      await expect(input).toHaveAccessibleDescription(new RegExp(message.replace('.', '\\.')));
      await expect(page.getByText('One thing needs fixing above.')).toBeVisible();
      await expect(score(page)).toHaveCount(0);
    });
  }
});

test('nothing typed is sent anywhere or put in the address', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''} ${JSON.stringify(r.headers())}`));
  await page.goto('/match');
  await fill(page, 'Bride', { ...BRIDE, name: 'Qwertyname' });
  await fill(page, 'Groom', GROOM);
  await submit(page);
  await expect(score(page)).toBeVisible();
  await page.getByLabel('Include birth details and charts').check();
  await page.getByRole('button', { name: 'Make the PDF' }).click();
  await expect(page.getByText('The PDF is ready.')).toBeVisible();
  expect(new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash).toBe('/match');
  expect(sent.length).toBeGreaterThan(0);
  for (const s of sent) {
    expect(s).toMatch(/^GET (http:\/\/localhost:4173|data:|blob:)/);
    expect(s).not.toMatch(/Qwertyname|Vikram|1996|1994|07:25|21:10|Jaipur|Pune|26\.91|75\.79/);
  }
});

test('the rules failing to load can be retried', async ({ page }) => {
  await page.unroute('**/api/rules');
  let fail = true;
  await page.route('**/api/rules', (route) => (fail ? route.fulfill({ status: 503, json: {} }) : route.fulfill({ json: RULES })));
  await page.goto('/sample');
  await expect(page.getByRole('alert')).toContainText('The rules could not be loaded');
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(score(page)).toHaveAccessibleName(/^24\.5/);
});

test.describe('the PDF', () => {
  const PRIVATE = /1996|1994|07:25|21:10|Jaipur|Pune|26\.91|73\.86|Kolkata|Navamsa|Position|quarter/;
  async function results(page: Page, bride = BRIDE.name) {
    await page.goto('/match');
    await fill(page, 'Bride', { ...BRIDE, name: bride });
    await fill(page, 'Groom', GROOM);
    await submit(page);
    await expect(score(page)).toBeVisible();
  }
  test('has the results but no birth details unless asked', async ({ page }) => {
    await results(page);
    const { name, pages, text, title } = await download(page);
    expect(name).toBe('Kundli match - Asha and Vikram.pdf');
    expect(title).toBe('Asha and Vikram: kundli match');
    for (const words of ['Asha and Vikram', '24.5', 'Bhakoot dosha', 'Asha more than Vikram', 'The Moon is in Sagittarius', 'Modern interpretation', 'Narada Purana', 'Invented Text 1.2']) expect(text).toContain(words);
    for (const p of pages) expect(p).toContain('There is no scientific evidence');
    expect(text).not.toMatch(PRIVATE);
  });

  test('includes birth details and charts when asked', async ({ page }) => {
    await results(page);
    await page.getByRole('button', { name: 'Make the PDF' }).click();
    await expect(page.getByText('The PDF is ready.')).toBeVisible();
    await page.getByLabel('Include birth details and charts').check(); // The PDF already made no longer fits, so it goes.
    await expect(page.getByRole('link', { name: 'Download the PDF' })).toHaveCount(0);
    const { text } = await download(page);
    for (const words of ['14 March 1996', '07:25', 'Jaipur, Rajasthan, India', 'Pisces ascendant', 'Navamsa', 'Uttara Bhadrapada']) expect(text).toContain(words);
  });

  test('replaces a name its fonts cannot print', async ({ page }) => {
    await results(page, 'பிரியா');
    await expect(page.getByText('The PDF can only print names in English or Hindi letters')).toBeVisible();
    expect((await download(page)).text).toContain('Bride and Vikram');
  });

  test('can be shared where the device allows it', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.canShare = () => true;
      navigator.share = async (d) => { (window as unknown as { shared: string }).shared = `${d?.files?.[0]?.name} ${d?.files?.[0]?.type}`; };
    });
    await results(page);
    await page.getByRole('button', { name: 'Make the PDF' }).click();
    await page.getByRole('button', { name: 'Share the PDF' }).click();
    expect(await page.evaluate(() => (window as unknown as { shared: string }).shared)).toBe('Kundli match - Asha and Vikram.pdf application/pdf');
  });

  test('says so if it cannot be made, and can try again', async ({ page }) => {
    await results(page);
    await page.route('**/mukta-latin-400-normal-*.woff', (route) => route.abort());
    await page.getByRole('button', { name: 'Make the PDF' }).click();
    await expect(page.getByText('The PDF could not be made.')).toBeVisible();
    await page.unroute('**/mukta-latin-400-normal-*.woff');
    await page.getByRole('button', { name: 'Make the PDF' }).click();
    await expect(page.getByText('The PDF is ready.')).toBeVisible();
  });
});

test.describe('a private link', () => {
  async function make(page: Page) {
    await page.goto('/match');
    await fill(page, 'Bride', BRIDE);
    await fill(page, 'Groom', GROOM);
    await submit(page);
    await page.getByRole('button', { name: 'Make a link' }).click();
    await expect(page.getByText('The link is ready.')).toBeVisible();
    return (await page.getByRole('list', { name: 'Your links' }).getByRole('link').getAttribute('href'))!;
  }

  test('shows the comparison and nothing about either birth', async ({ page, browser }) => {
    const { rows, sent } = await server(page);
    const link = await make(page);
    await noSidewaysScroll(page);
    const key = link.split('.').at(-1)!;
    for (const s of sent) for (const secret of [key, 'Asha', 'Vikram', '1996-03-14', 'Jaipur']) expect(s).not.toContain(secret);

    const other = await (await browser.newContext()).newPage(); // Someone else's phone.
    await other.route('**/api/rules', (route) => route.fulfill({ json: RULES }));
    const reader = await server(other, rows);
    await other.goto(link);
    await expect(score(other)).toHaveAccessibleName(/^24\.5 out of 36/);
    await expect(other.getByRole('heading', { level: 1 })).toHaveText('Asha and Vikram');
    await expect(other.getByText('Asha more than Vikram')).toBeVisible();
    await expect(other.getByText('One-sided')).toBeVisible();
    await expect(other.getByRole('button', { name: 'Delete link' })).toHaveCount(0);
    await noSidewaysScroll(other);
    expect(await other.locator('body').innerText()).not.toMatch(/1996|1994|Jaipur|Pune|Sagittarius|Cancer|Ashadha|Madhya|Manglik|ascendant,/);
    for (const s of reader.sent) expect(s).not.toContain(key);
    expect(await other.evaluate(() => localStorage.length)).toBe(0);
    await other.context().close();
  });

  test('can be deleted, from the results or by opening it', async ({ page }) => {
    const { rows } = await server(page);
    await make(page);
    await page.getByRole('button', { name: 'Delete link' }).click();
    await expect(page.getByText('It no longer opens.')).toBeVisible();
    expect(rows.size).toBe(0);
    expect(await kept(page)).toBe('[{},{}]');

    const link = await make(page);
    for (const secret of ['Asha', 'Vikram', link.split('.').at(-1)!]) expect(await kept(page)).not.toContain(secret);
    await page.goto(link);
    await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
    await noSidewaysScroll(page);
    await page.getByRole('button', { name: 'Delete link' }).click();
    await expect(page.getByRole('alert')).toContainText('expired or was deleted');
    expect(rows.size).toBe(0);
    expect(await kept(page)).toBe('[{},{}]');
  });

  test('the same two people again get a new report and a new link', async ({ page }) => {
    const { rows } = await server(page);
    const first = await make(page);
    await page.getByRole('button', { name: 'Edit details' }).click();
    await submit(page);
    await expect(score(page)).toBeVisible();
    await expect(page.getByRole('list', { name: 'Your links' })).toHaveCount(0);
    const second = await make(page);
    expect(second).not.toBe(first);
    expect(rows.size).toBe(2);
  });

  test('made by an earlier version can still be deleted, without its name or key', async ({ page }) => {
    const { rows } = await server(page);
    const link = await make(page);
    await page.evaluate((key) => {
      const [t] = JSON.parse(localStorage.getItem('kundli-kyun:links:2')!);
      localStorage.clear();
      localStorage.setItem('kundli-kyun:links:1', JSON.stringify([{ ...t, key, names: ['Asha', 'Vikram'] }]));
    }, link.split('.').at(-1)!);
    await page.goto('/');
    for (const secret of ['Asha', link.split('.').at(-1)!]) expect(await kept(page)).not.toContain(secret);
    await page.goto(link);
    await page.getByRole('button', { name: 'Delete link' }).click();
    await expect.poll(() => rows.size).toBe(0);
  });

  test('explains a link that is cut short or changed', async ({ page }) => {
    await server(page);
    const link = await make(page);
    for (const bad of ['/s', link.slice(0, -5), link.slice(0, -5) + 'AAAAA']) {
      await page.goto('/');
      await page.goto(bad);
      await expect(page.getByRole('alert')).toContainText('This link is not complete');
    }
  });

  test('says so if it cannot be made', async ({ page }) => {
    await page.route('**/api/share', (route) => route.fulfill({ status: 503, json: {} }));
    await page.goto('/match');
    await fill(page, 'Bride', BRIDE);
    await fill(page, 'Groom', GROOM);
    await submit(page);
    await page.getByRole('button', { name: 'Make a link' }).click();
    await expect(page.getByText('The link could not be made.')).toBeVisible();
  });
});

test.describe('one kundli', () => {
  test.use({ timezoneId: 'America/Los_Angeles' }); // Where 07:25 in Jaipur is still the day before.
  async function mine(page: Page, d: { date?: string; time?: string | null } = {}) {
    await page.goto('/');
    await page.getByRole('link', { name: 'See one kundli' }).click();
    const p = page.getByRole('group', { name: 'Birth details' });
    await p.getByLabel('Name', { exact: true }).fill('Asha');
    await p.getByLabel('Birth date').fill(d.date ?? BRIDE.date);
    if (d.time === null) await p.getByLabel('Birth time not known').check();
    else await p.getByLabel('Birth time', { exact: true }).fill(BRIDE.time);
    await p.getByLabel('Birth place').fill('Jaipur');
    await page.getByRole('option', { name: 'Jaipur' }).first().click();
    await noSidewaysScroll(page);
    await page.getByRole('button', { name: 'See the kundli' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asha');
  }

  test('shows the chart, themes, Mangal and every period', async ({ page }) => {
    await mine(page);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    const glance = page.locator('.glance');
    for (const words of ['Pisces', 'Sagittarius', 'Purva Ashadha', 'until']) await expect(glance).toContainText(words);
    await expect(page.getByText('alpha high').first()).toBeVisible();
    await expect(page.getByText(/^Asha is (not )?Manglik/)).toBeVisible();
    await expect(page.locator('.all-periods > details')).toHaveCount(9);
    await expect(page.locator('.all-periods summary').first()).toContainText('Mar 14, 1996 to');
    await expect(page.locator('.all-periods > details > summary em')).toHaveCount(1);
    await noSidewaysScroll(page);
    await page.getByRole('button', { name: 'Edit details' }).click();
    await expect(page.getByLabel('Birth place')).toHaveValue('Jaipur, Rajasthan, India');
    await page.goBack();
    await expect(glance).toBeVisible();
    expect(await kept(page)).toBe('[{},{}]');
    await page.reload();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('');
  });

  test('with no birth time says what is missing', async ({ page }) => {
    await mine(page, { time: null });
    await expect(page.getByText('Needs a birth time', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('these dates can be several years out')).toBeVisible();
  });

  test('of a child leaves out marriage and the link', async ({ page }) => {
    await mine(page, { date: `${new Date().getFullYear() - 10}-01-01` });
    await expect(page.getByRole('heading', { name: 'Birth charts' })).toBeVisible();
    for (const name of ['Mangal dosha', 'Match with someone', 'Share a private link']) await expect(page.getByRole('heading', { name })).toHaveCount(0);
  });

  test('carries over to a match, on either side', async ({ page }) => {
    for (const [link, role, other] of [['Match as the groom', 'Groom', 'Bride'], ['Match as the bride', 'Bride', 'Groom']] as const) {
      await mine(page);
      await page.getByRole('link', { name: link }).click();
      await expect(person(page, role).getByLabel('Name', { exact: true })).toHaveValue('Asha');
      await expect(person(page, role).getByLabel('Birth place')).toHaveValue('Jaipur, Rajasthan, India');
      await expect(person(page, other).getByLabel('Name', { exact: true })).toHaveValue('');
      expect(new URL(page.url()).search).toBe('');
      expect(await kept(page)).toBe('[{},{}]');
    }
    await fill(page, 'Groom', GROOM);
    await submit(page);
    await expect(score(page)).toHaveAccessibleName(/^24\.5 out of 36/);
  });

  test('its link shows the highlights and nothing about the birth', async ({ page, browser }) => {
    const { rows, sent } = await server(page);
    await mine(page);
    await page.getByRole('button', { name: 'Make a link' }).click();
    await expect(page.getByText('The link is ready.')).toBeVisible();
    const link = (await page.getByRole('list', { name: 'Your links' }).getByRole('link').getAttribute('href'))!;
    for (const s of sent) for (const secret of [link.split('.').at(-1)!, 'Asha', '1996-03-14', 'Jaipur']) expect(s).not.toContain(secret);
    const other = await (await browser.newContext()).newPage();
    await other.route('**/api/rules', (route) => route.fulfill({ json: RULES }));
    await server(other, rows);
    await other.goto(link);
    await expect(other.getByRole('heading', { level: 1 })).toHaveText('Asha');
    await expect(other.getByText('Sagittarius')).toBeVisible();
    await expect(other.getByText('alpha high')).toBeVisible();
    await noSidewaysScroll(other);
    expect(await other.locator('body').innerText()).not.toMatch(/1996|Jaipur|Pisces|Ashadha|Manglik|until/);
    await other.context().close();
    await page.goto(link);
    await page.getByRole('button', { name: 'Delete link' }).click();
    await expect.poll(() => rows.size).toBe(0);
  });

  test('its PDF has only the highlights unless the full kundli is asked for', async ({ page }) => {
    await mine(page);
    const short = await download(page);
    expect(short.name).toBe('Kundli - Asha.pdf');
    for (const words of ['Asha', 'Sagittarius', 'alpha high']) expect(short.text).toContain(words);
    expect(short.text).not.toMatch(/1996|07:25|Jaipur|26\.91|Pisces|Ashadha|Navamsa|Manglik|Mercury/);
    await page.getByLabel('Make the full kundli').check();
    const full = await download(page);
    for (const words of ['14 March 1996', '07:25', 'Jaipur', 'Pisces ascendant', 'Navamsa', 'Mangal dosha', '(now)', 'The Moon is in Sagittarius']) expect(full.text).toContain(words);
  });
});
