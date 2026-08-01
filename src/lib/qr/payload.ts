/**
 * Static QR payloads. The build plan lists `static_content` as a single blob,
 * but a WiFi credential set and a vCard are structured records — storing the
 * already-encoded string would make them uneditable later. We persist the
 * structure and encode at render time.
 */

export type StaticContent =
	| { kind: 'url'; url: string }
	| { kind: 'text'; text: string }
	| { kind: 'wifi'; ssid: string; password: string; encryption: 'WPA' | 'WEP' | 'nopass'; hidden: boolean }
	| {
			kind: 'vcard';
			firstName: string;
			lastName: string;
			organization?: string;
			jobTitle?: string;
			phone?: string;
			email?: string;
			website?: string;
	  };

export type StaticKind = StaticContent['kind'];

export const STATIC_KINDS: StaticKind[] = ['url', 'text', 'wifi', 'vcard'];

/** MECARD/WIFI grammar: `\`, `;`, `,`, `:` and `"` are the reserved characters. */
function escapeWifi(value: string): string {
	return value.replace(/([\\;,:"])/g, '\\$1');
}

/** vCard 3.0 text values escape `\`, `;`, `,` and newlines. */
function escapeVcard(value: string): string {
	return value.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
}

/**
 * Turns a stored payload into the exact string that gets encoded into the QR
 * matrix. Pure — shared by the live preview in the browser and the server-side
 * SVG/PNG export so both can never drift.
 */
export function encodeStaticContent(content: StaticContent): string {
	switch (content.kind) {
		case 'url':
			return content.url;

		case 'text':
			return content.text;

		case 'wifi': {
			const parts = [`T:${content.encryption}`, `S:${escapeWifi(content.ssid)}`];
			// An open network must not carry a P: field at all.
			if (content.encryption !== 'nopass') parts.push(`P:${escapeWifi(content.password)}`);
			if (content.hidden) parts.push('H:true');
			return `WIFI:${parts.join(';')};;`;
		}

		case 'vcard': {
			const lines = [
				'BEGIN:VCARD',
				'VERSION:3.0',
				`N:${escapeVcard(content.lastName)};${escapeVcard(content.firstName)};;;`,
				`FN:${escapeVcard(`${content.firstName} ${content.lastName}`.trim())}`
			];
			if (content.organization) lines.push(`ORG:${escapeVcard(content.organization)}`);
			if (content.jobTitle) lines.push(`TITLE:${escapeVcard(content.jobTitle)}`);
			if (content.phone) lines.push(`TEL;TYPE=CELL:${escapeVcard(content.phone)}`);
			if (content.email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVcard(content.email)}`);
			if (content.website) lines.push(`URL:${escapeVcard(content.website)}`);
			lines.push('END:VCARD');
			return lines.join('\n');
		}
	}
}

export function describeStaticContent(content: StaticContent): string {
	switch (content.kind) {
		case 'url':
			return content.url;
		case 'text':
			return content.text.length > 60 ? `${content.text.slice(0, 60)}…` : content.text;
		case 'wifi':
			return `WiFi · ${content.ssid}`;
		case 'vcard':
			return `vCard · ${content.firstName} ${content.lastName}`.trim();
	}
}
