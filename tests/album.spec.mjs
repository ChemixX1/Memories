import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'

const movie = execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=120x180:d=1',
  '-c:v','libvpx','-f','webm','pipe:1'])

async function login(page, request) {
  const identity=await (await request.get('http://127.0.0.1:4784/identity')).json()
  await page.route('https://**',route=>route.abort())
  // The portable Chromium test browser decodes WebM on every supported OS.
  await page.route('**/api/file?*.mp4',route=>route.fulfill({contentType:'video/webm',body:movie}))
  const initial = page.waitForResponse(r=>r.url().endsWith('/api/album') && r.status()===401)
  await page.goto('/')
  await initial
  await expect(page.locator('#login-background img')).toBeVisible()
  await expect(page.getByText(/Abriendo el álbum|Preparando el álbum/)).toHaveCount(0)
  await page.locator('#login-user').fill(identity.name)
  await page.locator('#login-pass').fill(identity.word+'x')
  await page.getByRole('button',{name:'Iniciar Sesión'}).click()
  await expect(page.getByRole('alert')).toContainText('incorrectos')
  await page.locator('#login-pass').fill(identity.word)
  const result=page.waitForResponse(r=>r.url().endsWith('/api/album') && r.request().postDataJSON()?.action==='list')
  await page.getByRole('button',{name:'Iniciar Sesión'}).click()
  const {rows}=await (await result).json()
  expect(new Set(rows.map(r=>r.category))).toEqual(new Set(['Aventuras','Momentos Graciosos','Amorcitos']))
  await expect(page.getByLabel('Hero de Inicio')).toBeVisible()
  return identity
}

async function fillUpload(page,title) {
  const buffer=await sharp({create:{width:48,height:60,channels:3,background:'#694123'}}).png().toBuffer()
  await page.locator('input[type=file]').setInputFiles({name:'test.png',mimeType:'image/png',buffer})
  await page.getByLabel('Título').fill(title)
}

for (const width of [1280,390]) {
  test('Inicio, vídeo, PIN, álbum sin duplicados y bloqueo en '+width,async({page,request})=>{
    const errors=[]
    page.on('pageerror',e=>errors.push(e.name))
    page.on('response',r=>{
      if (r.status() >= 500) errors.push(r.status()+' '+new URL(r.url()).pathname)
    })
    await page.setViewportSize({width,height:844})
    const nav=async label=>{
      if(width===390) await page.getByLabel('Abrir menú de navegación').click()
      await page.getByRole('button',{name:label}).first().click()
    }
    const identity=await login(page, request)
    expect(await page.locator('link[rel=preload][as=image]').count()).toBe(2)
    await page.reload()
    const hero=page.getByLabel('Hero de Inicio')
    await expect(hero).toBeVisible()
    await expect(page.locator('#login-background img')).toBeHidden()
    await expect(hero.locator('article h2, article svg')).toHaveCount(0)
    await expect(hero.getByRole('heading')).toBeVisible()
    await expect(hero.locator('video')).toHaveCount(1)
    await expect.poll(()=>hero.locator('video').evaluate(v=>v.muted && v.loop && v.playsInline && !v.paused)).toBe(true)
    await expect(hero.locator('video')).toHaveCSS('object-fit','contain')
    const covers=hero.locator('article img')
    await expect(covers).toHaveCount(3)
    const boxes=[]
    for (const cover of await covers.all()) {
      await expect(cover).toHaveCSS('object-fit','contain')
      await expect(cover).toBeInViewport({ratio:0.99})
      boxes.push(await cover.boundingBox())
    }
    boxes.sort((a,b)=>a.x-b.x)
    expect(boxes[0].x+boxes[0].width).toBeLessThan(boxes[1].x)
    expect(boxes[1].x+boxes[1].width).toBeLessThan(boxes[2].x)
    expect((await hero.getByRole('heading').boundingBox()).y).toBeGreaterThan(boxes[1].y+boxes[1].height)
    await expect(page.getByLabel('Muro de recuerdos en movimiento continuo')).toHaveCount(0)
    await hero.locator('article').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(hero.locator('video')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.getByLabel('Juntos siempre')).toBeAttached()
    await page.mouse.wheel(0, 5000)
    await expect(page.getByLabel('Muro de recuerdos en movimiento continuo')).toBeVisible()
    await expect(hero.locator('video')).toHaveCount(0)
    await nav(/Amorcitos/i)
    await expect(page.getByLabel('Hero de Amorcitos')).toBeVisible()
    await nav(/Prohibidos/i)
    await expect(page.getByLabel('Acceso con PIN a Prohibidos')).toBeVisible()
    await page.keyboard.type(identity.digits.replace(/^./,c=>c==='1'?'2':'1'))
    await expect(page.getByRole('dialog')).toContainText('PIN incorrecto')
    await page.keyboard.type(identity.digits)
    const grid=page.getByLabel('Álbum de Prohibidos')
    await expect(grid).toBeVisible()
    await expect(page.getByLabel(/Hero de/)).toHaveCount(0)
    const count=await grid.locator('article').count()
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(9)
    await page.getByText('Añadir recuerdo').click()
    await expect(page.getByRole('dialog').getByRole('button',{name:/Prohibidos/})).toHaveAttribute('aria-pressed','true')
    await fillUpload(page,'Nuevo '+width)
    await page.getByText('Guardar recuerdo').click()
    await expect(grid.locator('article')).toHaveCount(count+1)
    await expect(grid.locator('article').first()).toHaveAttribute('aria-label','Nuevo '+width)
    const src=await grid.locator('article img').first().getAttribute('src')
    expect((await page.request.get(src)).status()).toBe(200)
    const locked=page.waitForResponse(r=>r.url().endsWith('/api/album') && r.request().postDataJSON()?.action==='lock')
    await page.getByText('Bloquear ahora').click()
    await locked
    expect((await page.request.get(src)).status()).toBe(403)
    await expect(hero).toBeVisible()
    await nav(/Cerrar sesión/i)
    await expect(page.locator('#login-user')).toBeVisible()
    expect((await page.request.get(src)).status()).toBe(401)
    expect(errors).toEqual([])
  })
}

