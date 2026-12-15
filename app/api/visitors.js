import {createHash, randomBytes} from 'node:crypto';

const KNOWN_SOURCES = {
  // Discreet short codes (e.g. ?v=nvb or ?ref=nvb) so application URLs stay clean & neutral
  nvb: 'Novotel Bandung (Accor)',
  plb: 'Pullman Bandung Grand Central (Accor)',
  mcb: 'Mercure Bandung (Accor)',
  ibb: 'ibis Bandung (Accor)',
  acc: 'Accor Hotels',
  icb: 'InterContinental Bandung Dago Pakar (IHG)',
  cpb: 'Crowne Plaza Bandung (IHG)',
  hie: 'Holiday Inn / Express (IHG)',
  hbt: 'Hilton Bandung',
  shb: 'Sheraton Bandung (Marriott)',
  cyb: 'Courtyard by Marriott Bandung',
  fpt: 'Four Points by Sheraton Bandung (Marriott)',
  jwm: 'JW Marriott',
  pdb: 'Padma Hotel Bandung',
  ghu: 'GH Universal Hotel Bandung',
  tlb: 'The Trans Luxury Hotel Bandung',
  pph: 'The Papandayan Hotel Bandung',
  vlb: 'Volume Hotel Bandung',
  hya: 'Hyatt Hotels',
  arc: 'Archipelago International',
  snt: 'Santika Indonesia',
  swb: 'Swiss-Belhotel',
  // Full hospitality group & job portal keys
  accor: 'Accor Hotels',
  ihg: 'IHG Hotels & Resorts',
  marriott: 'Marriott International',
  hilton: 'Hilton',
  hyatt: 'Hyatt Hotels',
  wyndham: 'Wyndham Hotels',
  archipelago: 'Archipelago International',
  aston: 'Aston Hotels',
  santika: 'Santika Indonesia',
  swissbel: 'Swiss-Belhotel',
  kempinski: 'Kempinski',
  fourseasons: 'Four Seasons',
  mandarin: 'Mandarin Oriental',
  shangrila: 'Shangri-La',
  padma: 'Padma Hotels',
  plataran: 'Plataran Indonesia',
  mulia: 'Hotel Mulia',
  ritz: 'The Ritz-Carlton',
  linkedin: 'LinkedIn',
  jobstreet: 'JobStreet',
  glints: 'Glints',
  kalibrr: 'Kalibrr',
  indeed: 'Indeed',
  cv: 'CV PDF',
  email: 'Email',
  whatsapp: 'WhatsApp',
  github: 'GitHub',
};

const REFERRER_HINTS = [
  [/accor\.com$/i, 'Accor Hotels'],
  [/ihg\.com$/i, 'IHG Hotels & Resorts'],
  [/marriott\.com$/i, 'Marriott International'],
  [/hilton\.com$/i, 'Hilton'],
  [/hyatt\.com$/i, 'Hyatt Hotels'],
  [/archipelagointernational\.com$/i, 'Archipelago International'],
  [/linkedin\.com$|lnkd\.in$/i, 'LinkedIn'],
  [/jobstreet\./i, 'JobStreet'],
  [/glints\.com$/i, 'Glints'],
  [/kalibrr\.com$/i, 'Kalibrr'],
  [/indeed\.com$/i, 'Indeed'],
  [/github\.com$/i, 'GitHub'],
];

const regionNames = new Intl.DisplayNames(['en'], {type: 'region'});
const wibFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function json(body, status = 200, headers = {}) {
  return Response.json(body, {status, headers: {'Cache-Control': 'no-store', ...headers}});
}

function sanitizeTag(raw) {
  const cleaned = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  return cleaned || null;
}

function sanitizeHost(raw) {
  if (!raw) return null;
  try {
    const candidate = raw.includes('://') ? new URL(raw).hostname : raw;
    const host = candidate.trim().toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80);
    return host && host.includes('.') ? host : null;
  } catch {
    return null;
  }
}

