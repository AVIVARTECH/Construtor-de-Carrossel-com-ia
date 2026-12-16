import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

export interface ExtractedSiteHexColor {
  hex: string;
  count: number;
}

export interface FetchedSiteBrandData {
  ok: boolean;
  finalUrl: string;
  title: string;
  description: string;
  themeColor: string;
  googleFonts: string[];
  cssHexColors: string[];
  cssColorCounts?: ExtractedSiteHexColor[];
  textSnippet: string;
  warning?: string;
}

export interface DnsAddressRecord {
  address: string;
  family: number;
}

export type DnsLookupFn = (
  hostname: string,
  options: { all: true }
) => Promise<DnsAddressRecord[]>;

export interface PinnedPublicTarget {
  url: URL;
  pinnedIp: string;
  family: 4 | 6;
}

export interface PinnedHttpResponse {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  truncated: boolean;
}

export type PinnedTransportFn = (
  target: PinnedPublicTarget,
  options: {
    headers: Record<string, string>;
    timeoutMs: number;
    maxBytes: number;
  }
) => Promise<PinnedHttpResponse>;

const MAX_HTML_BYTES = 512 * 1024;
const MAX_ROBOTS_BYTES = 64 * 1024;
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 8000;
const ROBOTS_TIMEOUT_MS = 4000;
const USER_AGENT = 'CarrosselIA-BrandDNA/1.0 (+public-metadata-reader)';

