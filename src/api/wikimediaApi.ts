// Javni Wikipedia i Wikimedia Commons API servis (bez API ključa, sa origin=* za CORS)

export interface WikiPhotoSuggestion {
  id: string;
  title: string;
  url: string;
  thumbUrl: string;
  author: string;
  license: string;
  sourceUrl: string;
}

export interface WikiSearchResult {
  status: 'ok' | 'empty' | 'error';
  matchedArticle: string | null;
  photos: WikiPhotoSuggestion[];
  errorMessage?: string;
}

interface WikiSearchHit {
  title: string;
}

interface WikiImageInfo {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  width?: number;
  height?: number;
  mime?: string;
  extmetadata?: {
    Artist?: { value?: string };
    LicenseShortName?: { value?: string };
    ObjectName?: { value?: string };
    Categories?: { value?: string };
    ImageDescription?: { value?: string };
  };
}

interface WikiPage {
  pageid?: number;
  title?: string;
  pageimage?: string;
  langlinks?: { '*': string }[];
  imageinfo?: WikiImageInfo[];
}

interface WikiApiResponse {
  query?: {
    search?: WikiSearchHit[];
    pages?: Record<string, WikiPage>;
  };
}

// Kljucne rijeci za izbacivanje zastava, grbova, mapa, logotipa, ikona i starih skica
const EXCLUDED_KEYWORDS = [
  'flag',
  'zastava',
  'bandera',
  'drapeau',
  'fahne',
  'coat_of_arms',
  'coat of arms',
  'coa_',
  '_coa',
  'grb',
  'blason',
  'wappen',
  'emblem',
  'seal',
  'logo',
  'icon',
  'symbol',
  'wikibooks',
  'commons-logo',
  'wikimedia',
  'map',
  'karta',
  'karte',
  'locator',
  'location_',
  'position',
  'outline',
  'topographic',
  'diagram',
  'chart',
  'graph',
  'stamp',
  'coin',
  'signature',
  'plan_',
  'blueprint',
  'municipality',
  'canton',
  'district',
  'oblast',
  'prefecture',
  'ward',
  'montage',
  'collage',
  '1890s',
  '1910',
  '1900',
  'engraving',
  'painting',
  'station_name',
  'metro_sign',
  'subway_sign',
];