function formatTagLabel(tag) {
  if (!tag) return null;
  const compact = tag.replace(/[-_.]/g, '');
  if (KNOWN_SOURCES[tag]) return KNOWN_SOURCES[tag];
  if (KNOWN_SOURCES[compact]) return KNOWN_SOURCES[compact];
  return tag
    .split(/[-_.]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function detectSource(refTag, refHost) {
  if (refTag) {
    return {
      label: formatTagLabel(refTag),
      detail: `?ref=${refTag}`,
      isTargeted: true,
    };
  }
  if (refHost) {
    for (const [pattern, label] of REFERRER_HINTS) {
      if (pattern.test(refHost)) {
        return {label, detail: refHost, isTargeted: true};
      }
    }
    return {label: refHost, detail: refHost, isTargeted: false};
  }
  return {label: 'Direct Visit', detail: null, isTargeted: false};
}

function safeDecodeCity(raw) {
  if (!raw) return null;
  try {
    const decoded = decodeURIComponent(raw).replace(/[\r\n<>`*_]/g, '').trim().slice(0, 60);
    return decoded || null;
  } catch {
    return null;
  }
}

async function lookupNetworkOrg(request) {
  const token = process.env.IPINFO_TOKEN;
  if (!token || process.env.VERCEL !== '1') return null;
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim();
  if (!ip || !/^[0-9a-fA-F:.]{3,45}$/.test(ip)) return null;
  try {
    const res = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}?token=${encodeURIComponent(token)}`, {
      signal: AbortSignal.timeout(1800),
      headers: {Accept: 'application/json'},
    });
    if (!res.ok) return null;
    const info = await res.json();
    const org = typeof info?.org === 'string' ? info.org.replace(/^AS\d+\s+/i, '').trim().slice(0, 80) : null;
    return org || null;
  } catch {
    return null;
  }
}

async function notifyPrivateChannels({visitNumber, source, refHost, country, city, networkOrg, at}) {
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  const discordUrl = process.env.DISCORD_WEBHOOK_URL;
  if ((!tgToken || !tgChat) && !discordUrl) return;

  const countryName = country ? (regionNames.of(country) || country) : 'Unknown';
  const location = city ? `${city}, ${countryName}` : countryName;
  const timeWib = wibFormatter.format(new Date(at || Date.now())) + ' WIB';
  const sourceLine = source.detail && source.detail !== source.label
    ? `${source.label} (${source.detail})`
    : source.label;

  const lines = [
    `🔔 New Portfolio Visitor (#${visitNumber})`,
    `${source.isTargeted ? '🏨' : '🌐'} Source: ${sourceLine}`,
    ...(refHost && refHost !== source.detail ? [`🔗 Referrer: ${refHost}`] : []),
    `📍 Location: ${location}`,
    ...(networkOrg ? [`🏢 Network: ${networkOrg}`] : []),
    `🕒 Time: ${timeWib}`,
  ];
  const text = lines.join('\n');

  const tasks = [];
  if (tgToken && tgChat) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({
          chat_id: tgChat,
          text,
          disable_web_page_preview: true,
        }),
      }).catch(() => {}),
    );
  }
  if (discordUrl && /^https:\/\/(?:discord\.com|discordapp\.com)\/api\/webhooks\//i.test(discordUrl)) {
    tasks.push(
      fetch(discordUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({content: text}),
      }).catch(() => {}),
    );
  }
  if (tasks.length) await Promise.allSettled(tasks);
}

