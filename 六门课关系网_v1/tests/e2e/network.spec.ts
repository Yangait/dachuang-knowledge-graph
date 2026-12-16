import { test, expect, type Page } from '@playwright/test'
const runtimeErrors = new WeakMap<Page, string[]>()

async function settled(page: Page) {
  await expect(page.locator('#graph-status')).toHaveAttribute('data-loading', 'false')
  await expect(page.locator('.loading-overlay')).toHaveCount(0)
}
async function search(page: Page, value: string, id: string) {
  await page.locator('#search').fill(value)
  await page.locator(`#search-results [data-node="${id}"]`).click()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-selected', id)
  await settled(page)
}
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  runtimeErrors.set(page, errors)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  // An unexpected runtime failure fails the same test even if the UI appears usable.
})
test.afterEach(async ({ page }) => { expect(runtimeErrors.get(page), 'browser errors').toEqual([]) })

test('levels, relation filters and labels preserve graph counts', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  const status = page.locator('#graph-status')
  await expect(status).toHaveAttribute('data-nodes', '3023')
  await expect(status).toHaveAttribute('data-relations', '3210')
  await expect(status).toHaveText('')
  for (const [label, nodes] of [['课程', '26'], ['模块', '292'], ['知识点', '3023']]) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(status).toHaveAttribute('data-nodes', nodes!)
    await settled(page)
    await expect(status).toHaveAttribute('data-relations', '3210')
  }
  await page.locator('#cross-filter').click()
  await expect(status).toHaveAttribute('data-relations', '524')
  await page.locator('#cross-filter').click()
  await expect(status).toHaveAttribute('data-relations', '3210')
  await page.locator('#hierarchy-filter').click()
  await expect(status).toHaveAttribute('data-hierarchy', '0')
  await expect(page.locator('#hierarchy-filter')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('.relation-type .el-select__wrapper').click()
  await page.getByRole('option', { name: '转换', exact: true }).click()
  await expect(status).toHaveAttribute('data-relations', '95')
  await page.locator('#labels-filter').click()
  await expect(page.locator('#labels-filter')).toHaveAttribute('aria-pressed', 'true')
})

test('topic scope, alias search, local relations and direct links stay synchronized', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  await page.getByRole('tab', { name: '专题', exact: true }).click()
  const topic = page.locator('[data-theme-scope="compile_execute"]')
  await topic.click()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-relations', '92')
  await search(page, 'TLB', 'co.tlb')
  await expect(page.locator('#back-all')).toHaveCount(0)
  await expect(page).toHaveURL(/#node=co\.tlb$/)
  await expect(page.getByRole('tabpanel', { name: '关系详情' })).toContainText('TLB未命中不等于缺页异常')
  await page.getByRole('button', { name: '只看直接关系', exact: true }).click()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-mode', 'neighbors')
  await page.locator('#back-all').click()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-nodes', '3023')
  await page.goto('/#node=cp.abi')
  await settled(page)
  await expect(page.locator('#graph-status')).toHaveAttribute('data-selected', 'cp.abi')
  await expect(page.locator('[data-selected-node="cp.abi"]')).toBeVisible()
  await page.reload()
  await settled(page)
  await expect(page.locator('#graph-status')).toHaveAttribute('data-selected', 'cp.abi')
})

