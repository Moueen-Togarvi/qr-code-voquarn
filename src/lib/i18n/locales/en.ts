/**
 * English is the source of truth: its keys define `TranslationKey`, and every
 * other locale is a `Partial` of it. Deliberately NOT `as const` — literal
 * value types would make a translated string unassignable to its own key.
 */
export const en = {
	'brand.name': 'Voquarn',
	'brand.tagline': 'QR codes that outlive your print run.',

	'nav.features': 'Features',
	'nav.pricing': 'Pricing',
	'nav.about': 'About',
	'nav.dashboard': 'Dashboard',
	'nav.analytics': 'Analytics',
	'nav.create': 'Create QR code',
	'nav.menu': 'Menu',

	'home.hero.title': 'Your QR code should not expire because a subscription did.',
	'home.hero.subtitle':
		'Voquarn codes stay live by design. Change where a code points whenever you like — the printed code never changes, and never stops working.',
	'home.hero.cta': 'Create a QR code',
	'home.hero.secondary': 'See how it works',

	'home.gap.permanent.title': 'Permanent by design',
	'home.gap.permanent.body':
		'Other platforms deactivate your codes when a plan lapses, turning printed material into waste. A Voquarn code is only ever switched off by you.',
	'home.gap.pricing.title': 'Priced for small teams',
	'home.gap.pricing.body':
		'No per-code metering and no enterprise gate on the useful features. Phase 1 is free while we build.',
	'home.gap.privacy.title': 'Privacy-first, EU-ready',
	'home.gap.privacy.body':
		'We never store raw IP addresses. Scan logging uses rotating one-way pseudonyms, and the database can run in an EU region.',
	'home.gap.lockin.title': 'No lock-in',
	'home.gap.lockin.body':
		'No forced annual contracts. When billing arrives it will be monthly, and leaving will not disable a single code.',
	'home.gap.rtl.title': 'Built for more than English',
	'home.gap.rtl.body':
		'Right-to-left layout and multilingual support are in the foundation, not bolted on for a later market.',
	'home.gap.allinone.title': 'Room to grow',
	'home.gap.allinone.body':
		'Landing pages, analytics and payments are designed into the architecture so adding them never means a rewrite.',

	'home.types.title': 'Two kinds of code, one platform',
	'home.types.static.title': 'Static',
	'home.types.static.body':
		'The destination is encoded straight into the image. Nothing to look up, no server involved — permanent in the most literal sense. Links, plain text, WiFi and contact cards.',
	'home.types.dynamic.title': 'Dynamic',
	'home.types.dynamic.body':
		'The code carries a short Voquarn link. Point it somewhere new whenever you want and every already-printed code follows, instantly.',

	'features.title': 'Everything in Phase 1',
	'features.subtitle': 'A complete, usable product — not a preview.',
	'features.static.title': 'Static codes, four types',
	'features.static.body': 'Link, plain text, WiFi network and vCard contact.',
	'features.dynamic.title': 'Editable destinations',
	'features.dynamic.body': 'Change where a dynamic code points without reprinting anything.',
	'features.design.title': 'Branded design',
	'features.design.body': 'Your colours, your logo in the centre, rounded dots and custom eyes.',
	'features.export.title': 'SVG and PNG export',
	'features.export.body': 'Vector for print, raster for screens. Both at full quality.',
	'features.preview.title': 'Live preview',
	'features.preview.body': 'The code redraws as you type. No generate button, no waiting.',
	'features.logging.title': 'Scan logging',
	'features.logging.body':
		'Every scan is recorded privately from day one, so your history is there when analytics arrive.',

	'pricing.title': 'Phase 1 is free',
	'pricing.subtitle':
		'No card, no trial timer, no per-code charge. We are building in the open and you are early.',
	'pricing.free.name': 'Free',
	'pricing.free.price': '£0',
	'pricing.free.period': 'while Phase 1 is live',
	'pricing.free.cta': 'Start creating',
	'pricing.later.title': 'What happens when billing arrives',
	'pricing.later.monthly': 'Monthly billing. No annual contract, ever.',
	'pricing.later.flat': 'Flat pricing — you will not be charged per code.',
	'pricing.later.permanent': 'Codes created now stay live whatever you choose later.',

	'about.title': 'About Voquarn',
	'about.body':
		'Voquarn started from a simple observation: QR platforms sell you permanence and then take it away. A code printed on ten thousand flyers stops resolving because a card expired. We are building the version that does not do that — and pricing it for the small teams the incumbents priced out.',
	'about.contact.title': 'Get in touch',
	'about.contact.body': 'Questions, feedback, or an early-access request — we read everything.',

	'dashboard.title': 'Your QR codes',
	'dashboard.subtitle': '{count} code',
	'dashboard.subtitle.plural': '{count} codes',
	'dashboard.empty.title': 'No codes yet',
	'dashboard.empty.body': 'Create your first QR code — it takes about ten seconds.',
	'dashboard.create': 'New QR code',
	'dashboard.edit': 'Edit',
	'dashboard.delete': 'Delete',
	'dashboard.download': 'Download',
	'dashboard.active': 'Active',
	'dashboard.paused': 'Paused',
	'dashboard.pause': 'Pause code',
	'dashboard.resume': 'Resume code',
	'dashboard.created': 'Created {date}',
	'dashboard.scans': '{count} scans',
	'dashboard.destination': 'Points to',
	'dashboard.confirmDelete': 'Delete this code? The short link will never be reused.',

	'create.title': 'Create a QR code',
	'create.type.label': 'Code type',
	'create.type.static': 'Static',
	'create.type.staticHint': 'Fixed content. Works forever without a server.',
	'create.type.dynamic': 'Dynamic',
	'create.type.dynamicHint': 'Editable destination. Change it any time.',
	'create.name.label': 'Name',
	'create.name.placeholder': 'Autumn campaign flyer',
	'create.content.label': 'Content',
	'create.kind.url': 'Link',
	'create.kind.text': 'Text',
	'create.kind.wifi': 'WiFi',
	'create.kind.vcard': 'Contact',
	'create.url.label': 'URL',
	'create.text.label': 'Text',
	'create.wifi.ssid': 'Network name (SSID)',
	'create.wifi.password': 'Password',
	'create.wifi.encryption': 'Security',
	'create.wifi.hidden': 'Hidden network',
	'create.vcard.firstName': 'First name',
	'create.vcard.lastName': 'Last name',
	'create.vcard.organization': 'Organisation',
	'create.vcard.jobTitle': 'Job title',
	'create.vcard.phone': 'Phone',
	'create.vcard.email': 'Email',
	'create.vcard.website': 'Website',
	'create.destination.label': 'Destination URL',
	'create.destination.hint': 'You can change this later without reprinting the code.',
	'create.submit': 'Create code',
	'create.saving': 'Saving…',

	'design.title': 'Design',
	'design.foreground': 'Code colour',
	'design.background': 'Background',
	'design.dotShape': 'Dot shape',
	'design.eyeShape': 'Corner style',
	'design.logo': 'Centre logo',
	'design.logo.upload': 'Upload image',
	'design.logo.remove': 'Remove',
	'design.logo.hint': 'PNG, JPEG, WebP or SVG, under 100 KB.',
	'design.errorCorrection': 'Error correction',
	'design.contrastWarning':
		'These colours are too close together — many phone cameras will fail to read this code.',
	'design.logoNote': 'Error correction is raised to High automatically when a logo is used.',

	'edit.title': 'Edit code',
	'edit.save': 'Save changes',
	'edit.saved': 'Saved',
	'edit.staticNote':
		'Static codes cannot be re-pointed — the content lives inside the image itself. You can still restyle it, or create a dynamic code for editable destinations.',
	'edit.shortLink': 'Short link',
	'edit.copy': 'Copy',
	'edit.copied': 'Copied',

	'preview.title': 'Live preview',
	'preview.empty': 'Fill in the content to see your code.',
	'preview.downloadSvg': 'Download SVG',
	'preview.downloadPng': 'Download PNG',

	'paused.title': 'This code is paused',
	'paused.body':
		'The owner has temporarily switched this code off. It has not expired and it has not been deleted — the link still belongs to them and can be switched back on at any time.',
	'paused.home': 'Go to Voquarn',

	'notfound.title': 'Link not found',
	'notfound.body': 'We could not find a code with that link.',

	'error.generic': 'Something went wrong. Please try again.',
	'error.rateLimited': 'Too many requests. Please wait a moment and try again.',
	'error.notFound': 'Not found.',
	'error.forbidden': 'This code belongs to a different browser session.',

	'footer.rights': '© {year} Voquarn. Codes stay live.',
	'footer.language': 'Language',

	'analytics.title': 'Analytics',
	'analytics.subtitle': 'How your QR codes are performing.',
	'analytics.range.7d': 'Last 7 days',
	'analytics.range.30d': 'Last 30 days',
	'analytics.range.90d': 'Last 90 days',
	'analytics.granularity.hourly': 'Hourly',
	'analytics.granularity.daily': 'Daily',
	'analytics.granularity.weekly': 'Weekly',
	'analytics.granularity.monthly': 'Monthly',

	'analytics.card.totalScans': 'Total scans',
	'analytics.card.uniqueScans': 'Unique-ish scans',
	'analytics.card.uniqueScans.hint':
		'An estimate, not an exact count. To protect visitor privacy, the identifier used to tell scans apart changes every day (G3) — the same person scanning on two different days is counted twice.',
	'analytics.card.activeCodes': 'Active codes',
	'analytics.card.topCode': 'Top performing code',
	'analytics.card.topCode.none': 'No scans yet',
	'analytics.card.trend': 'vs. last week',

	'analytics.chart.timeseries.title': 'Scans over time',
	'analytics.chart.geo.title': 'Top countries',
	'analytics.chart.device.title': 'Devices',
	'analytics.chart.os.title': 'Operating systems',
	'analytics.chart.browser.title': 'Browsers',
	'analytics.chart.empty': 'Not enough data yet for this chart.',

	'analytics.device.mobile': 'Mobile',
	'analytics.device.tablet': 'Tablet',
	'analytics.device.desktop': 'Desktop',
	'analytics.device.other': 'Other',

	'analytics.empty.title': 'No scan data yet',
	'analytics.empty.body':
		'Dynamic codes report data here once they are scanned. Static codes work without a server, so they never appear in analytics — that is expected, not a bug.',

	'analytics.export.csv': 'Export CSV',
	'analytics.export.print': 'Print / save as PDF',

	'analytics.perCode.title': 'Code analytics',
	'analytics.perCode.back': 'All analytics',
	'analytics.perCode.staticNote':
		'This is a static code — it works without ever contacting our server, so scans of it are never recorded here. That is what makes it work without an internet connection.',
	'analytics.perCode.pausedNote': 'This code is currently paused. Past scans are still shown below.'
};