function stripHtml(raw = ''): string {
  return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchWikiJson(url: string, signal?: AbortSignal): Promise<WikiApiResponse | null> {
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  return (await res.json()) as WikiApiResponse;
}

function filterAndMapWikiPages(
  pages: WikiPage[],
  seenTitles: Set<string>,
): WikiPhotoSuggestion[] {
  const results: WikiPhotoSuggestion[] = [];

  for (const page of pages) {
    const fileTitle = page.title || '';
    if (!fileTitle || seenTitles.has(fileTitle)) continue;

    const info = page.imageinfo?.[0];
    if (!info) continue;

    // Prihvati samo prave rasterske fotografije (izbaci SVG zastave, grbove, karte, GIF)
    if (!info.mime || !['image/jpeg', 'image/webp'].includes(info.mime)) continue;

    // Izbaci male slike i vertikalne isječke
    const width = info.width ?? 0;
    const height = info.height ?? 0;
    if (width < 850 || height < 480) continue;
    if (width < height * 1.02) continue;

    const meta = info.extmetadata ?? {};
    const combinedText = [
      fileTitle,
      meta.ObjectName?.value ?? '',
      meta.Categories?.value ?? '',
      stripHtml(meta.ImageDescription?.value ?? ''),
    ]
      .join(' ')
      .toLowerCase();

    if (EXCLUDED_KEYWORDS.some((kw) => combinedText.includes(kw))) continue;

    const displayUrl = info.thumburl || info.url;
    if (!displayUrl) continue;

    const author =
      stripHtml(meta.Artist?.value ?? '') || 'Wikimedia Commons autor';
    const license =
      stripHtml(meta.LicenseShortName?.value ?? '') || 'Wikimedia Commons';
    const sourceUrl =
      info.descriptionurl ||
      `https://commons.wikimedia.org/wiki/${encodeURIComponent(fileTitle)}`;

    seenTitles.add(fileTitle);
    results.push({
      id: fileTitle,
      title: fileTitle.replace(/^File:/i, ''),
      url: displayUrl,
      thumbUrl: displayUrl,
      author: author.slice(0, 72),
      license,
      sourceUrl,
    });
  }

  return results;
}

const searchCache = new Map<string, WikiSearchResult>();

/**
 * Pronalazi odgovarajući Wikipedia članak i do 6 kvalitetnih fotografija
 * tog mjesta preko javnog Wikipedia i Wikimedia Commons API-ja (origin=*).
 */
export async function searchDestinationPhotos(
  destinationQuery: string,
  signal?: AbortSignal,
): Promise<WikiSearchResult> {
  const cleaned = destinationQuery.trim();
  if (cleaned.length < 2) {
    return { status: 'empty', matchedArticle: null, photos: [] };
  }

  const cacheKey = cleaned.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  try {
    // 1. Pretraga članka na bs.wikipedia (hvata lokalna imena poput Pariz, Tokio, Jajce)
    const bsSearch = await fetchWikiJson(
      `https://bs.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        cleaned,
      )}&srlimit=2&format=json&origin=*`,
      signal,
    );
    const bsTitle = bsSearch?.query?.search?.[0]?.title ?? null;

    let enTitle: string | null = null;
    if (bsTitle) {
      const langData = await fetchWikiJson(
        `https://bs.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          bsTitle,
        )}&prop=langlinks&lllang=en&format=json&origin=*`,
        signal,
      );
      const firstPage = Object.values(langData?.query?.pages ?? {})[0];
      enTitle = firstPage?.langlinks?.[0]?.['*'] ?? null;
    }

    // Ako bs.wikipedia nije dala engleski link, probaj direktno en.wikipedia
    if (!enTitle) {
      const cityFallback = cleaned.split(',')[0].trim();
      const enSearch = await fetchWikiJson(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          cityFallback || cleaned,
        )}&srlimit=2&format=json&origin=*`,
        signal,
      );
      enTitle = enSearch?.query?.search?.[0]?.title ?? null;
    }

    const host = enTitle ? 'https://en.wikipedia.org' : 'https://bs.wikipedia.org';
    const articleTitle = enTitle || bsTitle;

    if (!articleTitle) {
      const emptyRes: WikiSearchResult = { status: 'empty', matchedArticle: null, photos: [] };
      return emptyRes;
    }

    const seenTitles = new Set<string>();
    const collected: WikiPhotoSuggestion[] = [];

    // 2. Dohvati glavnu sliku članka, slike iz članka i dodatnu Commons pretragu
    const [leadData, enImagesData, bsImagesData, commonsData] = await Promise.all([
      fetchWikiJson(
        `${host}/w/api.php?action=query&titles=${encodeURIComponent(
          articleTitle,
        )}&prop=pageimages&piprop=name&format=json&origin=*`,
        signal,
      ),
      fetchWikiJson(
        `${host}/w/api.php?action=query&titles=${encodeURIComponent(
          articleTitle,
        )}&generator=images&gimlimit=40&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`,
        signal,
      ),
      bsTitle && bsTitle !== articleTitle
        ? fetchWikiJson(
            `https://bs.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
              bsTitle,
            )}&generator=images&gimlimit=25&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`,
            signal,
          )
        : Promise.resolve(null),
      fetchWikiJson(
        `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
          `${articleTitle} filetype:bitmap`,
        )}&gsrlimit=18&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`,
        signal,
      ),
    ]);

    const leadFileName = Object.values(leadData?.query?.pages ?? {})[0]?.pageimage;
    if (leadFileName) {
      const leadInfo = await fetchWikiJson(
        `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          `File:${leadFileName}`,
        )}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1200&format=json&origin=*`,
        signal,
      );
      collected.push(
        ...filterAndMapWikiPages(Object.values(leadInfo?.query?.pages ?? {}), seenTitles),
      );
    }

    collected.push(
      ...filterAndMapWikiPages(Object.values(enImagesData?.query?.pages ?? {}), seenTitles),
    );
    collected.push(
      ...filterAndMapWikiPages(Object.values(bsImagesData?.query?.pages ?? {}), seenTitles),
    );
    collected.push(
      ...filterAndMapWikiPages(Object.values(commonsData?.query?.pages ?? {}), seenTitles),
    );

    const limited = collected.slice(0, 6);
    const result: WikiSearchResult =
      limited.length > 0
        ? { status: 'ok', matchedArticle: articleTitle, photos: limited }
        : { status: 'empty', matchedArticle: articleTitle, photos: [] };

    searchCache.set(cacheKey, result);
    return result;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      status: 'error',
      matchedArticle: null,
      photos: [],
      errorMessage: 'Wikipedia / Wikimedia Commons trenutno nije dostupan.',
    };
  }
}

/**
 * Komprimira korisničku sliku u lagani JPEG data URL za lokalnu demo pohranu.
 */
export function fileToCompressedDataUrl(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Učitavanje slike nije uspjelo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Odabrani fajl nije validna slika.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