test('hierarchy collapse, rapid switching and panel resizing keep one renderer', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  const canvasCount = await page.locator('#graph canvas').count()
  expect(canvasCount).toBeGreaterThan(0)
  await search(page, '离散数学', 'course.dm')
  await page.locator('[data-expand="course.dm"]').click()
  await expect(page.locator('[data-expand="course.dm"]')).toHaveText('展开下级')
  await expect(page.locator('#graph-status')).not.toHaveAttribute('data-nodes', '3023')
  await page.locator('[data-expand="course.dm"]').click()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-nodes', '3023')
  // Dispatch rapid user commands without awaiting each layout completion.
  await page.getByRole('group', { name: '图谱展示层级' }).evaluate(nav => {
    const buttons = [...nav.querySelectorAll<HTMLButtonElement>('button')]
    for (let i = 0; i < 4; i++) for (const button of buttons) button.click()
  })
  await expect(page.getByRole('button', { name: '知识点', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await settled(page)
  const before = await page.locator('#graph').boundingBox()
  await page.locator('#panel-toggle').click()
  await expect(page.locator('#explorer')).toBeHidden()
  await expect.poll(async () => (await page.locator('#graph').boundingBox())!.width).toBeGreaterThan(before!.width)
  await page.locator('#panel-toggle').click()
  await expect(page.locator('#explorer')).toBeVisible()
  await expect(page.locator('#graph canvas')).toHaveCount(canvasCount)
})

test('theme, keyboard, PNG export and production static assets work', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  await page.keyboard.press('/')
  await expect(page.locator('#search')).toBeFocused()
  await page.locator('#search').fill('TLB')
  await page.locator('#search').dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  await expect(page.locator('#search-results')).toBeVisible()
  await expect(page.locator('#graph-status')).toHaveAttribute('data-selected', '')
  await page.locator('#search').press('Enter')
  await expect(page.locator('#graph-status')).toHaveAttribute('data-selected', 'co.tlb')
  await page.getByRole('button', { name: '切换到浅色' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: '使用说明' }).click()
  await expect(page.getByRole('dialog', { name: '如何读这张关系网' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect.poll(async () => page.locator('#graph').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(247, 249, 252)')
  await page.locator('#graph').focus()
  const zoom = await page.locator('#zoom-value').innerText()
  await page.keyboard.press('+')
  await expect(page.locator('#zoom-value')).not.toHaveText(zoom)
  const download = page.waitForEvent('download')
  await page.locator('#export').click()
  const image = await download
  expect(image.suggestedFilename()).toBe('知识关系图谱.png')
  expect(await image.failure()).toBeNull()
  const stream = await image.createReadStream()
  const parts: Buffer[] = []
  for await (const part of stream!) parts.push(Buffer.from(part))
  const png = Buffer.concat(parts)
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  expect(png.length).toBeGreaterThan(10_000)
  for (const file of ['/favicon.svg', '/关系资料明细.html']) {
    const response = await page.request.get(file)
    expect(response.status()).toBe(200)
  }
  await page.reload()
  await settled(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('390px mobile has no horizontal overflow and search returns to the graph', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await settled(page)
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  expect(await noOverflow()).toBe(true)
  await expect(page.locator('#explorer')).toBeHidden()
  await page.locator('#panel-toggle').click()
  await expect(page.locator('#explorer')).toBeVisible()
  await expect(page.locator('#explorer')).toBeFocused()
  await expect(page.locator('main')).toHaveAttribute('inert', '')
  expect(await noOverflow()).toBe(true)
  await search(page, 'TLB', 'co.tlb')
  await expect(page.locator('#explorer')).toBeHidden()
  await page.locator('#panel-toggle').click()
  await expect(page.locator('[data-selected-node="co.tlb"]')).toBeVisible()
  await page.locator('#panel-close').click()
  await expect(page.locator('#panel-toggle')).toBeFocused()
  expect(await noOverflow()).toBe(true)
})

test('supporting report and every local download resolve in the production build', async ({ page }) => {
  const response = await page.request.get('/data/knowledge-graph.json')
  expect(response.status()).toBe(200)
  const data = await response.json()
  expect(data.stats).toMatchObject({ knowledge_points: 2731, modules: 266, semantic_relations: 3210, cross_course_relations: 524 })
  await page.goto('/关系资料明细.html')
  const embedded = await page.locator('#graph-data').textContent()
  expect(JSON.parse(embedded!).stats).toEqual(data.stats)
  const files = [
    '/svg/00-六门课程关系总览.svg', '/svg/01-离散数学层级与关系.svg', '/svg/02-数字电子技术层级与关系.svg',
    '/svg/03-计算机组成原理层级与关系.svg', '/svg/04-C语言层级与关系.svg', '/svg/05-编译原理层级与关系.svg',
    '/svg/06-操作系统层级与关系.svg', '/svg/07-六门课程关系总图.svg', '/svg/08-全部知识点关系网.svg',
    '/六门课层级与关系.md', '/修订说明.md', '/data/validation.json',
  ]
  for (const file of files) {
    const asset = await page.request.get(file)
    expect(asset.status(), file).toBe(200)
    const body = await asset.text()
    expect(body, file).not.toContain('<div id="app">')
    if (file.endsWith('.svg')) expect(body).toContain('<svg')
    if (file.endsWith('.json')) expect(() => JSON.parse(body)).not.toThrow()
    expect(body.length).toBeGreaterThan(100)
  }
})

test('all audited topics include their support points and keep original network controls', async ({ page }) => {
  await page.goto('/')
  await settled(page)
  await page.getByRole('tab', { name: '专题', exact: true }).click()
  for (const [id, relations] of [['compile_execute', '92'], ['logic_hardware', '37'], ['memory', '50'], ['calls', '32'], ['concurrency', '42'], ['formal_compiler', '50']]) {
    await page.locator(`[data-theme-scope="${id}"]`).click()
    await settled(page)
    await expect(page.locator('#graph-status')).toHaveAttribute('data-relations', relations!)
    await expect(page.locator('#hierarchy-filter')).toBeVisible()
    await expect(page.locator('#labels-filter')).toBeVisible()
  }
  await page.locator('[data-theme-scope="compile_execute"]').click()
  await search(page, '布尔代数', 'dm.boolean_algebra')
  await expect(page.locator('#graph-status')).toHaveAttribute('data-relations', '92')
  await page.setViewportSize({ width: 390, height: 844 })
  await settled(page)
  await expect(page.locator('#graph-status')).toHaveAttribute('data-nodes', '120')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('keyboard, focus and ARIA states stay coherent', async ({ page }) => {
  await page.goto('/')
  await settled(page)

  // Segmented depth switch exposes group semantics and pressed state.
  await expect(page.getByRole('group', { name: '图谱展示层级' })).toBeVisible()
  await expect(page.getByRole('button', { name: '知识点', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '课程', exact: true }).click()
  await expect(page.getByRole('button', { name: '课程', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Filter chips are toggle buttons, not static labels.
  await page.locator('#cross-filter').click()
  await expect(page.locator('#cross-filter')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#cross-filter').click()

  // Hiding the explorer returns focus to its trigger.
  await page.locator('#panel-toggle').click()
  await expect(page.locator('#explorer')).toBeHidden()
  await expect(page.locator('#panel-toggle')).toBeFocused()
  await page.locator('#panel-toggle').click()
  await expect(page.locator('#explorer')).toBeVisible()

  // Tree rows: labelled tree, arrow-key roving focus.
  const tree = page.locator('.knowledge-tree')
  await expect(tree).toHaveAttribute('role', 'tree')
  await expect(tree).toHaveAttribute('aria-label', '二十六门课程的知识层级')
  const firstRow = tree.locator('.tree-focus').first()
  await firstRow.focus()
  const firstId = await firstRow.getAttribute('data-node')
  await page.keyboard.press('ArrowDown')
  const focusedId = await page.evaluate(() => document.activeElement?.getAttribute('data-node'))
  expect(focusedId).not.toBe(firstId)
  await page.keyboard.press('Home')
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-node'))).toBe(firstId)

  // Help dialog is modal and closes with Escape.
  await page.getByRole('button', { name: '使用说明' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
})
