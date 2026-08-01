import type { en } from './en';

/**
 * Partial by design. Phase 1 delivers the RTL *foundation*; the full Urdu
 * rollout is a later phase. Every missing key falls back to English, so adding
 * translations here is purely additive and never breaks a page.
 */
export const ur: Partial<typeof en> = {
	'brand.tagline': 'ایسے QR کوڈ جو آپ کی پرنٹنگ کے بعد بھی زندہ رہیں۔',

	'nav.features': 'خصوصیات',
	'nav.pricing': 'قیمتیں',
	'nav.about': 'ہمارے بارے میں',
	'nav.dashboard': 'ڈیش بورڈ',
	'nav.analytics': 'اعداد و شمار',
	'nav.create': 'QR کوڈ بنائیں',
	'nav.menu': 'مینو',

	'home.hero.title': 'آپ کا QR کوڈ صرف اس لیے بند نہیں ہونا چاہیے کہ سبسکرپشن ختم ہو گئی۔',
	'home.hero.subtitle':
		'ووکوارن کے کوڈ ڈیزائن کے اعتبار سے مستقل ہیں۔ کوڈ کہاں لے جائے، یہ جب چاہیں بدلیں — چھپا ہوا کوڈ کبھی نہیں بدلتا اور کبھی کام کرنا بند نہیں کرتا۔',
	'home.hero.cta': 'QR کوڈ بنائیں',
	'home.hero.secondary': 'یہ کیسے کام کرتا ہے',

	'home.types.static.title': 'اسٹیٹک',
	'home.types.dynamic.title': 'ڈائنامک',

	'dashboard.title': 'آپ کے QR کوڈ',
	'dashboard.create': 'نیا QR کوڈ',
	'dashboard.edit': 'ترمیم',
	'dashboard.delete': 'حذف کریں',
	'dashboard.download': 'ڈاؤن لوڈ',
	'dashboard.active': 'فعال',
	'dashboard.paused': 'روکا ہوا',

	'create.title': 'QR کوڈ بنائیں',
	'create.name.label': 'نام',
	'create.submit': 'کوڈ بنائیں',

	'paused.title': 'یہ کوڈ عارضی طور پر روکا گیا ہے',

	'analytics.title': 'اعداد و شمار',
	'analytics.subtitle': 'آپ کے QR کوڈ کی کارکردگی۔',
	'analytics.card.totalScans': 'کل اسکینز',
	'analytics.card.activeCodes': 'فعال کوڈ',
	'analytics.empty.title': 'ابھی تک کوئی اسکین ڈیٹا موجود نہیں',

	'footer.language': 'زبان'
};
