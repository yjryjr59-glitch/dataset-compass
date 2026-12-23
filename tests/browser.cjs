// Optional integration test for the unpacked, offline site. Requires Playwright.
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const entry = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
async function check(browser, width) {
  const page = await browser.newPage({viewport: {width, height: 900}, offline:true});
  page.setDefaultTimeout(4000);
  const faults = [];
  page.on("pageerror", error => faults.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") faults.push(msg.text()); });
  page.on("request", req => { if (!req.url().startsWith("file:")) faults.push(req.url()); });
  const loc = sel => page.locator(sel);
  const layout = async () => {
    const w = await loc("body").evaluate(el => el.scrollWidth);
    assert.ok(w <= width, "Overflow at " + width + "px");
  };
  const screen = async name => {
    if (process.argv[2]) {
      await page.screenshot({path: path.join(process.argv[2], name + "-" + width + ".png"),fullPage:true});
    }
  };
  await page.goto(entry);
  await loc("#question").waitFor();
  assert.equal(await loc("[data-table]").count(), 6);
  await screen("catalog");
  for (const lang of ["en","zh-CN"]) {
    if (lang !== "en") await loc("#language").click();
    assert.equal(await loc("html").getAttribute("lang"),lang);
    for (const [q, answer] of Object.entries({conversion:468,path:553,funnel:null,repeat:352,bike:275,bank:222,news:332})) {
      await loc("#question").selectOption(q);
      const match = loc("#results button[aria-pressed=true]");
      assert.equal(await match.getAttribute("data-table"),String(answer || 553));
      assert.equal(await loc("#results .yes").count(),answer ? 1 : 0);
      assert.equal(await loc("#detail .missing").count(),answer ? 0 : 1);
      assert.ok((await loc("#detail a").getAttribute("href")).startsWith("https://archive.ics.uci.edu/dataset/"));
      await layout();
    }
    await loc("#question").selectOption("funnel");
    if (lang === "zh-CN") await screen("blocked");
    await loc("#question").selectOption("conversion");
    if (width <= 720) {
      await loc("#mobile-list").selectOption("553");
    } else {
      await loc('[data-table="553"]').click();
    }
    assert.equal(await loc("#detail .missing").count(), 2);
    for (const [query, id] of Object.entries({y:222, order:553, "点击路径":553,
        "UCI # 468":468, Quantity:352, UnitPrice:352, "UCI:468":468})) {
      await loc("#search").fill(query);
      assert.equal(await loc("[data-table]").count(),1,query);
      assert.equal(await loc("[data-table]").getAttribute("data-table"),String(id));
    }
    await loc("#search").fill("购买");
    assert.equal(await loc("[data-table]").count(), 2);
    await loc("#search").fill("商品行为");
    assert.equal(await loc("[data-table]").count(),3);
    await loc("#search").fill("UCI #553");
    assert.equal(await loc("[data-table]").count(),1);
    await loc("[data-use='468']").click();
    assert.equal(await loc("#search").inputValue(),"");
    await loc("#search").fill("<no such field>");
    assert.equal(await loc("[data-table]").count(),0);
    await loc("#clear").click();
    await loc("#nav [data-view=audit]").click();
    assert.equal(await loc(".chart tbody tr").count(),11);
    assert.equal(await loc(".gained").count(),2);
    assert.deepEqual(await loc(".totals td").allTextContents(),["8/11","10/11","6/11","8/11","11","16"]);
    await layout();
    if (lang==="en") await screen("audit");
    await loc("#nav [data-view=failure]").click();
    for (const [index, size] of ["10,551","10,551","1,470"].entries()) {
      await loc('[data-follow="'+index+'"]').click();
      assert.equal(await loc(".observed strong").innerText(),size);
      assert.equal(await loc(".fail .warn").count(),index===1 ? 1 : 0);
      await layout();
      if (index===1 && lang==="en") await screen("filter");
    }
    await loc("#nav [data-view=find]").click();
    await layout();
  }
  assert.deepEqual(faults,[]);
  await page.close();
  console.log(width+"px passed in English and Chinese, offline");
}

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const width of [1280, 768, 390, 320]) await check(browser,width);
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
