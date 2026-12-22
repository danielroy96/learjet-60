// The dashboard's menus are Nuxt UI selects: a button that carries the value
// and a list in a portal. These helpers keep the browser checks as short as
// they were with native fields, and drive the menu as a reader would.
export async function pick(page,selector,value){
 const trigger=page.locator(selector)
 await trigger.scrollIntoViewIfNeeded()
 if(await trigger.evaluate(el=>el.value)===String(value))return
 await trigger.click()
 const option=page.locator('.replay-options [data-option="'+value+'"]')
 await option.click()
 await page.locator('.replay-options').waitFor({state:'hidden'})
}
export const valueOf=(page,selector)=>page.locator(selector).evaluate(el=>el.value)
export async function optionCount(page,selector){
 await page.click(selector)
 const options=page.locator('.replay-options [data-option]')
 await options.first().waitFor()
 const count=await options.count()
 await page.keyboard.press('Escape')
 await page.locator('.replay-options').waitFor({state:'hidden'})
 return count
}
