import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const en = JSON.parse(await fs.readFile(new URL('./i18n/en.json', import.meta.url),'utf8'));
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
    const checkLabel = async id => {
      const label = page.locator('label[for="spg-'+id+'"] [data-i18n]');
      assert.equal(await label.textContent(), 'Thread diameter (mm)');
    };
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
    assert.equal(await el('thread-length').inputValue(),'10');
    assert.equal(await el('compare-thread-length').inputValue(),'10');
    await select('npt');
    assert.equal(await el('tool').locator('option:checked').textContent(),'XB0606C10_27NPT_AC');
    await el('thread-length').fill('12');
    await check(false);
    const warning=await el('note-message').innerText();
    assert.match(await el('cnc-program').inputValue(),/Max. thread length 10.82 mm/);
    assert.match(warning,/12 mm.*NPT 1\/8.*10\.82 mm.*2\.$/);
    assert.equal(await el('tool').locator('option:checked').textContent(),'Max. thread length 10.82 mm');
    await page.locator('[data-spg-tab="compare"]').click();
    assert.equal(await el('compare-thread-length').inputValue(),'12');
    assert.equal(await el('compare-summary').innerText(),warning);
    await el('compare-thread-length').fill('10.82');
    assert.equal(await el('compare-tool-b').locator('option:checked').textContent(),'XB0606F10_27NPT_AC');
    assert.doesNotMatch(await el('compare-summary').innerText(),/too long/);
    await page.locator('[data-spg-tab="main"]').click();
    assert.equal(await el('thread-length').inputValue(),'12');
    await select('npsf');
    await check(true);
    await el('thread-length').fill('12.701');
    await check(false);
    assert.match(await el('note-message').innerText(),/12\.701 mm.*NPSF 1\/8.*12\.70 mm.*1\.$/);
    await el('thread-length').fill('12.70');
    await check(true);
    assert.equal(await el('thread-length').getAttribute('aria-invalid'),null);
    // Return to the default setup for the original job export cases.
    await page.reload();
    await page.locator('[data-spg-tab="main"]').click();
    await select('npsf');
    assert.equal(await el('thread-size').locator('option').count(),7);
    assert.equal(await el('diameter').inputValue(),'10.016');
    assert.ok(await el('pipe-tooth').isHidden());
    assert.equal(await el('pipe-cutter').count(),0);
    assert.equal(await el('pipe-setup').locator('input:visible').count(),0);
    await check(true);
    const original=await el('cnc-program').inputValue();
    assert.match(original,/I-2\.008\b/);
    await checkLabel('diameter');
    assert.equal(await el('marked-diameter-help').textContent(), en['tool.markedHelp']);
    assert.doesNotMatch(await el('pipe-status').innerText(),/programming diameter/i);
    assert.match(await el('pipe-status').innerText(),/field 8/);
    await page.locator('#print-cnc').click();
    const preview = el('report-preview');
    assert.match(await preview.innerText(), /Thread diameter/i);
    assert.match(await preview.innerText(), /laser marking/i);
    assert.match(await preview.innerText(), /10[.,]016/);
    assert.match(await preview.innerText(), /G03/);
    await preview.locator('[data-close]').click();
    async function saveJob() {
      await page.locator('.sj-trigger').click();
      await page.locator('.sj-dialog>button').nth(1).click();
      const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('.sj-primary').click()]);
      return JSON.parse(await fs.readFile(await dl.path(),'utf8'));
    }
    const job=await saveJob();
    assert.equal(job.milling.diameter,'10.287');
    assert.equal(job.milling.size,'NPSF 1/8');
    assert.equal(Number(job.milling.markedDiameter.replace(',','.')),6);
    async function reopen(payload,tapered=false) {
      await page.locator('.sj-trigger').click();
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('.sj-dialog>button').first().click()]);
      await chooser.setFiles({name:'review.smiprog',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
      await page.locator('.sj-primary').waitFor();
      const notice=await page.locator('.sj-dialog').innerText();
      if(tapered) {
        assert.ok(notice.includes(en['pipe.taperVerify']),notice);
        assert.ok(notice.includes(en['pipe.measure']),notice);
        assert.doesNotMatch(notice,/laser/i);
      }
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
    assert.match(await el('note-message').innerText(),/laser-marked/i);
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
    const taperJobs=[];
    for (const id of ['bspt','npt','nptf']) {
      await el('thread-length').fill('7');
      await select(id);
      await check(false);
      await checkLabel('diameter');
      assert.equal(await el('marked-diameter-help').textContent(),en['tool.taperHelp']);
      const catalogue=await el('marked-diameter').inputValue();
      assert.equal(Number(catalogue.replace(',','.')),6);
      await el('marked-diameter').fill('6.01');
      await check(false);
      const note = await el('note-message').innerText();
      assert.ok(note.includes(en['error.catalogueDiameter']),note);
      assert.doesNotMatch(note, /laser/i);
      await el('reset-diameter').click();
      assert.equal(await el('marked-diameter').inputValue(),catalogue);
      const atPlane = {bspt:'9.728',npt:'10.242',nptf:'10.083'}[id];
      assert.equal(await el('diameter').inputValue(),atPlane);
      assert.equal(await el('pipe-cutter').count(),0);
      await el('pipe-tooth').fill('8');
      await check(true);
      const status=await el('pipe-status').innerText();
      assert.match(status,/Programming diameter at the reference tooth/);
      assert.ok(status.includes(en['pipe.taperVerify']),status);
      assert.doesNotMatch(status,/laser/i);
      await page.locator('#print-cnc').click();
      const report = await preview.innerText();
      assert.match(report,/Thread diameter/i);
      assert.match(report,/catalogue diameter in field 8/i);
      assert.doesNotMatch(report,/laser/i);
      await preview.locator('[data-close]').click();
      const before=await el('cnc-program').inputValue();
      await el('marked-diameter').fill('5,98');
      await check(false);
      await el('pipe-tooth').fill('8');
      await check(true);
      const adjusted=await el('cnc-program').inputValue();
      assert.notEqual(adjusted,before);
      const saved=await saveJob();
      assert.equal(Number(saved.milling.markedDiameter.replace(',','.')),5.98);
      taperJobs.push({saved,adjusted});
      await el('reset-diameter').click();
      await el('pipe-tooth').fill('8');
      assert.equal(await el('cnc-program').inputValue(),before);
      await el('thread-length').fill('9');
      await check(true);
      assert.notEqual(await el('cnc-program').inputValue(),before);
      assert.equal(await el('diameter').inputValue(),atPlane);
      assert.notEqual(await el('pipe-status').innerText(),status);
      await el('pipe-gauge').fill('');
      await check(false);
      assert.ok(await el('pipe-setup').evaluate(e=>e.getBoundingClientRect().right <= window.innerWidth+1));
    }
    await select('npsf');
    assert.equal(await el('marked-diameter-help').textContent(),en['tool.markedHelp']);
    await page.locator('[data-spg-tab="compare"]').click();
    await el('compare-thread-profile').selectOption('npsf');
    await checkLabel('compare-diameter');
    assert.ok(await el('compare-pipe').isVisible());
    assert.equal(await el('compare-diameter').inputValue(),'13.348');
    assert.match(await el('compare-pipe').innerText(),/Estimated/);
    await el('compare-thread-profile').selectOption('g');
    assert.ok(await el('compare-pipe').isHidden());
    // Imported jobs pin the saved article, so exercise them separately
    // from automatic catalogue selection when switching profiles.
    for (const {saved,adjusted} of taperJobs) {
      await reopen({...saved,operation:job.milling},true);
      assert.equal(await el('pipe-tooth').inputValue(),'');
      await check(false);
      await el('pipe-tooth').fill('8');
      assert.equal(await el('cnc-program').inputValue(),adjusted);
    }
    await reopen({...job, initialized:true, milling:{...job.milling,length:'16'},
      operation:{...job.operation,length:'17'}});
    assert.equal(await el('thread-length').inputValue(),'16');
    assert.equal(await el('compare-thread-length').inputValue(),'17');
    assert.match(await el('note-message').innerText(),/16 mm.*12\.70 mm/);
    await check(false);
    await el('thread-length').fill('10');
    await check(true);
    await page.locator('.sj-trigger').click();
    await page.locator('.sj-dialog>button').filter({hasText:en['jobs.new']}).click();
    await page.locator('.sj-primary').click();
    assert.equal(await el('thread-length').inputValue(),'10');
    assert.equal(await el('compare-thread-length').inputValue(),'10');
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'pipe UI, CNC guard, print, v1 jobs and Compare passed');
  } finally { await browser.close(); }
}
