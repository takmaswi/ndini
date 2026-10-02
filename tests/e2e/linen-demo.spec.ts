import { expect, test } from "@playwright/test";

test("mobile visitor can enter early and operational care requests are blocked",async({page,request})=>{
  await page.setViewportSize({width:320,height:800});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Stay close to their everyday life."})).toBeVisible();
  const signup=page.getByRole("link",{name:"Create your free account"}).first();
  const cta=page.getByRole("link",{name:"Take the guided tour"}).first();
  for (const link of [signup,cta]) { const box=await link.boundingBox(); expect(box!.y+box!.height).toBeLessThan(650); }
  await expect(page.getByRole("banner").getByRole("link",{name:"Sign in"})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await cta.click();
  await expect(page).toHaveURL(/\/demo$/);
  const response=await request.post("/api/companion/help",{data:{personId:"fake"}});
  expect(response.status()).toBe(403);
});

test("legacy entries lead to the account pages and all photographs load",async({page})=>{
  await page.goto("/login");
  await expect(page).toHaveURL(/\/signin$/);
  await page.goto("/home");
  await expect(page).toHaveURL(/\/signin$/);
  await page.goto("/companion");
  await expect(page).toHaveURL(/\/demo\/companion$/);
  await page.goto("/");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect.poll(async()=>page.locator("img").evaluateAll(images=>images.every(image=>image instanceof HTMLImageElement && image.complete && image.naturalWidth>0))).toBe(true);
});

test("a family approval and completed visit reach David's Companion",async({page})=>{
  await page.goto("/demo");
  await page.getByRole("button",{name:"Mark visit complete",exact:true}).click();
  await page.getByRole("link",{name:"Memories",exact:true}).click();
  await page.getByRole("button",{name:"Approve for Companion",exact:true}).click();
  await page.getByRole("link",{name:"Open Companion",exact:true}).last().click();
  await page.getByRole("button",{name:"My life",exact:true}).click();
  await expect(page.getByRole("heading",{name:"An afternoon in the garden"})).toBeVisible();
  await expect.poll(()=>page.locator("img").evaluateAll(images=>images.every(image=>image instanceof HTMLImageElement && image.complete && image.naturalWidth>0))).toBe(true);
  await page.getByRole("button",{name:"Home",exact:true}).click();
  await page.getByRole("button",{name:"Today",exact:true}).click();
  await expect(page.getByText("Your family marked Tendai's visit as complete in this demo.")).toBeVisible();
});

test("restricted browser storage is disclosed in both views",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,"sessionStorage",{value:{getItem(){throw new Error("Blocked");},setItem(){throw new Error("Blocked");}},configurable:true});
  });
  await page.goto("/demo");
  await expect(page.getByRole("alert").filter({hasText:"This browser cannot keep demo changes"})).toContainText("This browser cannot keep demo changes after a reload.");
  await page.getByRole("link",{name:"Open Companion",exact:true}).click();
  await expect(page.getByRole("alert").filter({hasText:"This browser cannot keep demo changes"})).toContainText("This browser cannot keep demo changes after a reload.");
});

test("sample instrumental plays and stops when navigating home",async({page})=>{
  await page.goto("/demo/companion");
  await page.getByRole("button",{name:"My music",exact:true}).click();
  const audio=page.locator("audio");
  await expect.poll(()=>audio.evaluate(el=>(el as HTMLAudioElement).readyState)).toBeGreaterThanOrEqual(2);
  await audio.click({position:{x:30,y:32}});
  await expect.poll(()=>audio.evaluate(el=>(el as HTMLAudioElement).currentTime)).toBeGreaterThan(0);
  await page.getByRole("button",{name:"Home",exact:true}).click();
  await expect(audio).toHaveCount(0);
});