export async function handleVisitorsRequest(request) {
  if (!['GET', 'POST'].includes(request.method)) {
    return json({error: 'Method not allowed'}, 405, {Allow: 'GET, POST'});
  }
  const reqUrl = new URL(request.url);
  if (request.method === 'POST' && request.headers.get('origin') !== reqUrl.origin) {
    return json({error: 'Cross-origin recording is not allowed'}, 403);
  }
  if (request.body && await request.text()) return json({error: 'Request body is not supported'}, 400);

  if (request.method === 'GET' && reqUrl.searchParams.get('exclude') === '1') {
    if (request.headers.get('sec-fetch-site') === 'cross-site' && request.headers.get('sec-fetch-user') !== '?1') {
      return json({error: 'Open the exclusion link directly'}, 403);
    }
    // ponytail: browser-only preference; add account settings if cross-device opt-out is needed.
    return new Response(null, {status: 303, headers: {
      Location: '/', 'Cache-Control': 'no-store',
      'Set-Cookie': 'portfolio_visit_excluded=1; HttpOnly; Secure; SameSite=Lax; Path=/api/visitors; Max-Age=31536000',
    }});
  }

  const url = process.env.VISITOR_API_URL;
  const token = process.env.VISITOR_API_TOKEN;
  if (!url || !token) return json({error: 'Visitor statistics are not connected yet'}, 503);
  let endpoint;
  try {
    endpoint = new URL(url);
    if (endpoint.protocol !== 'https:' || !endpoint.hostname.endsWith('.workers.dev') || endpoint.username || endpoint.password) throw new Error();
  } catch {
    return json({error: 'Visitor storage configuration is invalid'}, 503);
  }

  const optOut = request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1';
  const bot = /bot|crawler|spider|headless|preview|curl|wget/i.test(request.headers.get('user-agent') || '');
  const excluded = /(?:^|;\s*)portfolio_visit_excluded=1(?:;|$)/.test(request.headers.get('cookie') || '');
  const record = request.method === 'POST' && !optOut && !bot && !excluded;
  const saved = /(?:^|;\s*)portfolio_visit=([a-f0-9]{32})(?:;|$)/.exec(request.headers.get('cookie') || '')?.[1];
  const session = saved || randomBytes(16).toString('hex');
  const code = process.env.VERCEL === '1' ? request.headers.get('x-vercel-ip-country') : null;
  const country = /^[A-Z]{2}$/.test(code || '') ? code : null;
  const city = process.env.VERCEL === '1' ? safeDecodeCity(request.headers.get('x-vercel-ip-city')) : null;
  try {
    const response = await fetch(endpoint, {
      method: record ? 'POST' : 'GET',
      headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
      ...(record ? {body: JSON.stringify({session: createHash('sha256').update(session).digest('hex'), country})} : {}),
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    const {total} = data;
    if (!Number.isSafeInteger(total) || total < 0 || !Array.isArray(data.recent) || data.recent.length > 20) throw new Error();
    const recent = data.recent.map(({visit, country, at}) => ({visit, country, at}));
    if (recent.some(item => !Number.isSafeInteger(item.visit) || item.visit < 1 || item.visit > total
      || !(item.country === null || /^[A-Z]{2}$/.test(item.country))
      || typeof item.at !== 'string' || !Number.isFinite(Date.parse(item.at)))) throw new Error();

    // Send private Telegram/Discord alert ONLY on a brand-new recorded session (never on reloads/bots/owner)
    const hasNotifier = Boolean((process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) || process.env.DISCORD_WEBHOOK_URL);
    if (record && !saved && hasNotifier) {
      const refTag = sanitizeTag(reqUrl.searchParams.get('ref') || reqUrl.searchParams.get('from') || reqUrl.searchParams.get('utm_source'));
      const rawFromRef = reqUrl.searchParams.get('from_ref');
      const refHost = sanitizeHost(rawFromRef);
      const source = detectSource(refTag, refHost);
      const networkOrg = await lookupNetworkOrg(request);
      await notifyPrivateChannels({
        visitNumber: recent[0]?.visit ?? total,
        source,
        refHost,
        country,
        city,
        networkOrg,
        at: recent[0]?.at,
      });
    }

    const headers = record && !saved ? {'Set-Cookie': `portfolio_visit=${session}; HttpOnly; Secure; SameSite=Lax; Path=/api/visitors; Max-Age=1800`} : {};
    return json({total, recent, ...(excluded ? {excluded: true} : {})}, 200, headers);
  } catch {
    return json({error: 'Visitor statistics are temporarily unavailable'}, 503);
  }
}

export default {fetch: handleVisitorsRequest};
