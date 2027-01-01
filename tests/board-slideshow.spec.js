const {test,expect}=require('@playwright/test');
const {createServer}=require('../board-server');
const {enterBoard}=require('./helpers/enter-board');
let server,base;
test.beforeAll(async()=>{
  server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  base='http://127.0.0.1:'+server.address().port;
});
test.afterAll(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
test('header uses only selected full-frame photos and yields to sealed capsules',async({page})=>{
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('f_couple_photo_ids',JSON.stringify(['a','b'])));
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  await enterBoard(page);
  await page.evaluate(()=>{
    window.gphotos=[{publicId:'a',cap:'Together A'},{publicId:'b',cap:'Together B'},{publicId:'c',cap:'Other'}];
    window.loadGalleryImage=(img,id)=>{img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="gold"/></svg>');};
    window.dispatchEvent(new Event('couple-photos-updated'));
  });
  await expect(page.locator('#header-photo-show')).toBeVisible();
  await expect(page.locator('#header-photo')).toHaveCSS('object-fit','contain');
  await expect(page.locator('#header-photo')).toHaveAttribute('alt',/Together [AB]/);
  await page.getByRole('button',{name:'Next photo'}).click();
  await expect(page.locator('#header-photo')).toHaveAttribute('alt',/Together [AB]/);
  await page.evaluate(()=>localStorage.setItem('f_open_later',JSON.stringify([
    {id:'future',title:'Future capsule',unlockAt:'2099-01-01T00:00:00Z'}
  ])));
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('#open-later-teaser')).toBeVisible();
  await expect(page.locator('#header-photo-show')).toBeHidden();
  await expect(page.locator('#ol-teaser-countdown')).toBeVisible();
});
