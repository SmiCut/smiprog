import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:engine===chromium ? 1360 : 390,height:890}});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https?:/,r=>r.abort());
    await page.goto(new URL('./index.html',import.meta.url).href);
    const el = id => page.locator('#spg-'+id);
    const select = async profile => {
      await el('thread-profile').selectOption(profile);
      await el('thread-size').selectOption({label:profile.toUpperCase()+' 1/8'});
    };
    async function check(available) {
      const program = await el('cnc-program').inputValue();
      assert.equal(await el('copy-cnc').isEnabled(),available,program);
      assert.equal(/G03|CP IPA/.test(program),available,program);
    }
    await page.locator('[data-spg-tab="main"]').click();
    await el('thread-length').fill('10');
    await select('npsf');
    assert.equal(await el('thread-size').locator('option').count(),7);
    assert.equal(await el('diameter').inputValue(),'10.016');
    assert.ok(await el('pipe-tooth').isHidden());
    assert.equal(await el('pipe-cutter').count(),0);
    assert.equal(await el('pipe-setup').locator('input:visible').count(),0);
    await check(true);
    const original=await el('cnc-program').inputValue();
    assert.match(original,/I-2\.008\b/);
    assert.match(await page.locator('label[for="spg-diameter"]').innerText(),/Theoretical major diameter/);
    assert.doesNotMatch(await el('pipe-status').innerText(),/programming diameter/i);
    assert.match(await el('pipe-status').innerText(),/field 8/);
    await page.locator('#print-cnc').click();
    const preview = el('report-preview');
    assert.match(await preview.innerText(), /Theoretical major diameter/i);
    assert.match(await preview.innerText(), /10[.,]016/);
    assert.match(await preview.innerText(), /G03/);
    await preview.locator('[data-close]').click();
    await page.locator('.sj-trigger').click();
    await page.locator('.sj-dialog>button').nth(1).click();
    const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('.sj-primary').click()]);
    const job=JSON.parse(await fs.readFile(await dl.path(),'utf8'));
    assert.equal(job.milling.diameter,'10.287');
    assert.equal(job.milling.size,'NPSF 1/8');
    assert.equal(Number(job.milling.markedDiameter.replace(',','.')),6);
    async function reopen(payload) {
      await page.locator('.sj-trigger').click();
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('.sj-dialog>button').first().click()]);
      await chooser.setFiles({name:'review.smiprog',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
      await page.locator('.sj-primary').click();
    }
    await reopen(job);
    assert.equal(await el('diameter').inputValue(),'10.016');
    await check(true);
    assert.equal(await el('cnc-program').inputValue(),original);
    for (const diameter of ['9.422','10.016']) {
      await reopen({...job,milling:{...job.milling,diameter}});
      assert.equal(await el('diameter').inputValue(),'10.016');
      assert.equal(await el('cnc-program').inputValue(),original);
    }
    await el('marked-diameter').fill('5,98');
    await check(true);
    assert.match(await el('cnc-program').inputValue(),/I-2\.018\b/);
    await el('marked-diameter').fill('6.1');
    await check(false);
    await el('marked-diameter').fill('');
    await check(false);
    await el('reset-diameter').click();
    assert.equal(await el('cnc-program').inputValue(),original);
    await reopen({...job,milling:{...job.milling,diameter:'42.164',size:'NPSF 1 1/4',pitch:'11.5'}});
    assert.equal(await el('thread-size').inputValue(),'');
    await check(false);
    await page.reload();
    await page.locator('[data-spg-tab="main"]').click();
    for (const id of ['bspt','npt','nptf']) {
      await el('thread-length').fill('7');
      await select(id);
      await check(false);
      const atPlane = {bspt:'9.728',npt:'10.242',nptf:'10.083'}[id];
      assert.equal(await el('diameter').inputValue(),atPlane);
      assert.equal(await el('pipe-cutter').count(),0);
      await el('pipe-tooth').fill('8');
      await check(true);
      const status=await el('pipe-status').innerText();
      assert.match(status,/Programming diameter at the reference tooth/);
      const before=await el('cnc-program').inputValue();
      await el('thread-length').fill('9');
      await check(true);
      assert.notEqual(await el('cnc-program').inputValue(),before);
      assert.equal(await el('diameter').inputValue(),atPlane);
      assert.notEqual(await el('pipe-status').innerText(),status);
      await el('pipe-gauge').fill('');
      await check(false);
      assert.ok(await el('pipe-setup').evaluate(e=>e.getBoundingClientRect().right <= window.innerWidth+1));
    }
    await page.locator('[data-spg-tab="compare"]').click();
    await el('compare-thread-profile').selectOption('npsf');
    assert.ok(await el('compare-pipe').isVisible());
    assert.equal(await el('compare-diameter').inputValue(),'13.348');
    assert.match(await el('compare-pipe').innerText(),/Estimated/);
    await el('compare-thread-profile').selectOption('g');
    assert.ok(await el('compare-pipe').isHidden());
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'pipe UI, CNC guard, print, v1 jobs and Compare passed');
  } finally { await browser.close(); }
}
