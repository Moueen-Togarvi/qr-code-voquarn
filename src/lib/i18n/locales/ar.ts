import type { en } from './en';

/** Partial by design — see the note in `ur.ts`. Missing keys fall back to English. */
export const ar: Partial<typeof en> = {
	'brand.tagline': 'رموز QR تبقى تعمل بعد انتهاء الطباعة.',

	'nav.features': 'المميزات',
	'nav.pricing': 'الأسعار',
	'nav.about': 'من نحن',
	'nav.dashboard': 'لوحة التحكم',
	'nav.analytics': 'التحليلات',
	'nav.create': 'إنشاء رمز QR',
	'nav.menu': 'القائمة',

	'home.hero.title': 'لا ينبغي أن يتوقف رمز QR الخاص بك لمجرد انتهاء الاشتراك.',
	'home.hero.subtitle':
		'رموز ووكوارن دائمة بحكم التصميم. غيّر وجهة الرمز متى شئت — الرمز المطبوع لا يتغير ولا يتوقف عن العمل.',
	'home.hero.cta': 'إنشاء رمز QR',
	'home.hero.secondary': 'كيف يعمل',

	'home.types.static.title': 'ثابت',
	'home.types.dynamic.title': 'ديناميكي',

	'dashboard.title': 'رموز QR الخاصة بك',
	'dashboard.create': 'رمز QR جديد',
	'dashboard.edit': 'تعديل',
	'dashboard.delete': 'حذف',
	'dashboard.download': 'تنزيل',
	'dashboard.active': 'نشط',
	'dashboard.paused': 'موقوف',

	'create.title': 'إنشاء رمز QR',
	'create.name.label': 'الاسم',
	'create.submit': 'إنشاء الرمز',

	'paused.title': 'هذا الرمز موقوف مؤقتًا',

	'analytics.title': 'التحليلات',
	'analytics.subtitle': 'أداء رموز QR الخاصة بك.',
	'analytics.card.totalScans': 'إجمالي المسحات',
	'analytics.card.activeCodes': 'الرموز النشطة',
	'analytics.empty.title': 'لا توجد بيانات مسح حتى الآن',

	'footer.language': 'اللغة'
};
