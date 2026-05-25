/**
 * Seeds the database from `scripts/data/manifest.json` (produced by `npm run scrape`):
 * creates a few login-capable demo users, uploads each image to UploadThing, and
 * inserts Pin rows owned round-robin by those users.
 *
 *   npm run seed
 *   npm run seed -- --reset   # remove demo users' existing pins first
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { UTApi, UTFile } from "uploadthing/server";
import { auth } from "@/lib/auth";
import db from "@/lib/db";

type ManifestEntry = {
  file: string;
  title: string;
  description: string | null;
  category: string;
  width: number;
  height: number;
  source: "pinterest" | "picsum";
  sourceUrl?: string;
};

const DATA_DIR = path.join(process.cwd(), "scripts", "data");

const DEMO_USERS = [
  {
    name: "Maya Rivera",
    email: "maya@zuntra.demo",
    password: "demo-password-123",
    username: "maya",
    bio: "Designer collecting visual inspiration.",
  },
  {
    name: "Leo Tanaka",
    email: "leo@zuntra.demo",
    password: "demo-password-123",
    username: "leo",
    bio: "Photographer & traveler.",
  },
  {
    name: "Aria Khan",
    email: "aria@zuntra.demo",
    password: "demo-password-123",
    username: "aria",
    bio: "Food, home and the little things.",
  },
  {
    name: "Noah Bennett",
    email: "noah@zuntra.demo",
    password: "demo-password-123",
    username: "noah",
    bio: "Fitness and the great outdoors.",
  },
];

function mimeFromFile(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/jpeg";
}

async function ensureUser(u: (typeof DEMO_USERS)[number]) {
  const existing = await db.user.findUnique({ where: { email: u.email } });
  if (!existing) {
    await auth.api.signUpEmail({
      body: { name: u.name, email: u.email, password: u.password },
    });
  }
  const user = await db.user.findUnique({ where: { email: u.email } });
  if (!user) throw new Error(`Failed to create/find user ${u.email}`);
  try {
    await db.user.update({
      where: { id: user.id },
      data: { username: u.username, bio: u.bio },
    });
  } catch {
    // username may already be taken by a real account; bio-only update.
    await db.user.update({ where: { id: user.id }, data: { bio: u.bio } });
  }
  return user.id;
}

async function main() {
  const reset = process.argv.includes("--reset");

  let manifest: ManifestEntry[];
  try {
    manifest = JSON.parse(
      await readFile(path.join(DATA_DIR, "manifest.json"), "utf8"),
    );
  } catch {
    console.error(
      "No manifest found at scripts/data/manifest.json. Run `npm run scrape` first.",
    );
    process.exit(1);
  }

  console.log(`Manifest: ${manifest.length} images`);

  const utapi = new UTApi();
  const userIds: string[] = [];
  for (const u of DEMO_USERS) {
    userIds.push(await ensureUser(u));
  }
  console.log(`Demo users ready: ${userIds.length}`);

  if (reset) {
    const old = await db.pin.findMany({
      where: { userId: { in: userIds } },
      select: { id: true, imageKey: true },
    });
    if (old.length) {
      await utapi
        .deleteFiles(old.map((p) => p.imageKey).filter(Boolean))
        .catch(() => {});
      await db.pin.deleteMany({ where: { userId: { in: userIds } } });
      console.log(`Reset: removed ${old.length} existing pins`);
    }
  }

  let inserted = 0;
  let failed = 0;
  for (let i = 0; i < manifest.length; i++) {
    const entry = manifest[i];
    try {
      const buffer = await readFile(path.join(DATA_DIR, entry.file));
      const upload = new UTFile([buffer], path.basename(entry.file), {
        type: mimeFromFile(entry.file),
      });
      const [res] = await utapi.uploadFiles([upload]);
      if (res.error || !res.data) {
        failed++;
        console.warn(
          `  ⚠️  upload failed: ${entry.file} (${res.error?.message})`,
        );
        continue;
      }
      await db.pin.create({
        data: {
          title: entry.title,
          description: entry.description,
          imageUrl: res.data.ufsUrl ?? res.data.url,
          imageKey: res.data.key,
          width: entry.width,
          height: entry.height,
          category: entry.category,
          userId: userIds[i % userIds.length],
        },
      });
      inserted++;
      if (inserted % 10 === 0) console.log(`  …${inserted} pins inserted`);
    } catch (err) {
      failed++;
      console.warn(`  ⚠️  ${entry.file}: ${(err as Error).message}`);
    }
  }

  console.log(`\nDone. Inserted ${inserted} pins, ${failed} failed.`);
  console.log(`Demo login: ${DEMO_USERS[0].email} / ${DEMO_USERS[0].password}`);
  await db.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await db.$disconnect();
  process.exit(1);
});
