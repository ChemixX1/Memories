import { test,expect } from '@playwright/test'
import sharp from 'sharp'

for (const width of [1280,390]) {
  test('Acceso, visor, subida, PIN y cierre en '+width,async({page,request})=>{
    const identity=await (await request.get('http://127.0.0.1:4784/identity')).json()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.name))
    await page.setViewportSize({width,height:844})
    await page.route('https://**',route=>route.abort())
    const nav=async label=>{
      if(width===390) await page.getByLabel('Abrir menú de navegación').click()
      await page.getByRole('button',{name:label}).first().click()
    }
    await page.goto('/')
    await page.locator('#login-user').fill(identity.name)
    await page.locator('#login-pass').fill(identity.word+'x')
    await page.getByRole('button',{name:'Iniciar Sesión'}).click()
    await expect(page.getByRole('alert')).toContainText('incorrectos')
    await page.locator('#login-pass').fill(identity.word)
    await page.getByRole('button',{name:'Iniciar Sesión'}).click()
    await expect(page.getByLabel('Hero de Aventuras')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Hero de Aventuras')).toBeVisible()
    await page.getByLabel('Hero de Aventuras').locator('article').first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await nav(/Amorcitos/i)
    await expect(page.getByLabel('Hero de Amorcitos')).toBeVisible()
    await nav(/Prohibidos/i)
    await page.keyboard.type(identity.digits.replace(/^./,c=>c==='1'?'2':'1'))
    await expect(page.getByRole('dialog')).toContainText('PIN incorrecto')
    await page.keyboard.type(identity.digits)
    await expect(page.getByLabel('Hero de Prohibidos')).toBeVisible()
    await page.getByText('Añadir recuerdo').click()
    const buffer=await sharp({create:{width:48,height:60,channels:3,background:'#694123'}}).png().toBuffer()
    await page.locator('input[type=file]').setInputFiles({name:'test.png',mimeType:'image/png',buffer})
    await page.getByLabel('Título').fill('Nuevo '+width)
    await page.getByText('Guardar recuerdo').click()
    const hero=page.getByLabel('Hero de Prohibidos')
    await expect(hero.locator('article').first()).toHaveAttribute('aria-label',/Amor|Cariño|Ternura|Pasión/)
    await expect(hero.locator('article').first()).toHaveAttribute('aria-label',new RegExp('Nuevo '+width))
    const src=await hero.locator('article img').first().getAttribute('src')
    expect((await page.request.get(src)).status()).toBe(200)
    const locked=page.waitForResponse(r=>r.url().endsWith('/api/album') && r.request().postDataJSON()?.action==='lock')
    await page.getByText('Bloquear ahora').click()
    await locked
    expect((await page.request.get(src)).status()).toBe(403)
    await nav(/Cerrar sesión/i)
    await expect(page.locator('#login-user')).toBeVisible()
    expect((await page.request.get(src)).status()).toBe(401)
    expect(errors).toEqual([])
  })
}
