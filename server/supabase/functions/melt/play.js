// The prices in Google Play. Google keeps the real ones: the game shows what Google says and Google takes the money.
// With a key of a service account (the secret PLAY_KEY, see README.md) the server puts there what the admin page says; without it a person does it by hand.
// Written after the public description of the Play Developer API v3 (androidpublisher, revision 20261216).
import { b64 } from './tools.js';

export const APP = 'com.meltwinter.game', OPTION = 'buy', ISLES = 12;
// What is sold is written in the name of the product, with the numbers people see (the winter island is 1): isles_2, isles_4_5_6.
// So the game knows what a purchase opens even without the internet, and however the sets are put together later.
export const sku = isles => 'isles_' + isles.map(i => i + 1).join('_');
export const isSku = s => /^isles(_\d{1,2}){1,12}$/.test(s);

const NAMES = {
  'en-US': ['Winter', 'Pink Frost', 'Frozen Lake', 'Autumn', 'Golden Hills', 'Foggy Pond', 'Sandy', 'Red Canyon', 'Palms', 'Moon', 'Violet Crater', 'Blue Comet'],
  'es-ES': ['Invierno', 'Escarcha Rosa', 'Lago Helado', 'Otoño', 'Colinas de Oro', 'Estanque', 'Arena', 'Cañón Rojo', 'Palmeras', 'Luna', 'Cráter Violeta', 'Cometa Azul'],
  'fr-FR': ['Hiver', 'Givre rose', 'Lac gelé', 'Automne', 'Collines d’or', 'Étang brumeux', 'Sable', 'Canyon rouge', 'Palmiers', 'Lune', 'Cratère violet', 'Comète bleue'],
  'pt-BR': ['Inverno', 'Geada Rosa', 'Lago Gelado', 'Outono', 'Colinas de Ouro', 'Lagoa', 'Areia', 'Cânion Vermelho', 'Palmeiras', 'Lua', 'Cratera Violeta', 'Cometa Azul'],
  'ru-RU': ['Зимний', 'Розовый иней', 'Ледяное озеро', 'Осенний', 'Золотые холмы', 'Туманный пруд', 'Песчаный', 'Красный каньон', 'Пальмовый', 'Лунный', 'Кратер', 'Синяя комета']
};
const WORDS = {
  'en-US': ['Island', 'Islands', 'One payment, no subscription. Stays open for all children on this device.'],
  'es-ES': ['Isla', 'Islas', 'Un solo pago, sin suscripción. Abierto para todos los niños de este dispositivo.'],
  'fr-FR': ['Île', 'Îles', 'Un seul paiement, sans abonnement. Ouvert pour tous les enfants sur cet appareil.'],
  'pt-BR': ['Ilha', 'Ilhas', 'Um só pagamento, sem assinatura. Aberto para todas as crianças neste aparelho.'],
  'ru-RU': ['Остров', 'Острова', 'Один платёж, без подписки. Открыто для всех детей на этом устройстве.']
};
export function listings(isles) {
  return Object.keys(NAMES).map(l => { const [one, many, text] = WORDS[l], names = isles.map(i => NAMES[l][i]).join(', '), long = isles.length > 1 ? names : `${one}: ${names}`, short = `${many} ${isles[0] + 1}–${isles.at(-1) + 1}`; return { languageCode: l, title: long.length <= 55 ? long : short, description: text }; });
}
const money = cents => ({ currencyCode: 'USD', units: String(Math.floor(cents / 100)), nanos: cents % 100 * 1e7 });

export function play(env) {
  const base = env.PLAY_API || 'https://androidpublisher.googleapis.com', enc = s => b64(new TextEncoder().encode(s)); let had = null, key = null;
  try { key = env.PLAY_KEY ? JSON.parse(env.PLAY_KEY) : null; } catch { key = {}; }   // a key that cannot be read is reported when it is used
  async function pass() {
    if (had && had.till > Date.now()) return had.token; if (!key?.private_key || !key.client_email) throw Error('the key in PLAY_KEY is not a service account key');
    const at = Math.floor(Date.now() / 1000), aud = key.token_uri || 'https://oauth2.googleapis.com/token', head = enc(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + enc(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud, iat: at, exp: at + 3600 }));
    const der = Uint8Array.from(atob(key.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0)), rsa = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const sign = b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', rsa, new TextEncoder().encode(head))), r = await fetch(aud, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${sign}` }) }), o = await r.json().catch(() => ({}));
    if (!r.ok || !o.access_token) throw Error(`Google did not accept the key (${r.status} ${o.error || ''})`); had = { token: o.access_token, till: Date.now() + 50 * 60e3 }; return had.token;
  }
  async function ask(method, path, body) {
    const r = await fetch(`${base}/androidpublisher/v3/applications/${APP}/${path}`, { method, headers: { authorization: 'Bearer ' + await pass(), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) }), o = await r.json().catch(() => ({}));
    if (!r.ok) { if (r.status === 401) had = null; throw Object.assign(Error(`${r.status} ${String(o.error?.message || 'no answer').slice(0, 220)}`), { status: r.status }); } return o;
  }
  const state = (id, on) => { const what = { packageName: APP, productId: id, purchaseOptionId: OPTION }; return ask('POST', `oneTimeProducts/${id}/purchaseOptions:batchUpdateStates`, { requests: [on ? { activatePurchaseOptionRequest: what } : { deactivatePurchaseOptionRequest: what }] }); };
  return {
    on: !!env.PLAY_KEY,
    list: async () => (await ask('GET', 'oneTimeProducts')).oneTimeProducts || [],
    // Google turns the dollars into the money of every country, with its taxes and rounding.
    async put(isles, cents) {
      const id = sku(isles), c = await ask('POST', 'pricing:convertRegionPrices', { price: money(cents) }), all = Object.values(c.convertedRegionPrices || {}), rest = c.convertedOtherRegionsPrice; if (!all.length) throw Error('Google gave no prices for the countries');
      const product = { packageName: APP, productId: id, listings: listings(isles), purchaseOptions: [{ purchaseOptionId: OPTION, buyOption: { legacyCompatible: true, multiQuantityEnabled: false }, regionalPricingAndAvailabilityConfigs: all.map(r => ({ regionCode: r.regionCode, price: r.price, availability: 'AVAILABLE' })), ...(rest ? { newRegionsConfig: { usdPrice: rest.usdPrice, eurPrice: rest.eurPrice, availability: 'AVAILABLE' } } : {}) }] };
      await ask('PATCH', `onetimeproducts/${id}?${new URLSearchParams({ allowMissing: 'true', updateMask: 'listings,purchaseOptions', 'regionsVersion.version': c.regionVersion?.version || '' })}`, product); await state(id, true);
    },
    off: isles => state(sku(isles), false)
  };
}
