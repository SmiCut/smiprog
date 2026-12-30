import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const en = JSON.parse(await fs.readFile(new URL('./i18n/en.json', import.meta.url),'utf8'));
const taperNotice = en['pipe.taperDiameter'] + ' ' + en['pipe.gauge'];
const obsoleteInstructions = /tip to last full tooth|gauge plane depth|programming diameter at the reference tooth|re-enter these values/i;

// The second and fifth G03 blocks start and end the helical turn on +X.
// Read their incremental X moves to check the actual posted radii, not just
// the nominal diameter shown in the app.
function checkNptTurn(program, left) {
  const arcs=program.split('\n').filter(line=>/^G03 /.test(line));
  assert.equal(arcs.length,6,program);
  const axis=(line,key)=>Number(line.split(' ').find(word=>word.startsWith(key)).slice(1));
  assert.deepEqual([-axis(arcs[1],'X'),axis(arcs[4],'X')],
    left ? [2.150,2.122] : [2.122,2.150],program);
  assert.ok(arcs.every(line=>Math.sign(axis(line,'Z'))===(left ? -1 : 1)),program);
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:engine===chromium ? 1360 : 390,height:890}});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route(/^https?:/,r=>r.abort());
    await page.addInitScript(()=>{
      Object.defineProperty(navigator,'clipboard',{configurable:true,
        value:{writeText:async text=>{window.copiedText=text;}}});
    });
    await page.goto(new URL('./index.html',import.meta.url).href);
    const el = id => page.locator('#spg-'+id);
    async function copy(id) {
      await page.evaluate(()=>{window.copiedText=null;});
      await el(id).click();
      const text=await page.evaluate(()=>window.copiedText);
      assert.ok(text,id);
      assert.doesNotMatch(text,obsoleteInstructions);
      return text;
    }
    const checkLabel = async id => {
      const label = page.locator('label[for="spg-'+id+'"] [data-i18n]');
      assert.equal(await label.textContent(), 'Thread diameter (mm)');
    };
    const select = async profile => {
      await el('thread-profile').selectOption(profile);
      await el('thread-size').selectOption({label:profile.toUpperCase()+' 1/8'});
    };
    async function checkPipeHelp() {
      assert.ok(await el('pipe-setup').isHidden());
      assert.equal(await el('pipe-status').textContent(),'');
      const tip=el('cnc-disclaimer');
      assert.ok(await tip.isHidden());
      await page.locator('[aria-controls="spg-cnc-disclaimer"]').click();
      assert.ok(await tip.isVisible());
      assert.equal(await tip.innerText(),en['cnc.disclaimer']+' '+en['pipe.gauge']);
      assert.ok(await tip.evaluate(e=>e.getBoundingClientRect().right <= window.innerWidth+1));
      await page.keyboard.press('Escape');
      assert.ok(await tip.isHidden());
    }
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
    await check(true);
    assert.equal(await el('diameter').inputValue(),'10.242');
    await el('override-radial-passes').fill('1');
    const right=await el('cnc-program').inputValue();
    checkNptTurn(right,false);
    await el('thread-hand').selectOption('left');
    const left=await el('cnc-program').inputValue();
    checkNptTurn(left,true);
    assert.ok((await copy('copy-cnc')).includes(left.trim()));
    await el('thread-hand').selectOption('right');
    assert.equal(await el('cnc-program').inputValue(),right);
    await el('override-radial-passes').fill('');
    await el('thread-length').fill('12');
    await check(false);
    const warning=await el('note-message').innerText();
    assert.match(await el('cnc-program').inputValue(),/Max. thread length 10.82 mm/);
    assert.match(warning,/12 mm.*NPT 1\/8.*10\.82 mm.*2\.$/);
    assert.equal(await el('tool').locator('option:checked').textContent(),'Max. thread length 10.82 mm');
    await page.locator('[data-spg-tab="compare"]').click();
    assert.equal(await el('compare-thread-length').inputValue(),'12');
    assert.equal(await el('compare-summary').innerText(),warning);
    assert.ok(!(await el('compare-panel').innerText()).includes(en['pipe.estimate']));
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
    assert.equal(await el('diameter').isEditable(),false);
    assert.equal(await el('pitch').isEditable(),false);
    for (const id of ['pipe-cutter','pipe-tooth','pipe-gauge']) assert.equal(await el(id).count(),0);
    assert.equal(await el('pipe-setup').locator('input').count(),0);
    await check(true);
    const original=await el('cnc-program').inputValue();
    assert.match(original,/I-2\.008\b/);
    await checkLabel('diameter');
    assert.equal(await el('marked-diameter-help').textContent(), en['tool.markedHelp']);
    await checkPipeHelp();
    assert.ok((await copy('copy-cutting-data')).includes(en['pipe.verify']));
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
    assert.ok(!Object.hasOwn(job.milling,'programDiameter'));
    assert.equal(job.milling.size,'NPSF 1/8');
    assert.equal(Number(job.milling.markedDiameter.replace(',','.')),6);
    async function reopen(payload,tapered=false) {
      await page.locator('.sj-trigger').click();
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.locator('.sj-dialog>button').first().click()]);
      await chooser.setFiles({name:'review.smiprog',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
      await page.locator('.sj-primary').waitFor();
      const notice=await page.locator('.sj-dialog').innerText();
      if(tapered) {
        assert.ok(notice.includes(taperNotice),notice);
        assert.doesNotMatch(notice,obsoleteInstructions);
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
      // Pin the pass count to isolate the effect of changing length.
      await el('override-radial-passes').fill('1');
      await select(id);
      await check(true);
      await checkLabel('diameter');
      assert.ok(await el('diameter').isEditable());
      assert.equal(await el('pitch').isEditable(),false);
      assert.equal(await el('pipe-setup').locator('input').count(),0);
      const standard = {bspt:'9.728',npt:'10.242',nptf:'10.083'}[id];
      const size = id.toUpperCase()+' 1/8';
      assert.equal(await el('diameter').inputValue(),standard);
      for (const invalid of ['','0','5.9','6.5']) {
        await el('diameter').fill(invalid);
        await check(false);
      }
      await el('diameter').fill(standard);
      await check(true);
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
      await check(true);
      await checkPipeHelp();
      const before=await el('cnc-program').inputValue();
      const saved=await saveJob();
      assert.equal(saved.milling.size,size);
      assert.equal(saved.milling.diameter,id==='bspt'?'9.728':'10.287');
      assert.ok(!Object.hasOwn(saved.milling,'programDiameter'));
      const manual=(Number(standard)-0.04).toFixed(3);
      await el('diameter').fill(manual);
      await check(true);
      assert.equal(await el('thread-size').locator('option:checked').textContent(),size);
      const edited=await el('cnc-program').inputValue();
      assert.notEqual(edited,before);
      const copied=await copy('copy-cutting-data');
      assert.ok(copied.replaceAll(',','.').includes(manual+' mm'),copied);
      assert.ok(copied.includes(taperNotice),copied);
      await page.locator('#print-cnc').click();
      const report = await preview.innerText();
      assert.match(report,/Thread diameter/i);
      assert.ok(report.toLowerCase().includes(taperNotice.toLowerCase()),report);
      assert.ok(report.replaceAll(',','.').includes(manual+' mm'),report);
      assert.doesNotMatch(report,obsoleteInstructions);
      assert.doesNotMatch(report,/laser/i);
      await preview.locator('[data-close]').click();
      await el('marked-diameter').fill('5,98');
      await check(true);
      const adjusted=await el('cnc-program').inputValue();
      assert.notEqual(adjusted,edited);
      const custom=await saveJob();
      assert.equal(custom.version,1);
      assert.equal(custom.milling.size,size);
      assert.equal(custom.milling.diameter,saved.milling.diameter);
      assert.equal(Number(custom.milling.programDiameter),Number(manual));
      assert.equal(Number(custom.milling.markedDiameter.replace(',','.')),5.98);
      taperJobs.push({saved,before,standard,custom,manual,adjusted});
      await el('reset-diameter').click();
      assert.equal(await el('cnc-program').inputValue(),edited);
      await el('thread-length').fill('9');
      await check(true);
      const deeper=await el('cnc-program').inputValue();
      assert.notEqual(deeper,edited);
      // Feed can change with cutting length. The orbit must not.
      const orbit=code=>code.replace(/ F[0-9]+$/gm,'').match(/^G03 .+$/gm);
      assert.deepEqual(orbit(deeper),orbit(edited));
      assert.equal(await el('diameter').inputValue(),manual);
      await el('thread-size').selectOption({label:id.toUpperCase()+' 1/4'});
      await el('thread-size').selectOption({label:size});
      assert.equal(await el('diameter').inputValue(),standard);
    }
    await select('npsf');
    await checkPipeHelp();
    await select('npt');
    await checkPipeHelp();
    assert.equal(await el('marked-diameter-help').textContent(),en['tool.taperHelp']);
    await select('npsf');
    await el('thread-profile').selectOption('m');
    assert.equal(await el('cnc-disclaimer').textContent(),en['cnc.disclaimer']);
    assert.ok(await el('pipe-setup').isHidden());
    await select('npsf');
    assert.equal(await el('marked-diameter-help').textContent(),en['tool.markedHelp']);
    await page.locator('[data-spg-tab="compare"]').click();
    await el('compare-thread-profile').selectOption('npsf');
    await checkLabel('compare-diameter');
    assert.equal(await el('compare-diameter').isEditable(),false);
    assert.equal(await el('compare-diameter').inputValue(),'13.348');
    assert.equal(await el('compare-pipe').count(),0);
    for (const profile of ['npsf','npt','nptf','bspt','g']) {
      await el('compare-thread-profile').selectOption(profile);
      assert.ok(!(await el('compare-panel').innerText()).includes(en['pipe.estimate']), profile);
    }
    // Imported jobs pin the saved article, so exercise them separately
    // from automatic catalogue selection when switching profiles.
    for (const {saved,before,standard,custom,manual,adjusted} of taperJobs) {
      await reopen({...custom,operation:job.milling},true);
      assert.equal(await el('diameter').inputValue(),manual);
      await check(true);
      assert.equal(await el('cnc-program').inputValue(),adjusted);
      await el('diameter').fill(standard);
      assert.ok(!Object.hasOwn((await saveJob()).milling,'programDiameter'));
      await reopen(saved,true);
      assert.equal(await el('diameter').inputValue(),standard);
      await check(true);
      assert.equal(await el('cnc-program').inputValue(),before);
    }
    // Milling and Compare can use different programming diameters for the
    // same nominal thread. The v1 key and the selected pitch stay unchanged.
    const npt=taperJobs.find(t=>t.saved.milling.threadProfile==='npt');
    await reopen(npt.custom,true);
    await page.locator('[data-spg-tab="compare"]').click();
    assert.ok(await el('compare-diameter').isEditable());
    assert.equal(await el('compare-pitch').isEditable(),false);
    assert.equal(await el('compare-diameter').inputValue(),npt.manual);
    await el('compare-diameter').fill('10.212');
    assert.equal(await el('compare-pitch').inputValue(),'27');
    assert.equal(await el('compare-thread-size').locator('option:checked').textContent(),'NPT 1/8');
    const comparison = await copy('copy-compare-results');
    assert.match(comparison,/10[.,]212 mm/);
    assert.ok(comparison.includes(en['pipe.estimate']));
    await page.locator('#print-compare').click();
    assert.ok((await preview.innerText()).toLowerCase().includes(en['pipe.estimate'].toLowerCase()));
    await preview.locator('[data-close]').click();
    const compared=await saveJob();
    assert.equal(compared.milling.programDiameter,npt.manual);
    for(const draft of [compared.operation,compared.a.milling,compared.b.milling]) {
      assert.equal(draft.diameter,'10.287');
      assert.equal(draft.programDiameter,'10.212');
    }
    await reopen(compared,true);
    assert.equal(await el('compare-diameter').inputValue(),'10.212');
    assert.equal(await el('diameter').inputValue(),npt.manual);
    await el('use-current-setup').click();
    assert.equal(await el('compare-diameter').inputValue(),npt.manual);
    await el('compare-thread-profile').selectOption('npsf');
    assert.equal(await el('compare-diameter').isEditable(),false);
    const reset=await saveJob();
    for(const draft of [reset.operation,reset.a.milling,reset.b.milling]) {
      assert.ok(!Object.hasOwn(draft,'programDiameter'));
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
