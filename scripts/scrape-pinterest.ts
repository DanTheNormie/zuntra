/**
 * Scrapes images from Pinterest (one search per app category) into
 * `scripts/data/images/<Category>/` and writes `scripts/data/manifest.json`.
 *
 * Pinterest's web "resource" endpoint is unofficial and may rate-limit or block.
 * Whenever a category comes up short, we top up from Picsum so the dataset is
 * always usable. This is for local/dev seeding only.
 *
 *   npm run scrape -- --per-category 8
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { CATEGORIES } from "../src/lib/constants";

type ManifestEntry = {
  file: string; // relative to scripts/data, e.g. "images/Food/ab12.jpg"
  title: string;
  description: string | null;
  category: string;
  width: number;
  height: number;
  source: "pinterest" | "picsum";
  sourceUrl?: string;
};

const DATA_DIR = path.join(process.cwd(), "scripts", "data");
const IMAGES_DIR = path.join(DATA_DIR, "images");

// Richer search phrases than the bare category name.
const KEYWORD_MAP: Record<string, string> = {
  Art: "art illustration",
  Photography: "photography",
  Design: "graphic design inspiration",
  Food: "food recipes",
  Travel: "travel destinations",
  Fashion: "fashion outfits",
  Tech: "technology gadgets",
  Nature: "nature landscape",
  Home: "home decor interior",
  Fitness: "fitness workout",
};

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

function parseArgs() {
  const args = process.argv.slice(2);
  let perCategory = 8;
  let out = IMAGES_DIR;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--per-category") perCategory = Number(args[++i]) || 8;
    else if (args[i] === "--out") out = path.resolve(args[++i]);
  }
  return { perCategory, out };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function slugId(input: string) {
  return createHash("sha1").update(input).digest("hex").slice(0, 12);
}

function extFromUrl(url: string, contentType?: string | null) {
  if (contentType?.includes("png")) return "png";
  if (contentType?.includes("webp")) return "webp";
  if (contentType?.includes("gif")) return "gif";
  const m = url.match(/\.(jpe?g|png|webp|gif)(?:\?|$)/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "jpg";
}

async function downloadTo(url: string, destAbs: string) {
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT } });
  if (!res.ok) throw new Error(`download ${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(destAbs, buf);
  return res.headers.get("content-type");
}

type PinResult = {
  id?: string;
  grid_title?: string;
  title?: string;
  description?: string;
  images?: { orig?: { url: string; width: number; height: number } };
};

async function searchPinterest(
  query: string,
  limit: number,
): Promise<PinResult[]> {
  const data = JSON.stringify({
    options: { query, scope: "pins", page_size: Math.max(limit * 2, 25) },
    context: {},
  });
  const params = new URLSearchParams({
    source_url: `/search/pins/?q=${encodeURIComponent(query)}`,
    data,
  });
  const url = `https://www.pinterest.com/resource/BaseSearchResource/get/?${params}`;

  const res = await fetch(url, {
    headers: {
      "user-agent": USER_AGENT,
      accept: "application/json, text/javascript, */*; q=0.01",
      "accept-language": "en-US,en;q=0.9",
      "x-requested-with": "XMLHttpRequest",
      "x-pinterest-pws-handler": "www/search/[scope].js",
      referer: `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`,
    },
  });
  if (!res.ok) throw new Error(`pinterest search ${res.status}`);
  const json = (await res.json()) as {
    resource_response?: { data?: { results?: PinResult[] } };
  };
  const results = json.resource_response?.data?.results ?? [];
  return results.filter((r) => r.images?.orig?.url);
}

async function scrapeCategoryFromPinterest(
  category: string,
  query: string,
  perCategory: number,
  outDir: string,
): Promise<ManifestEntry[]> {
  const results = await searchPinterest(query, perCategory);
  const entries: ManifestEntry[] = [];
  for (const r of results) {
    if (entries.length >= perCategory) break;
    const orig = r.images?.orig;
    if (!orig?.url || !orig.width || !orig.height) continue;
    const id = r.id ?? slugId(orig.url);
    const ext = extFromUrl(orig.url);
    const rel = path.join("images", category, `${id}.${ext}`);
    try {
      await downloadTo(orig.url, path.join(outDir, "..", rel));
    } catch {
      continue;
    }
    entries.push({
      file: rel,
      title: (r.grid_title || r.title || `${category} idea`).slice(0, 140),
      description: r.description?.trim()
        ? r.description.trim().slice(0, 2000)
        : null,
      category,
      width: orig.width,
      height: orig.height,
      source: "pinterest",
      sourceUrl: orig.url,
    });
    await sleep(250);
  }
  return entries;
}

async function topUpFromPicsum(
  category: string,
  count: number,
  startIndex: number,
  outDir: string,
): Promise<ManifestEntry[]> {
  // Varied dimensions so the masonry layout looks natural.
  const sizes: Array<[number, number]> = [
    [600, 800],
    [600, 900],
    [600, 600],
    [600, 750],
    [600, 1050],
  ];
  const entries: ManifestEntry[] = [];
  for (let i = 0; i < count; i++) {
    const idx = startIndex + i;
    const [w, h] = sizes[idx % sizes.length];
    const seed = `${category}-${idx}`;
    const url = `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`;
    const rel = path.join("images", category, `picsum-${slugId(seed)}.jpg`);
    try {
      await downloadTo(url, path.join(outDir, "..", rel));
    } catch {
      continue;
    }
    entries.push({
      file: rel,
      title: `${category} #${idx + 1}`,
      description: `A ${category.toLowerCase()} inspiration pin.`,
      category,
      width: w,
      height: h,
      source: "picsum",
      sourceUrl: url,
    });
  }
  return entries;
}

async function main() {
  const { perCategory, out } = parseArgs();
  const manifest: ManifestEntry[] = [];

  for (const category of CATEGORIES) {
    await mkdir(path.join(IMAGES_DIR, category), { recursive: true });
    const query = KEYWORD_MAP[category] ?? category;

    let entries: ManifestEntry[] = [];
    try {
      entries = await scrapeCategoryFromPinterest(
        category,
        query,
        perCategory,
        out,
      );
    } catch (err) {
      console.warn(
        `  ⚠️  ${category}: Pinterest failed (${(err as Error).message})`,
      );
    }

    const pinterestCount = entries.length;
    if (entries.length < perCategory) {
      const fallback = await topUpFromPicsum(
        category,
        perCategory - entries.length,
        pinterestCount,
        out,
      );
      entries = entries.concat(fallback);
    }

    manifest.push(...entries);
    const picsumCount = entries.length - pinterestCount;
    console.log(
      `✓ ${category}: pinterest ${pinterestCount}, picsum ${picsumCount}`,
    );
    await sleep(500);
  }

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  console.log(
    `\nWrote ${manifest.length} entries to scripts/data/manifest.json`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
