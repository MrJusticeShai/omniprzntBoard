async function enterBoard(page) {
  await page.waitForFunction(()=>document.readyState!=='loading');
  const name = page.getByLabel('Your name');
  if (await name.isVisible()) {
    await name.fill('Justice');
    await page.getByRole('button', {name:'Come in'}).click();
  }
}
module.exports = {enterBoard};
