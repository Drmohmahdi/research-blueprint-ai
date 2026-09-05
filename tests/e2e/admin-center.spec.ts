import { expect, test } from '@playwright/test';
import { loginAs } from './helpers';

test('@critical platform admin can operate the admin center; other roles cannot', async ({ page }) => {
  await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /مرحباً بك مجدداً في بصيرة|Welcome Back to Baseerah/ })).toBeVisible();

  await loginAs(page, 'e2e_researcher');
  await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /وصول مقيّد|Access restricted/ })).toBeVisible();

  await loginAs(page, 'e2e_org_admin');
  await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /وصول مقيّد|Access restricted/ })).toBeVisible();

  await loginAs(page, 'e2e_platform_admin');
  await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /مركز التحكم وإدارة إعدادات المنصة|Platform Administration/ })).toBeVisible();
  await page.getByRole('button', { name: /حسابات المنصة|Platform users/ }).click();
  await expect(page.getByText(/قائمة حسابات المنصة من الخادم|Platform accounts from the server/)).toBeVisible();
  await page.getByRole('button', { name: /تفاصيل|Details/ }).first().click();
  await expect(page.getByRole('heading', { name: /تفاصيل الحساب|Account 360/ })).toBeVisible();
  await page.getByRole('button', { name: /المستأجرين والأعضاء|Organizations & Users/ }).click();
  await expect(page.getByText(/دليل مستأجري المنصة من الخادم|Platform tenants from the server/)).toBeVisible();
  await page.getByRole('button', { name: /تفاصيل|Details/ }).first().click();
  await expect(page.getByRole('heading', { name: /تفاصيل المستأجر|Tenant 360/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /تغيير الباقة|Change plan/ })).toBeVisible();
  await page.getByRole('button', { name: /سجل الأمان والرقابة|Security Audit logs/ }).click();
  await expect(page.getByRole('heading', { name: /سجل الرقابة الأمنية|Security Audit Trail/ })).toBeVisible();
});
