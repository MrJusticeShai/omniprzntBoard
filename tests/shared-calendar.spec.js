const {enterBoard} = require('./helpers/enter-board');
const {test,expect}=require('@playwright/test');
const {createServer}=require('../board-server');
let server,base;
test.beforeAll(async()=>{
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.afterAll(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
test('calendar lists events and keeps edits and new plans local',async({page})=>{
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/index.html?focus=calendar',{waitUntil:'domcontentloaded'});
  await enterBoard(page);
  const calendar=page.locator('#calendar-app');
  await expect(page.locator('#shared-calendar')).toHaveJSProperty('open',true);
  await calendar.getByRole('button',{name:'List',exact:true}).click();
  await expect(calendar.getByText('16 Nov 2026', {exact:false}).first()).toBeVisible();
  await calendar.getByRole('button',{name:'＋ Add event'}).click();
  await calendar.locator('[name="title"]').fill('A new local plan');
  await calendar.locator('[name="date"]').fill('2027-01-05');
  await calendar.getByRole('button',{name:'Save locally'}).click();
  await expect(calendar.locator('[data-kind="plan"]').filter({hasText:'A new local plan'})).toBeVisible();
  const first=calendar.locator('.cal-event').filter({has:page.getByRole('heading',{name:/First date|Our first date/i})}).first();
  await first.getByRole('button',{name:'Edit'}).click();
  await calendar.locator('input[name="description"]').fill('Edited description');
  await page.evaluate(()=>{window.applySharedCalendarSnapshot(null);window.applySharedCalendarSnapshot(null);});
  await expect(calendar.locator('input[name="description"]')).toHaveValue('Edited description');
  await calendar.getByRole('button',{name:'Save locally'}).click();
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(calendar.getByText('Edited description')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('f_calendar'))).toBeNull();
  await calendar.getByRole('button',{name:'Milestones & wishes'}).click();
  await expect(calendar.locator('.cal-event[data-kind="plan"]')).toHaveCount(0);
});
test('calendar link opens from mobile preview',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/home-preview.html',{waitUntil:'domcontentloaded'});
  await page.getByRole('link',{name:'Open calendar'}).click();
  await page.waitForURL('**/index.html?focus=calendar');
  await enterBoard(page);
  await expect(page.locator('#shared-calendar')).toHaveJSProperty('open',true);
  await expect(page.locator('#calendar-app .cal-days')).toBeVisible();
});
test('sharing requires explicit action and checks for concurrent changes',async({page})=>{
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/index.html?focus=calendar',{waitUntil:'domcontentloaded'});
  await enterBoard(page);
  await page.evaluate(()=>{
    window.fakeCalendar=null;
    window.db={
      collection:()=>({doc:()=>({})}),
      runTransaction:async fn=>fn({
        get:async()=>({exists:true,data:()=>({f_calendar:window.fakeCalendar})}),
        set:(_ref,data)=>{window.fakeCalendar=data.f_calendar;}
      })
    };
    window.applySharedCalendarSnapshot(null);
  });
  const share=page.getByRole('button',{name:'Share calendar'});
  page.once('dialog',d=>d.accept());
  await share.click();
  await expect(page.getByRole('status')).toHaveText('Calendar shared with the board.');
  expect(await page.evaluate(()=>window.fakeCalendar.length)).toBeGreaterThan(0);
  await page.evaluate(()=>{window.fakeCalendar=[{id:'other'}];});
  page.once('dialog',d=>d.accept());
  await share.click();
  await expect(page.getByRole('status')).toContainText('shared calendar changed');
});