function stripIpv6Brackets(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseIpv6Hextets(rawIp: string): number[] | null {
  const normalized = stripIpv6Brackets(rawIp).toLowerCase();
  if (!normalized || normalized.includes('%')) {
    return null;
  }

  let working = normalized;
  const lastColon = working.lastIndexOf(':');
  if (lastColon !== -1 && working.slice(lastColon + 1).includes('.')) {
    const v4Part = working.slice(lastColon + 1);
    if (!net.isIPv4(v4Part)) return null;
    const octets = v4Part.split('.').map((n) => Number(n));
    if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null;
    }
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    working = `${working.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const doubleColonParts = working.split('::');
  if (doubleColonParts.length > 2) return null;

  let hextetStrings: string[];
  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    hextetStrings = [...left, ...Array.from({ length: missing }, () => '0'), ...right];
  } else {
    hextetStrings = working.split(':');
    if (hextetStrings.length !== 8) return null;
  }

  if (hextetStrings.length !== 8) return null;
  const hextets: number[] = [];
  for (const part of hextetStrings) {
    if (!/^[0-9a-f]{1,4}$/.test(part)) return null;
    hextets.push(parseInt(part, 16));
  }
  return hextets;
}

function hextetsToIpv4(hi: number, lo: number): string {
  return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = stripIpv6Brackets(ip).toLowerCase();
  if (!normalized) return true;

  // Reject any zone-scoped IPv6 literal (e.g. fe80::1%eth0) as link-local/non-public
  if (normalized.includes('%')) {
    return true;
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b, c] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF protocol / TEST-NET-1
    if (a === 192 && b === 88 && c === 99) return true; // 6to4 relay anycast
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
    if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(normalized)) {
    const h = parseIpv6Hextets(normalized);
    if (!h) return true;
    const [h0, h1, h2, h3, h4, h5, h6, h7] = h;

    // Unspecified (::) and Loopback (::1)
    if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0) {
      if (h6 === 0 && (h7 === 0 || h7 === 1)) return true;
      // Deprecated IPv4-compatible IPv6 (::/96) — block unconditionally
      return true;
    }

    // IPv4-mapped IPv6 (::ffff:0:0/96) — covers both dotted (::ffff:127.0.0.1) and hex (::ffff:7f00:1)
    if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0xffff) {
      return isPrivateOrReservedIp(hextetsToIpv4(h6, h7));
    }

    // IPv4-translated IPv6 (::ffff:0:0:0/96)
    if (h0 === 0 && h1 === 0 && h2 === 0 && h3 === 0 && h4 === 0xffff && h5 === 0) {
      return isPrivateOrReservedIp(hextetsToIpv4(h6, h7));
    }

    // NAT64 well-known (64:ff9b::/96) & local-use (64:ff9b:1::/48)
    if (h0 === 0x0064 && h1 === 0xff9b && ((h2 === 0 && h3 === 0 && h4 === 0 && h5 === 0) || h2 === 0x0001)) {
      return true;
    }

    // Discard-only (100::/64)
    if (h0 === 0x0100 && h1 === 0 && h2 === 0 && h3 === 0) return true;

    // Teredo (2001:0::/32), Benchmarking (2001:2::/48), Documentation (2001:db8::/32)
    if (h0 === 0x2001 && (h1 === 0x0000 || h1 === 0x0db8 || (h1 === 0x0002 && h2 === 0x0000))) {
      return true;
    }

    // 6to4 (2002::/16) — embeds IPv4 in h1:h2; deprecated and frequently used for bypass
    if (h0 === 0x2002) return true;

    // ULA (fc00::/7)
    if ((h0 & 0xfe00) === 0xfc00) return true;

    // Link-local (fe80::/10) and deprecated site-local (fec0::/10)
    if ((h0 & 0xffc0) === 0xfe80 || (h0 & 0xffc0) === 0xfec0) return true;

    // Multicast (ff00::/8)
    if ((h0 & 0xff00) === 0xff00) return true;

    return false;
  }

  return true;
}

export function isBlockedHostname(hostname: string): boolean {
  const lower = stripIpv6Brackets(hostname).toLowerCase().replace(/\.$/, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal' ||
    lower === 'metadata'
  ) {
    return true;
  }
  if (net.isIP(lower) !== 0) {
    return isPrivateOrReservedIp(lower);
  }
  if (!lower.includes('.')) {
    return true;
  }
  return false;
}

export async function resolveAndValidatePublicAddress(
  rawUrl: string,
  lookupFn: DnsLookupFn = (host, opts) => dns.lookup(host, opts)
): Promise<PinnedPublicTarget> {
  let parsed: URL;
  try {
    const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    parsed = new URL(candidate);
  } catch {
    throw new Error('URL inválida.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Apenas URLs públicas com http:// ou https:// são permitidas.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs com credenciais embutidas não são permitidas.');
  }
  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Apenas portas web padrão (80/443) são permitidas.');
  }
  if (isBlockedHostname(parsed.hostname)) {
    throw new Error('Endereços locais ou privados não são permitidos.');
  }

  const hostLiteral = stripIpv6Brackets(parsed.hostname);
  const literalFamily = net.isIP(hostLiteral);
  if (literalFamily !== 0) {
    if (isPrivateOrReservedIp(hostLiteral)) {
      throw new Error('Endereços locais ou privados não são permitidos.');
    }
    return {
      url: parsed,
      pinnedIp: hostLiteral,
      family: literalFamily === 6 ? 6 : 4,
    };
  }

  const records = await lookupFn(parsed.hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Domínio não encontrado.');
  }

  for (const rec of records) {
    if (!rec.address || isPrivateOrReservedIp(rec.address)) {
      throw new Error('O domínio informado aponta para um endereço de rede privado.');
    }
  }

  const preferred = records.find((r) => r.family === 4) || records[0];
  return {
    url: parsed,
    pinnedIp: preferred.address,
    family: preferred.family === 6 ? 6 : 4,
  };
}

export function pinnedHttpGet(
  target: PinnedPublicTarget,
  options: {
    headers: Record<string, string>;
    timeoutMs: number;
    maxBytes: number;
  }
): Promise<PinnedHttpResponse> {
  return new Promise((resolve, reject) => {
    const isHttps = target.url.protocol === 'https:';
    const transport = isHttps ? https : http;
    const hostnameWithoutBrackets = stripIpv6Brackets(target.url.hostname);
    const defaultPort = isHttps ? 443 : 80;
    const port = target.url.port ? Number(target.url.port) : defaultPort;

    let settled = false;
    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    };
    const finishOk = (resp: PinnedHttpResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(resp);
    };

    const pinnedLookup: http.RequestOptions['lookup'] = (_hostname, lookupOpts, callback) => {
      const cb = typeof lookupOpts === 'function' ? lookupOpts : callback;
      const wantsAll =
        typeof lookupOpts === 'object' &&
        lookupOpts !== null &&
        Boolean((lookupOpts as { all?: boolean }).all);
      if (wantsAll) {
        (cb as (err: NodeJS.ErrnoException | null, addresses: Array<{ address: string; family: number }>) => void)(
          null,
          [{ address: target.pinnedIp, family: target.family }]
        );
      } else {
        (cb as (err: NodeJS.ErrnoException | null, address: string, family: number) => void)(
          null,
          target.pinnedIp,
          target.family
        );
      }
    };

    const reqOptions: https.RequestOptions = {
      protocol: target.url.protocol,
      hostname: hostnameWithoutBrackets,
      port,
      path: `${target.url.pathname || '/'}${target.url.search || ''}`,
      method: 'GET',
      lookup: pinnedLookup,
      headers: {
        Host: target.url.host,
        'Accept-Encoding': 'identity',
        ...options.headers,
      },
      ...(isHttps && net.isIP(hostnameWithoutBrackets) === 0
        ? { servername: hostnameWithoutBrackets }
        : {}),
    };

    const req = transport.request(reqOptions, (res) => {
      const chunks: Buffer[] = [];
      let total = 0;
      let truncated = false;
      let stoppedEarly = false;

      const finalizeResponse = () => {
        const merged = Buffer.concat(chunks, total);
        finishOk({
          status: res.statusCode ?? 0,
          headers: res.headers,
          body: merged.toString('utf8'),
          truncated,
        });
      };

      res.on('data', (chunk: Buffer | string) => {
        if (settled || stoppedEarly) return;
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        const remaining = options.maxBytes - total;
        if (remaining <= 0) {
          truncated = true;
          stoppedEarly = true;
          res.destroy();
          finalizeResponse();
          return;
        }
        if (buf.byteLength > remaining) {
          chunks.push(buf.subarray(0, remaining));
          total += remaining;
          truncated = true;
          stoppedEarly = true;
          res.destroy();
          finalizeResponse();
          return;
        }
        chunks.push(buf);
        total += buf.byteLength;
      });

      res.on('end', () => {
        if (!stoppedEarly) {
          finalizeResponse();
        }
      });

      res.on('error', (err) => {
        if (stoppedEarly) return;
        finishError(err instanceof Error ? err : new Error('Erro de leitura HTTP.'));
      });
    });

    const timer = setTimeout(() => {
      req.destroy(new Error('Tempo limite esgotado ao acessar a URL.'));
    }, options.timeoutMs);

    req.on('error', (err) => {
      finishError(err instanceof Error ? err : new Error('Erro de conexão HTTP.'));
    });

    req.end();
  });
}

export function isPathAllowedByRobotsTxt(robotsTxt: string, targetPath: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let inWildcardGroup = false;
  const disallowRules: string[] = [];
  const allowRules: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const directive = line.slice(0, colonIdx).trim().toLowerCase();
    const value = line.slice(colonIdx + 1).trim();

    if (directive === 'user-agent') {
      inWildcardGroup = value === '*';
      continue;
    }

    if (!inWildcardGroup) continue;

    if (directive === 'disallow' && value) {
      disallowRules.push(value);
    } else if (directive === 'allow' && value) {
      allowRules.push(value);
    }
  }

  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  let longestDisallow = -1;
  let longestAllow = -1;

  for (const rule of disallowRules) {
    const cleanRule = rule.replace(/\*.*$/, '');
    if (cleanRule && normalizedPath.startsWith(cleanRule)) {
      longestDisallow = Math.max(longestDisallow, cleanRule.length);
    }
  }

  for (const rule of allowRules) {
    const cleanRule = rule.replace(/\*.*$/, '');
    if (cleanRule && normalizedPath.startsWith(cleanRule)) {
      longestAllow = Math.max(longestAllow, cleanRule.length);
    }
  }

  if (longestDisallow === -1) return true;
  return longestAllow >= longestDisallow;
}

function getHeaderSingle(
  headers: Record<string, string | string[] | undefined>,
  key: string
): string {
  const val = headers[key.toLowerCase()];
  if (Array.isArray(val)) return val[0] ?? '';
  return val ?? '';
}

export function extractSiteSignalsFromHtml(html: string): {
  title: string;
  description: string;
  themeColor: string;
  googleFonts: string[];
  cssHexColors: string[];
  cssColorCounts: ExtractedSiteHexColor[];
  textSnippet: string;
} {
  const decodeBasicEntities = (s: string) =>
    s
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;/gi, ' ');

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeBasicEntities(titleMatch[1]).replace(/\s+/g, ' ').trim().slice(0, 160) : '';

  const getMetaContent = (attrName: string, attrValue: string): string => {
    const patternA = new RegExp(
      `<meta[^>]*${attrName}=["']${attrValue}["'][^>]*content=["']([^"']+)["'][^>]*>`,
      'i'
    );
    const patternB = new RegExp(
      `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${attrValue}["'][^>]*>`,
      'i'
    );
    const m = html.match(patternA) || html.match(patternB);
    return m ? decodeBasicEntities(m[1]).replace(/\s+/g, ' ').trim().slice(0, 300) : '';
  };

  const description =
    getMetaContent('name', 'description') ||
    getMetaContent('property', 'og:description') ||
    '';

  const themeColor = getMetaContent('name', 'theme-color');

  // Extract Google Fonts referenced in <link> tags
  const googleFontsSet = new Set<string>();
  const fontRegex = /fonts\.googleapis\.com\/css2?\?[^"'\s>]*family=([^"'&\s>]+)/gi;
  let fontMatch: RegExpExecArray | null;
  while ((fontMatch = fontRegex.exec(html)) !== null) {
    const rawFam = decodeURIComponent(fontMatch[1]).split(':')[0].replace(/\+/g, ' ').trim();
    if (rawFam && rawFam.length <= 60) {
      googleFontsSet.add(rawFam);
    }
    if (googleFontsSet.size >= 6) break;
  }

  // Remove scripts, footers, and third-party credit badges before collecting brand colors
  // so agency/platform SVG logos in footers (e.g. wake.tech, vtex, payment seals) never pollute the palette.
  const htmlNoScriptsOrFooter = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');

  // Strip embedded <svg>...</svg> BEFORE reading <style> tags so SVG internal <style>.st1{fill:#...}</style>
  // from third-party badges does not leak into page CSS styles.
  const htmlWithoutSvg = htmlNoScriptsOrFooter.replace(/<svg[\s\S]*?<\/svg>/gi, ' ');

  const hexCounts = new Map<string, number>();
  const addHex = (rawHex: string, weight: number) => {
    const cleaned = rawHex.replace(/^#/, '').trim();
    const expanded =
      cleaned.length === 3
        ? cleaned[0] + cleaned[0] + cleaned[1] + cleaned[1] + cleaned[2] + cleaned[2]
        : cleaned;
    if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return;
    const normalized = `#${expanded.toUpperCase()}`;
    hexCounts.set(normalized, (hexCounts.get(normalized) || 0) + weight);
  };

  const collectHexFromText = (source: string, weight: number) => {
    const hexRegex = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
    let m: RegExpExecArray | null;
    while ((m = hexRegex.exec(source)) !== null) {
      addHex(m[1], weight);
    }
  };

  // 1) Meta theme-color has highest brand signal
  if (themeColor) {
    collectHexFromText(themeColor, 20);
  }

  // 2) Page-level <style> blocks (excluding SVG/footer)
  const pageStyleBlocks = (htmlWithoutSvg.match(/<style[^>]*>[\s\S]*?<\/style>/gi) || []).join('\n');
  collectHexFromText(pageStyleBlocks, 4);

  // 3) Inline style="..." attributes and Tailwind arbitrary color classes (e.g., text-[#1E1E1E], bg-[#FD7E14])
  const inlineStyleMatches = htmlWithoutSvg.match(/style=(?:"[^"]*"|'[^']*')/gi) || [];
  collectHexFromText(inlineStyleMatches.join('\n'), 2);

  const tailwindHexRegex = /(?:bg|text|border|from|to|via|fill|stroke|ring|decoration|accent)-\[#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\]/gi;
  let twMatch: RegExpExecArray | null;
  while ((twMatch = tailwindHexRegex.exec(htmlWithoutSvg)) !== null) {
    addHex(twMatch[1], 1);
  }

  // 4) Non-footer UI icon stroke/fill attributes (only direct attributes on path/svg elements, never embedded <style>)
  const svgIconAttrRegex = /(?:stroke|fill)=["']?#([0-9a-fA-F]{6})["']?/gi;
  const htmlWithoutFooterCreditSvg = htmlNoScriptsOrFooter.replace(
    /<div[^>]*class=["']?[^"'>]*(?:footer|credito|credit|powered|agency|agencia|selo|badge)[^"'>]*["']?[^>]*>[\s\S]*?<\/div>/gi,
    ' '
  );
  let iconMatch: RegExpExecArray | null;
  while ((iconMatch = svgIconAttrRegex.exec(htmlWithoutFooterCreditSvg)) !== null) {
    addHex(iconMatch[1], 1);
  }

  const cssColorCounts: ExtractedSiteHexColor[] = Array.from(hexCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([hex, count]) => ({ hex, count }));
  const cssHexColors = cssColorCounts.map((c) => c.hex);

  // Strip scripts, styles, SVGs and HTML tags to keep passive visible text data only
  const visibleText = decodeBasicEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500);

  return {
    title,
    description,
    themeColor,
    googleFonts: Array.from(googleFontsSet),
    cssHexColors,
    cssColorCounts,
    textSnippet: visibleText,
  };
}

export async function fetchPublicSiteForBrandDna(
  rawUrl: string,
  deps?: {
    lookupFn?: DnsLookupFn;
    transportFn?: PinnedTransportFn;
  }
): Promise<FetchedSiteBrandData> {
  const lookupFn = deps?.lookupFn ?? ((host, opts) => dns.lookup(host, opts));
  const transportFn = deps?.transportFn ?? pinnedHttpGet;

  const emptyFail = (warning: string): FetchedSiteBrandData => ({
    ok: false,
    finalUrl: rawUrl,
    title: '',
    description: '',
    themeColor: '',
    googleFonts: [],
    cssHexColors: [],
    textSnippet: '',
    warning,
  });

  let currentTarget: PinnedPublicTarget;
  try {
    currentTarget = await resolveAndValidatePublicAddress(rawUrl, lookupFn);
  } catch (err) {
    return emptyFail(
      `${err instanceof Error ? err.message : 'URL inválida.'} Envie um print da tela do site nas imagens de referência.`
    );
  }

  // Respect robots.txt using the EXACT pinned IP already validated for this origin
  try {
    const robotsTarget: PinnedPublicTarget = {
      url: new URL('/robots.txt', currentTarget.url.origin),
      pinnedIp: currentTarget.pinnedIp,
      family: currentTarget.family,
    };
    const robotsResp = await transportFn(robotsTarget, {
      headers: { 'User-Agent': USER_AGENT },
      timeoutMs: ROBOTS_TIMEOUT_MS,
      maxBytes: MAX_ROBOTS_BYTES,
    });
    if (robotsResp.status >= 200 && robotsResp.status < 300) {
      if (!isPathAllowedByRobotsTxt(robotsResp.body, currentTarget.url.pathname)) {
        return emptyFail(
          'Este site restringe leitura automatizada via robots.txt. Envie um print da tela do site nas imagens de referência para capturar o DNA.'
        );
      }
    }
  } catch {
    // If robots.txt is unreachable or absent, proceed safely to page fetch with timeout
  }

  // Fetch page using pinned IP, re-validating and re-pinning every redirect hop manually
  let finalResponse: PinnedHttpResponse | null = null;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    try {
      const resp = await transportFn(currentTarget, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        },
        timeoutMs: FETCH_TIMEOUT_MS,
        maxBytes: MAX_HTML_BYTES,
      });

      if (resp.status >= 300 && resp.status < 400) {
        const location = getHeaderSingle(resp.headers, 'location');
        if (!location) {
          return emptyFail(
            'O site retornou um redirecionamento incompleto. Envie um print da tela do site nas imagens de referência.'
          );
        }
        const nextUrl = new URL(location, currentTarget.url);
        try {
          currentTarget = await resolveAndValidatePublicAddress(nextUrl.toString(), lookupFn);
        } catch (redirectErr) {
          return emptyFail(
            `${redirectErr instanceof Error ? redirectErr.message : 'Redirecionamento bloqueado.'} Envie um print da tela do site nas imagens de referência.`
          );
        }
        continue;
      }

      finalResponse = resp;
      break;
    } catch {
      return emptyFail(
        'Não foi possível acessar a URL informada (bloqueio de acesso, CORS ou tempo esgotado). Envie um print da tela do site nas imagens de referência.'
      );
    }
  }

  if (!finalResponse) {
    return emptyFail(
      'Muitos redirecionamentos ao acessar a URL. Envie um print da tela do site nas imagens de referência.'
    );
  }

  if (finalResponse.status < 200 || finalResponse.status >= 300) {
    return emptyFail(
      `O site bloqueou ou recusou a leitura automática (HTTP ${finalResponse.status}). Envie um print da tela do site nas imagens de referência.`
    );
  }

  const contentType = getHeaderSingle(finalResponse.headers, 'content-type').toLowerCase();
  if (
    contentType &&
    !contentType.includes('text/html') &&
    !contentType.includes('application/xhtml+xml') &&
    !contentType.includes('text/plain')
  ) {
    return emptyFail(
      'A URL informada não retornou uma página HTML pública legível. Envie um print da tela do site nas imagens de referência.'
    );
  }

  try {
    const signals = extractSiteSignalsFromHtml(finalResponse.body);

    if (!signals.title && !signals.description && signals.textSnippet.length < 30) {
      return emptyFail(
        'O site carregou pouco conteúdo legível (provável renderização dinâmica ou proteção anti-bot). Envie um print da tela do site nas imagens de referência.'
      );
    }

    return {
      ok: true,
      finalUrl: currentTarget.url.toString(),
      ...signals,
    };
  } catch {
    return emptyFail(
      'Falha ao ler o conteúdo da URL. Envie um print da tela do site nas imagens de referência.'
    );
  }
}
