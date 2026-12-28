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
    await expect(hero.locator('video')).toHaveCount(1)
    await expect.poll(()=>hero.locator('video').evaluate(v=>v.muted && v.loop && v.playsInline && !v.paused)).toBe(true)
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

test('Las etiquetas actualizan Inicio y se exige el PIN al subir desde Inicio',async({page,request})=>{
  const identity=await login(page, request)
  const open=page.getByRole('button',{name:'Añadir recuerdo'})
  await open.click()
  const upload=page.getByRole('dialog',{name:'Añadir recuerdo'})
  await upload.getByRole('button',{name:'Amorcitos'}).click()
  await fillUpload(page,'Nuestra foto')
  await upload.getByText('Guardar recuerdo').click()
  await expect(page.getByLabel('Hero de Inicio').locator('article[aria-label="Cariño"]')).toBeVisible()
  await expect(page.getByRole('button',{name:/Ir a recuerdo 4/})).toBeVisible()
  await open.click()
  await fillUpload(page,'Privado')
  await upload.getByRole('button',{name:/Prohibidos/}).click()
  await expect(page.getByLabel('Acceso con PIN a Prohibidos')).toBeVisible()
  await page.keyboard.type(identity.digits)
  await expect(upload.getByLabel('Título')).toHaveValue('Privado')
  await upload.getByText('Guardar recuerdo').click()
  await expect(page.getByLabel('Álbum de Prohibidos').locator('article').first()).toHaveAttribute('aria-label','Privado')
})
