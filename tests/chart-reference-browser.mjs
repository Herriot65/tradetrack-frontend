import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {journal,rows,performance,expectedMonths} from './chart-reference-fixtures.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const focus=process.env.REVIEW_FOCUS_ONLY==='1';
const phase=process.env.CAPTURE_PHASE||'after',port=Number(process.env.REVIEW_PORT||4251),root=`artifacts/checkpoint-4-reference/${phase}`;
const server=await createServer({cacheDir:`/tmp/nexora-reference-${phase}`,define:{'import.meta.env.VITE_USE_MOCK':JSON.stringify('false')},server:{host:'127.0.0.1',port,strictPort:true}});await server.listen();
const browser=await chromium.launch({headless:true}),records=[],errors=[];
try{
 await mkdir(root,{recursive:true});
 for(const theme of ['dark','light']){
  const context=await browser.newContext({colorScheme:theme,hasTouch:true});
  await context.addInitScript(theme=>{localStorage.setItem('access','reference-test');if(!localStorage.getItem('nexora_language'))localStorage.setItem('nexora_language','en-US');localStorage.setItem('nexora-theme',theme);},theme);
  await context.route(url=>url.pathname.startsWith('/api/'),route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({json:path==='/api/auth/me/'?{id:1,email:'reference@example.test',timezone:'UTC'}:path==='/api/journals/'?[journal]:path==='/api/journals/1/'?journal:path==='/api/dashboard/summary/'||path==='/api/analytics/performance/'?performance:path.endsWith('/trades/')?{results:rows,count:96,next:null,previous:null}:[]});});
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.clock.install({time:new Date('2026-12-31T12:00:00Z')});
  for(const width of (focus?[390,1440]:[320,390,768,1440]))for(const scope of (focus?['1']:['1','all']))for(const route of (focus?['dashboard']:['dashboard','analytics'])){
   await page.setViewportSize({width,height:900});await page.goto(`http://127.0.0.1:${port}/${route}?journal=${scope}`);
   await page.getByText(scope==='all'?'Normalized R performance':route==='dashboard'?'Equity curve':'Equity and drawdown',{exact:true}).waitFor();
   await page.clock.runFor(1600);await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const key=`${scope==='all'?'global':'individual'}-${route}-${theme}-${width}`;
   if(phase==='after'){
    const card=page.locator('section.nx-monthly-performance');await card.waitFor();
    const bars=await card.locator('rect[data-value]').evaluateAll(nodes=>nodes.map(node=>Number(node.dataset.value)));
    assert.deepEqual(bars,expectedMonths,`${key}: bars use existing source aggregates exactly`);
    const zeroY=await card.locator('line:not([stroke-dasharray])').evaluate(node=>Number(node.getAttribute('y1')));
    const geometry=await card.locator('rect[data-value]').evaluateAll(nodes=>nodes.map(node=>({v:Number(node.dataset.value),y:Number(node.getAttribute('y')),h:Number(node.getAttribute('height'))})));
    for(const bar of geometry){if(bar.v>0)assert.ok(bar.y<zeroY&&Math.abs(bar.y+bar.h-zeroY)<.01);else if(bar.v<0)assert.equal(bar.y,zeroY);}
    await card.screenshot({path:`${root}/${key}-monthly.png`});
   }
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:`${root}/${key}.png`,fullPage:true});
   if(phase==='after'||focus)await page.locator('.nx-overview-grid,.analytics-performance-pair,.nx-global-performance-pair').first().screenshot({path:`${root}/${key}-pair.png`});
   records.push({key,values:await page.locator('.analytics-kpi-value,#main-content table,#main-content dl').allTextContents()});
  }
  if(phase==='after'&&!focus){
   const bar=page.locator('section.nx-monthly-performance rect[data-value="-3.2"]');await bar.scrollIntoViewIfNeeded();const b=await bar.boundingBox();await page.touchscreen.tap(b.x+b.width/2,b.y+Math.max(1,b.height/2));
   await page.locator('section.nx-monthly-performance').getByText(/−3.20R/).waitFor();
   await page.goto(`http://127.0.0.1:${port}/dashboard?journal=1`);
   await page.getByRole('group',{name:'Dashboard display unit',exact:true}).getByRole('button',{name:'$',exact:true}).click();
   const money=page.locator('section.nx-monthly-performance');
   await money.locator('rect[data-value="240"]').waitFor();
   assert.deepEqual(await money.locator('rect[data-value]').evaluateAll(nodes=>nodes.map(node=>Number(node.dataset.value))),expectedMonths.map(value=>Math.round(value*100)));
   await money.getByRole('button',{name:/Mar 2026: USD −320/}).focus();
   await money.getByText(/USD −320/).waitFor();
   await page.evaluate(()=>localStorage.setItem('nexora_language','fr-FR'));await page.reload();
   await page.getByRole('heading',{name:'Performance mensuelle',exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);await writeFile(`${root}/${focus?"focus-manifest":"manifest"}.json`,JSON.stringify({records,errors,expectedMonths},null,2));console.log(`PASS ${phase}: ${records.length} scope/page/theme/width views; ${phase==='after'?'exact monthly R/money values, sign geometry, touch inspection, French labels; ':''}no overflow/runtime errors.`);
}finally{await browser.close();await server.close();}
