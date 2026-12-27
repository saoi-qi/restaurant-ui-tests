import {test,expect} from 'playwright/test'
import path from 'node:path'

// Общие действия выполняются через интерфейс ресторана.
const save = page => page.getByRole('button',{name:'Сохранить'}).click()
const row = (page,text) => page.getByRole('row').filter({hasText:text})
async function form(page,section,button){
  await page.goto('/'+section)
  await page.getByRole('link',{name:'+ '+button}).click()
}
async function client(page,name,phone=''){
  await form(page,'clients','Клиент')
  await page.locator('#name').fill(name)
  await page.locator('#phone').fill(phone)
  await save(page)
}
async function dish(page,name,price){
  await form(page,'dishes','Блюдо')
  await page.locator('#name').fill(name)
  await page.locator('#price').fill(price)
  await save(page)
}
async function order(page,name,withDish){
  await client(page,name)
  await dish(page,'Суп '+name,'150.50')
  await form(page,'orders','Заказ')
  await page.locator('#client_id').selectOption({label:name})
  if(withDish) await page.getByLabel('Суп '+name).check()
  await save(page)
}
async function upload(page,file){
  await page.goto('/excel')
  await page.locator('#workbook-clients').setInputFiles(path.resolve('fixtures',file+'.xlsx'))
  await page.locator('form').filter({has:page.locator('#workbook-clients')}).getByRole('button',{name:'Импортировать'}).click()
}

test.describe('Позитивные',()=>{
  test('P1 Клиент с телефоном',async({page})=>{
    await client(page,'Иван Иванов','+7 900 123-45-67')
    await expect(page.getByRole('status')).toHaveText('Клиент добавлен.')
    await expect(row(page,'Иван Иванов')).toContainText('+7 900 123-45-67')
  })
  test('P2 Клиент без телефона',async({page})=>{
    await client(page,'Петр Петров')
    await expect(page.getByRole('status')).toHaveText('Клиент добавлен.')
    await expect(row(page,'Петр Петров').getByRole('cell').nth(2)).toHaveText('—')
  })
  test('P3 Цена с копейками',async({page})=>{
    await dish(page,'Салат Цезарь','350.50')
    await expect(page.getByRole('status')).toHaveText('Блюдо добавлено.')
    await expect(row(page,'Салат Цезарь')).toContainText('350.50 ₽')
  })
  test('P4 Заказ с одним блюдом',async({page})=>{
    await order(page,'Ольга',true)
    await expect(page.getByRole('status')).toHaveText('Заказ добавлен.')
    await expect(row(page,'Ольга').getByRole('cell').nth(2)).toHaveText('Суп Ольга')
  })
  test('P5 Импорт клиента из Excel',async({page})=>{
    await upload(page,'good')
    await expect(page.getByRole('status')).toHaveText('Импорт завершён. Добавлено записей: 1.')
    await page.goto('/clients')
    await expect(row(page,'Мария good')).toContainText('70000000001')
  })
})

test.describe('Негативные',()=>{
  test('N1 Пустое имя',async({page})=>{
    await client(page,'','12345')
    await expect(page.locator('#name:invalid')).toBeVisible()
    await expect(page.locator('#phone')).toHaveValue('12345')
    await page.goto('/clients')
    await expect(row(page,'12345')).toHaveCount(0)
  })
  for(const [title,value,reason] of [['N2 Отрицательная цена','-100','rangeUnderflow'],['N3 Три знака после точки','100.555','stepMismatch']]){
    test(title,async({page})=>{
      await dish(page,title,value)
      const price=page.locator('#price:invalid')
      await expect(price).toBeVisible()
      expect(await price.evaluate((el,key)=>el.validity[key],reason)).toBe(true)
      await page.goto('/dishes')
      await expect(row(page,title)).toHaveCount(0)
    })
  }
  test('N4 Заказ без блюд',async({page})=>{
    await order(page,'Никита',false)
    await expect(page.getByRole('alert')).toContainText(/dish|блюд/i)
    await page.goto('/orders')
    await expect(row(page,'Никита')).toHaveCount(0)
  })
  test('N5 Неверные заголовки Excel',async({page})=>{
    await upload(page,'bad')
    await expect(page.getByRole('alert')).toContainText('Проверьте заголовки колонок')
    await page.goto('/clients')
    await expect(row(page,'Мария bad')).toHaveCount(0)
  })
})