test('Inicio mantiene oculto el acceso durante la recarga y el logo fijo al abrir el menú',async({page,request})=>{
  await page.setViewportSize({width:390,height:844})
  await login(page,request)
  // A new tab can have a valid cookie without the sessionStorage hint.
  await page.evaluate(()=>sessionStorage.removeItem('memories:session'))
  const script=Promise.withResolvers()
  const album=Promise.withResolvers()
  await page.route('**/*.js',async route=>{await script.promise; await route.continue()},{times:1})
  await page.route('**/api/album',async route=>{await album.promise; await route.continue()},{times:1})
  const bg=page.locator('#login-background img')
  await page.reload({waitUntil:'commit'})
  await expect(bg).toBeAttached()
  await expect(bg).toBeHidden()
  script.resolve()
  await expect(page.locator('#root > div')).toBeAttached()
  await expect(bg).toBeHidden()
  await expect(page.locator('#login-user')).toHaveCount(0)
  album.resolve()
  await expect(page.getByLabel('Hero de Inicio')).toBeVisible()

  const logo=page.locator('header img')
  const before=await logo.boundingBox()
  const toggle=page.getByLabel('Abrir menú de navegación')
  expect((await toggle.boundingBox()).x).toBeGreaterThan(before.x+before.width)
  await toggle.click()
  const menu=page.getByRole('dialog',{name:'Menú de navegación'})
  await expect(menu.getByRole('navigation')).toHaveCSS('transform','none')
  await expect(menu.getByRole('button',{name:'Momentos Graciosos'})).toHaveCSS('opacity','1')
  await expect(logo).toHaveCount(1)
  expect(await logo.boundingBox()).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(page.locator('#mobile-nav')).toBeHidden()
  expect(await logo.boundingBox()).toEqual(before)
})

test('Las etiquetas actualizan Inicio y se exige el PIN al subir desde Inicio',async({page,request})=>{
  const identity=await login(page, request)
  const open=page.getByRole('button',{name:'Añadir recuerdo'})
  await open.click()
  const upload=page.getByRole('dialog',{name:'Añadir recuerdo'})
  await upload.getByRole('button',{name:'Amorcitos'}).click()
  await fillUpload(page,'Nuestra foto')
  await upload.getByText('Guardar recuerdo').click()
  const hero=page.getByLabel('Hero de Inicio')
  await expect(hero.getByRole('button',{name:/Ir a recuerdo/})).toHaveCount(4)
  await expect(hero.locator('article')).toHaveCount(4)
  for (const card of await hero.locator('article').all()) await expect(card).toBeInViewport({ratio:0.99})
  await hero.getByRole('button',{name:/Ir a recuerdo 2/}).click()
  await expect(hero.getByText('Nuestra foto')).toBeVisible()
  await expect(hero.locator('article[aria-label="Cariño"]')).toBeVisible()
  await open.click()
  await fillUpload(page,'Privado')
  await upload.getByRole('button',{name:/Prohibidos/}).click()
  await expect(page.getByLabel('Acceso con PIN a Prohibidos')).toBeVisible()
  await page.keyboard.type(identity.digits)
  await expect(upload.getByLabel('Título')).toHaveValue('Privado')
  await upload.getByText('Guardar recuerdo').click()
  await expect(page.getByLabel('Álbum de Prohibidos').locator('article').first()).toHaveAttribute('aria-label','Privado')
})

for (const [width, height, dpr, name] of [
  [390, 844, 1, 'mobile-640'],
  [390, 844, 3, 'mobile'],
  [1024, 720, 1, 'fondo-1152'],
  [1440, 960, 2, 'fondo']
]) {
  test('Portada sin JavaScript, una descarga de ' + name, async ({browser}) => {
    const page = await browser.newPage({viewport:{width, height}, deviceScaleFactor:dpr, javaScriptEnabled:false})
    const covers = []
    page.on('request', req => {
      if (req.resourceType() === 'image') covers.push(new URL(req.url()).pathname)
    })
    await page.route('https://**', route => route.abort())
    await page.goto('http://127.0.0.1:4783/')
    const bg = page.locator('#login-background img')
    await expect(bg).toBeVisible()
    expect(await bg.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
    expect(covers).toHaveLength(1)
    expect(covers[0].replace(/^.*\//,'').replace(/-[A-Za-z0-9_-]{8}\.webp$/, '.webp')).toBe(name+'.webp')
    expect(await bg.boundingBox()).toMatchObject({width, height})
    await page.close()
  })
}
