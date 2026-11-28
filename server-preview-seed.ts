import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { deflateSync } from "node:zlib";
import type { Database, MediaBucket } from "./artifacts/api-server/src/cloudflare/runtime.ts";

const PREVIEW_USER_ID = "00000000-0000-4000-8000-000000000001";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface PngTheme {
  top: [number, number, number];
  bottom: [number, number, number];
  accent: [number, number, number];
  glow: [number, number, number];
  variant?: "portrait" | "editorial" | "sunset" | "studio" | "night" | "emerald" | "avatar";
  seed?: number;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, "ascii");
  Buffer.from(data).copy(out, 8);
  const crcInput = out.subarray(4, 8 + data.length);
  out.writeUInt32BE(crc32(crcInput), 8 + data.length);
  return out;
}

function clampByte(value: number): number {
  return value <= 0 ? 0 : value >= 255 ? 255 : Math.round(value);
}

function makePng(width: number, height: number, theme: PngTheme): Uint8Array {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  const variant = theme.variant ?? "editorial";
  const phase = (theme.seed ?? 1) * 0.73;

  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    const ny = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x += 1) {
      const nx = x / Math.max(1, width - 1);
      const t = Math.min(1, Math.max(0, ny * 0.82 + nx * 0.18));
      let r = theme.top[0] * (1 - t) + theme.bottom[0] * t;
      let g = theme.top[1] * (1 - t) + theme.bottom[1] * t;
      let b = theme.top[2] * (1 - t) + theme.bottom[2] * t;

      const d1 = Math.hypot(nx - (0.28 + 0.12 * Math.sin(phase)), ny - 0.3);
      const d2 = Math.hypot(nx - (0.76 - 0.1 * Math.cos(phase)), ny - 0.72);
      const orb1 = Math.max(0, 1 - d1 * 2.1);
      const orb2 = Math.max(0, 1 - d2 * 1.9);
      r += (theme.glow[0] - r) * orb1 * 0.55 + (theme.accent[0] - r) * orb2 * 0.48;
      g += (theme.glow[1] - g) * orb1 * 0.55 + (theme.accent[1] - g) * orb2 * 0.48;
      b += (theme.glow[2] - b) * orb1 * 0.55 + (theme.accent[2] - b) * orb2 * 0.48;

      if (variant === "avatar") {
        const headDist = Math.hypot(nx - 0.5, ny - 0.37);
        const torsoDist = Math.hypot((nx - 0.5) * 0.85, (ny - 0.92) * 1.1);
        if (headDist < 0.19 || torsoDist < 0.35) {
          const soft = headDist < 0.19 ? 1 - headDist / 0.19 : 1 - torsoDist / 0.35;
          const lift = 0.25 + soft * 0.35;
          r = r * (1 - lift) + 255 * lift;
          g = g * (1 - lift) + 255 * lift;
          b = b * (1 - lift) + 255 * lift;
        }
      } else if (variant === "editorial" || variant === "studio") {
        const wave = 0.54 + 0.08 * Math.sin(nx * Math.PI * 2 + phase);
        if (ny > wave && ny < wave + 0.16) {
          const band = 1 - Math.abs(ny - (wave + 0.08)) / 0.08;
          r += (255 - r) * band * 0.18;
          g += (255 - g) * band * 0.18;
          b += (255 - b) * band * 0.18;
        }
        const ringDist = Math.abs(Math.hypot(nx - 0.5, ny - 0.44) - 0.21);
        if (ringDist < 0.014) {
          r += (255 - r) * 0.38;
          g += (255 - g) * 0.38;
          b += (255 - b) * 0.38;
        }
      } else if (variant === "portrait" || variant === "sunset") {
        const sun = Math.hypot(nx - 0.5, ny - 0.34);
        if (sun < 0.22) {
          const glow = Math.pow(1 - sun / 0.22, 1.4) * 0.65;
          r = r * (1 - glow) + theme.glow[0] * glow;
          g = g * (1 - glow) + theme.glow[1] * glow;
          b = b * (1 - glow) + theme.glow[2] * glow;
        }
        if (ny > 0.68 + 0.05 * Math.cos(nx * 5 + phase)) {
          r *= 0.72;
          g *= 0.74;
          b *= 0.8;
        }
      }

      const px = rowStart + 1 + x * 4;
      raw[px] = clampByte(r);
      raw[px + 1] = clampByte(g);
      raw[px + 2] = clampByte(b);
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

function sha256(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function makeUuid(suffix: string): string {
  return `00000000-0000-4000-8000-${suffix.padStart(12, "0")}`;
}

async function seedAsset(
  db: Database,
  media: MediaBucket,
  userId: string,
  suffix: string,
  objectKey: string,
  width: number,
  height: number,
  theme: PngTheme,
  createdAt: number,
): Promise<string> {
  const id = makeUuid(suffix);
  const png = makePng(width, height, theme);
  const digest = sha256(png);
  await media.put(objectKey, png, { httpMetadata: { contentType: "image/png" } });
  await db.prepare(`
    INSERT INTO user_media_assets (
      id, user_id, object_key, content_type, size, sha256, storage_scope, media_role, thumbnail_id, ready, created_at
    ) VALUES (?, ?, ?, 'image/png', ?, ?, 'public', 'media', NULL, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      object_key = excluded.object_key,
      size = excluded.size,
      sha256 = excluded.sha256,
      ready = 1
  `).bind(id, userId, objectKey, png.byteLength, digest, createdAt).run();
  return id;
}

export async function seedPreviewEnvironment(db: Database, media: MediaBucket): Promise<void> {
  const now = Date.now();
  const hour = 3_600_000;
  const day = 86_400_000;

  const users = [
    {
      id: PREVIEW_USER_ID,
      email: "monroecpr@gmail.com",
      username: "kiki",
      displayName: "Krysti",
      emailVerifiedAt: null,
      emailVerificationKnown: 1,
      bio: "Nurse by day · Philly hoops, late coffee & 35mm film",
      city: "Philly, US",
      birthday: "1998-04-12",
      interests: ["basketball", "nursing", "photography", "running"],
      profileNote: "Courtside tonight at 7pm — catch the highlight reel",
      avatarSuffix: "1001",
      coverSuffix: "1002",
      avatarTheme: { top: [29, 34, 48], bottom: [224, 122, 95], accent: [242, 204, 143], glow: [129, 178, 154], variant: "avatar" as const, seed: 1 },
      coverTheme: { top: [20, 33, 61], bottom: [252, 163, 17], accent: [229, 229, 229], glow: [108, 117, 125], variant: "sunset" as const, seed: 2 },
    },
    {
      id: makeUuid("2"),
      email: "cynthi@oldtime.example",
      username: "cynthia98",
      displayName: "Cynthi Vargas",
      emailVerifiedAt: now - 30 * day,
      emailVerificationKnown: 1,
      bio: "Studio mornings · Philly",
      city: "Philly, US",
      birthday: "1998-08-22",
      interests: ["photography", "fitness", "fashion"],
      profileNote: "Matcha run before noon?",
      avatarSuffix: "1003",
      avatarTheme: { top: [61, 90, 128], bottom: [152, 193, 217], accent: [238, 108, 77], glow: [224, 251, 252], variant: "avatar" as const, seed: 3 },
    },
    {
      id: makeUuid("3"),
      email: "jeff@oldtime.example",
      username: "jeffsardou",
      displayName: "Jeff Sardou",
      emailVerifiedAt: now - 40 * day,
      emailVerificationKnown: 1,
      bio: "Weekend markets & long runs",
      city: "Brooklyn, NY",
      birthday: "1996-02-11",
      interests: ["running", "basketball", "food"],
      profileNote: "Brunch spots open today",
      avatarSuffix: "1004",
      avatarTheme: { top: [45, 106, 79], bottom: [183, 228, 199], accent: [244, 162, 97], glow: [216, 243, 220], variant: "avatar" as const, seed: 4 },
    },
    {
      id: makeUuid("4"),
      email: "sephorah@oldtime.example",
      username: "sephorah",
      displayName: "Sephorah J.",
      emailVerifiedAt: now - 25 * day,
      emailVerificationKnown: 1,
      bio: "Creative direction & golden hour",
      city: "Paris / NYC",
      birthday: "1999-11-04",
      interests: ["design", "music", "travel"],
      profileNote: "New film roll back from the lab",
      avatarSuffix: "1005",
      avatarTheme: { top: [43, 45, 66], bottom: [141, 153, 174], accent: [239, 35, 60], glow: [237, 242, 244], variant: "avatar" as const, seed: 5 },
    },
    {
      id: makeUuid("5"),
      email: "memezar@oldtime.example",
      username: "memezar",
      displayName: "Meme Zar",
      emailVerifiedAt: now - 20 * day,
      emailVerificationKnown: 1,
      bio: "Minimal interiors & design boards",
      city: "Toronto, CA",
      birthday: "1997-06-18",
      interests: ["architecture", "photography", "coffee"],
      profileNote: "Saving space ideas all week",
      avatarSuffix: "1006",
      avatarTheme: { top: [109, 89, 122], bottom: [229, 107, 111], accent: [234, 172, 139], glow: [181, 101, 118], variant: "avatar" as const, seed: 6 },
    },
    {
      id: makeUuid("6"),
      email: "wink@oldtime.example",
      username: "winkwinkmedia",
      displayName: "winkwinkmedia",
      emailVerifiedAt: now - 15 * day,
      emailVerificationKnown: 1,
      bio: "Monochrome portraits & studio clips",
      city: "Los Angeles, US",
      birthday: "1995-09-30",
      interests: ["film", "photography", "music"],
      profileNote: "Editing tonight's drop",
      avatarSuffix: "1007",
      avatarTheme: { top: [24, 24, 27], bottom: [82, 82, 91], accent: [212, 212, 216], glow: [161, 161, 170], variant: "avatar" as const, seed: 7 },
    },
    {
      id: makeUuid("7"),
      email: "memeking@oldtime.example",
      username: "meme_king_99",
      displayName: "Meme_King_99",
      emailVerifiedAt: now - 18 * day,
      emailVerificationKnown: 1,
      bio: "Daily commentary & road trips",
      city: "Austin, US",
      birthday: "1999-01-15",
      interests: ["cars", "comedy", "nba"],
      profileNote: "",
      avatarSuffix: "1008",
      avatarTheme: { top: [217, 119, 6], bottom: [120, 53, 15], accent: [253, 224, 71], glow: [251, 191, 36], variant: "avatar" as const, seed: 8 },
    },
  ];

  const passwordSalt = "preview-salt-0001";
  const passwordHash = scryptSync("OldtimePreview2026!", passwordSalt, 64).toString("hex");

  const avatarAssetIds = new Map<string, string>();
  let coverAssetId = "";

  for (const user of users) {
    await db.prepare(`
      INSERT INTO users (
        id, email, username, display_name, account_type, professional_profile,
        is_private, privacy_initialized, password_salt, password_hash, created_at,
        is_virtual, email_verified_at, email_verification_known, followers_visible, following_visible
      ) VALUES (?, ?, ?, ?, 'personal', '{}', 0, 1, ?, ?, ?, 0, ?, ?, 1, 1)
      ON CONFLICT(id) DO NOTHING
    `).bind(
      user.id,
      user.email,
      user.username,
      user.displayName,
      passwordSalt,
      passwordHash,
      now - 60 * day,
      user.emailVerifiedAt,
      user.emailVerificationKnown,
    ).run();

    const avatarId = await seedAsset(
      db,
      media,
      user.id,
      user.avatarSuffix,
      `preview/avatar-${user.username}.png`,
      160,
      160,
      user.avatarTheme,
      now - 50 * day,
    );
    avatarAssetIds.set(user.id, avatarId);

    let userCoverRef: string | null = null;
    if (user.coverSuffix && user.coverTheme) {
      coverAssetId = await seedAsset(
        db,
        media,
        user.id,
        user.coverSuffix,
        `preview/cover-${user.username}.png`,
        560,
        240,
        user.coverTheme,
        now - 48 * day,
      );
      userCoverRef = `oldtime-media:${coverAssetId}`;
    }

    const stateJson = JSON.stringify({
      profile: {
        bio: user.bio,
        city: user.city,
        birthday: user.birthday,
        interests: user.interests,
        avatar: `oldtime-media:${avatarId}`,
        ...(userCoverRef ? { cover: userCoverRef } : {}),
        profileNote: user.profileNote,
        profileVisibility: { city: true, interests: true },
      },
      savedPostIds: [],
      savedAudioIds: [],
      profileCollections: [],
      callFeedback: [],
    });

    await db.prepare(`
      INSERT INTO account_state (user_id, data, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO NOTHING
    `).bind(user.id, stateJson, now - day).run();

    await db.prepare(`
      INSERT INTO discovery_people_fts (rowid, username, display_name)
      SELECT rowid, username, display_name FROM users WHERE id = ?
      AND NOT EXISTS (SELECT 1 FROM discovery_people_fts WHERE username = users.username)
    `).bind(user.id).run().catch(() => {});
  }

  // Relationships & Close Friends
  const otherUsers = users.slice(1);
  for (let i = 0; i < otherUsers.length; i += 1) {
    const other = otherUsers[i];
    await db.prepare("INSERT OR IGNORE INTO user_follows (follower_id, followed_id, created_at) VALUES (?, ?, ?)")
      .bind(PREVIEW_USER_ID, other.id, now - (20 - i) * day).run();
    await db.prepare("INSERT OR IGNORE INTO user_follows (follower_id, followed_id, created_at) VALUES (?, ?, ?)")
      .bind(other.id, PREVIEW_USER_ID, now - (18 - i) * day).run();

    const [low, high] = PREVIEW_USER_ID < other.id ? [PREVIEW_USER_ID, other.id] : [other.id, PREVIEW_USER_ID];
    if (i < 5) {
      await db.prepare("INSERT OR IGNORE INTO friendships (member_low_id, member_high_id, created_at) VALUES (?, ?, ?)")
        .bind(low, high, now - (15 - i) * day).run();
    }
    if (i < 3) {
      await db.prepare("INSERT OR IGNORE INTO close_friend_members (owner_id, member_id, created_at) VALUES (?, ?, ?)")
        .bind(PREVIEW_USER_ID, other.id, now - (10 - i) * day).run();
    }
  }

  // Posts: 8 varied profile pins for @kiki + 5 rich posts from friends
  const postSpecs = [
    {
      suffix: "2001",
      authorId: PREVIEW_USER_ID,
      text: "Golden hour warmups before tip-off in South Philly. Best light all week.",
      createdAt: now - 2 * hour,
      media: { suffix: "3001", w: 300, h: 430, theme: { top: [244, 114, 182], bottom: [79, 70, 229], accent: [251, 191, 36], glow: [253, 186, 116], variant: "sunset" as const, seed: 11 } },
    },
    {
      suffix: "2002",
      authorId: PREVIEW_USER_ID,
      text: "Espresso tonic + linen sketchbook corner. Keeping the morning slow before rounds.",
      createdAt: now - 8 * hour,
      media: { suffix: "3002", w: 320, h: 320, theme: { top: [231, 229, 228], bottom: [120, 113, 108], accent: [180, 83, 9], glow: [254, 243, 199], variant: "editorial" as const, seed: 12 } },
    },
    {
      suffix: "2003",
      authorId: PREVIEW_USER_ID,
      text: "35mm rooftop frames over Center City after the rain cleared.",
      createdAt: now - 1 * day,
      media: { suffix: "3003", w: 280, h: 460, theme: { top: [15, 23, 42], bottom: [51, 65, 85], accent: [56, 189, 248], glow: [244, 63, 94], variant: "portrait" as const, seed: 13 } },
    },
    {
      suffix: "2004",
      authorId: PREVIEW_USER_ID,
      text: "Post-shift reminder: protect your peace, hydrate, and save time for the people who show up.",
      createdAt: now - 2 * day,
      media: null,
    },
    {
      suffix: "2005",
      authorId: PREVIEW_USER_ID,
      text: "Studio ceramics & warm terracotta shelves from the Rittenhouse weekend market.",
      createdAt: now - 3 * day,
      media: { suffix: "3005", w: 320, h: 400, theme: { top: [154, 52, 18], bottom: [251, 146, 60], accent: [254, 215, 170], glow: [255, 247, 237], variant: "studio" as const, seed: 14 } },
    },
    {
      suffix: "2006",
      authorId: PREVIEW_USER_ID,
      text: "Emerald courtside sneakers & tunnel fit check.",
      createdAt: now - 4 * day,
      media: { suffix: "3006", w: 300, h: 370, theme: { top: [6, 78, 59], bottom: [16, 185, 129], accent: [250, 204, 21], glow: [167, 243, 208], variant: "editorial" as const, seed: 15 } },
    },
    {
      suffix: "2007",
      authorId: PREVIEW_USER_ID,
      text: "Sunday night vinyl stack & warm lamp glow.",
      createdAt: now - 5 * day,
      media: { suffix: "3007", w: 320, h: 320, theme: { top: [88, 28, 135], bottom: [236, 72, 153], accent: [253, 224, 71], glow: [192, 132, 252], variant: "portrait" as const, seed: 16 } },
    },
    {
      suffix: "2008",
      authorId: PREVIEW_USER_ID,
      text: "Old film draft from last summer along the Schuylkill River trail.",
      createdAt: now - 9 * day,
      archivedAt: now - 2 * day,
      media: { suffix: "3008", w: 300, h: 420, theme: { top: [30, 58, 138], bottom: [147, 197, 253], accent: [255, 255, 255], glow: [96, 165, 250], variant: "sunset" as const, seed: 17 } },
    },
    // Friends' posts for feed, Explore, and Saved board
    {
      suffix: "2011",
      authorId: makeUuid("2"),
      text: "Pink steering wheel cover + double capture road trip vibes #DatingHumor",
      createdAt: now - 1 * hour,
      media: { suffix: "3011", w: 420, h: 340, theme: { top: [55, 65, 81], bottom: [236, 72, 153], accent: [249, 168, 212], glow: [243, 244, 246], variant: "portrait" as const, seed: 21 } },
    },
    {
      suffix: "2012",
      authorId: makeUuid("3"),
      text: "Morning harvest bowls after a 10K loop around the park.",
      createdAt: now - 4 * hour,
      media: { suffix: "3012", w: 320, h: 440, theme: { top: [101, 163, 13], bottom: [217, 119, 6], accent: [254, 240, 138], glow: [236, 252, 203], variant: "studio" as const, seed: 22 } },
    },
    {
      suffix: "2013",
      authorId: makeUuid("4"),
      text: "Royal blue evening drape in the garden before sunset.",
      createdAt: now - 11 * hour,
      media: { suffix: "3013", w: 300, h: 450, theme: { top: [30, 58, 138], bottom: [17, 24, 39], accent: [147, 197, 253], glow: [224, 242, 254], variant: "portrait" as const, seed: 23 } },
    },
    {
      suffix: "2014",
      authorId: makeUuid("5"),
      text: "Clean desk geometry, framed prints, and afternoon light.",
      createdAt: now - 18 * hour,
      media: { suffix: "3014", w: 320, h: 420, theme: { top: [245, 245, 244], bottom: [168, 162, 158], accent: [180, 83, 9], glow: [255, 255, 255], variant: "editorial" as const, seed: 24 } },
    },
    {
      suffix: "2015",
      authorId: makeUuid("6"),
      text: "Monochrome portrait series — volume 04 now live.",
      createdAt: now - 26 * hour,
      media: { suffix: "3015", w: 300, h: 430, theme: { top: [24, 24, 27], bottom: [161, 161, 170], accent: [244, 244, 245], glow: [212, 212, 216], variant: "portrait" as const, seed: 25 } },
    },
    {
      suffix: "2021",
      authorId: makeUuid("2"),
      text: "Drop your favorite weekend run routes around Philly — putting together a Sunday morning crew.",
      destination: "community" as const,
      createdAt: now - 4 * hour,
      media: { suffix: "3021", w: 360, h: 420, theme: { top: [17, 24, 39], bottom: [59, 130, 246], accent: [250, 204, 21], glow: [255, 255, 255], variant: "editorial" as const, seed: 31 } },
    },
    {
      suffix: "2022",
      authorId: makeUuid("3"),
      text: "Best late-night ramen spots near Center City after shifts? Need recommendations.",
      destination: "community" as const,
      createdAt: now - 7 * hour,
    },
  ];

  for (const spec of postSpecs) {
    const postId = makeUuid(spec.suffix);
    const destination = "destination" in spec && spec.destination ? spec.destination : "main";
    await db.prepare(`
      INSERT INTO posts (
        id, author_id, text, visibility, destination, created_at, meaningful, comments_enabled, likes_visible, archived_at
      ) VALUES (?, ?, ?, 'public', ?, ?, 1, 1, 1, ?)
      ON CONFLICT(id) DO UPDATE SET destination = excluded.destination
    `).bind(postId, spec.authorId, spec.text, destination, spec.createdAt, spec.archivedAt ?? null).run();

    if (spec.media) {
      const mediaId = await seedAsset(
        db,
        media,
        spec.authorId,
        spec.media.suffix,
        `preview/post-${spec.suffix}.png`,
        spec.media.w,
        spec.media.h,
        spec.media.theme,
        spec.createdAt,
      );
      await db.prepare("INSERT OR IGNORE INTO post_media_assets (post_id, media_id, position) VALUES (?, ?, 0)")
        .bind(postId, mediaId).run();
    }

    if (!spec.archivedAt) {
      await db.prepare(`
        INSERT OR IGNORE INTO discovery_documents (post_id, body, topic_text, tags, pipeline_version, updated_at)
        VALUES (?, ?, 'lifestyle basketball photography design', '["lifestyle","philly","creative"]', 1, ?)
      `).bind(postId, spec.text, spec.createdAt).run().catch(() => {});
    }

    const resId = makeUuid(`5${spec.suffix.slice(-3)}`);
    await db.prepare(`
      INSERT OR IGNORE INTO analytics_resources (id, owner_id, source_id, kind, title, is_public, published_at, created_at)
      VALUES (?, ?, ?, 'post', ?, 1, ?, ?)
    `).bind(resId, spec.authorId, postId, spec.text.slice(0, 80), spec.createdAt, spec.createdAt).run().catch(() => {});
  }

  // Likes, Saves & Reposts for engaging counters + Saved board
  const likedPairs: Array<[string, string]> = [
    [makeUuid("2"), makeUuid("2001")],
    [makeUuid("3"), makeUuid("2001")],
    [makeUuid("4"), makeUuid("2001")],
    [makeUuid("5"), makeUuid("2002")],
    [makeUuid("6"), makeUuid("2003")],
    [PREVIEW_USER_ID, makeUuid("2011")],
    [PREVIEW_USER_ID, makeUuid("2012")],
    [makeUuid("3"), makeUuid("2011")],
    [makeUuid("4"), makeUuid("2011")],
  ];
  for (let i = 0; i < likedPairs.length; i += 1) {
    const [uid, pid] = likedPairs[i];
    await db.prepare("INSERT OR IGNORE INTO post_likes (user_id, post_id, created_at) VALUES (?, ?, ?)")
      .bind(uid, pid, now - (i + 1) * 900_000).run();
  }
  for (const pid of [makeUuid("2011"), makeUuid("2012"), makeUuid("2013")]) {
    await db.prepare("INSERT OR IGNORE INTO post_saves (user_id, post_id) VALUES (?, ?)")
      .bind(PREVIEW_USER_ID, pid).run();
  }
  await db.prepare("INSERT OR IGNORE INTO post_reposts (post_id, user_id, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .bind(makeUuid("2013"), PREVIEW_USER_ID, "Evening palette goals", now - 3 * hour, now - 3 * hour).run();
  await db.prepare("INSERT OR IGNORE INTO post_reposts (post_id, user_id, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .bind(makeUuid("2001"), makeUuid("2"), "Courtside energy!", now - hour, now - hour).run();

  // Comments + replies + reactions so Comment Drawer opens with lively conversation
  const comments = [
    { id: makeUuid("4001"), postId: makeUuid("2011"), userId: makeUuid("7"), parentId: null, body: "Haha that pink wheel is something else! #DatingHumor indeed", age: 60_000 },
    { id: makeUuid("4002"), postId: makeUuid("2011"), userId: makeUuid("4"), parentId: null, body: "Wait is that cover actually comfortable? Asking for a friend", age: 3 * 60_000 },
    { id: makeUuid("4003"), postId: makeUuid("2011"), userId: makeUuid("3"), parentId: null, body: "The dual capture is perfect lol. Double trouble.", age: 5 * 60_000 },
    { id: makeUuid("4004"), postId: makeUuid("2011"), userId: makeUuid("5"), parentId: null, body: "This is the car date we all need right now", age: 7 * 60_000 },
    { id: makeUuid("4005"), postId: makeUuid("2011"), userId: makeUuid("6"), parentId: null, body: "Need to know where you got that cover", age: 10 * 60_000 },
    { id: makeUuid("4006"), postId: makeUuid("2011"), userId: makeUuid("2"), parentId: makeUuid("4002"), body: "Lowkey super plush on cold mornings!", age: 2 * 60_000 },
    { id: makeUuid("4007"), postId: makeUuid("2001"), userId: makeUuid("2"), parentId: null, body: "Save me a seat by the baseline!", age: 45 * 60_000 },
    { id: makeUuid("4008"), postId: makeUuid("2001"), userId: makeUuid("3"), parentId: null, body: "That sunset glow on the court is unreal.", age: 30 * 60_000 },
    { id: makeUuid("4009"), postId: makeUuid("2001"), userId: makeUuid("4"), parentId: makeUuid("4007"), body: "See you both at 7!", age: 20 * 60_000 },
    { id: makeUuid("4010"), postId: makeUuid("2002"), userId: makeUuid("5"), parentId: null, body: "Love the tones on this one.", age: 4 * hour },
  ];
  for (const c of comments) {
    await db.prepare(`
      INSERT OR IGNORE INTO post_comments (id, post_id, user_id, parent_id, body, created_at, meaningful)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).bind(c.id, c.postId, c.userId, c.parentId, c.body, now - c.age).run();
  }
  await db.prepare("INSERT OR IGNORE INTO post_comment_reactions (comment_id, user_id, reaction, created_at) VALUES (?, ?, 'like', ?)")
    .bind(makeUuid("4001"), PREVIEW_USER_ID, now - 30_000).run();
  await db.prepare("INSERT OR IGNORE INTO post_comment_reactions (comment_id, user_id, reaction, created_at) VALUES (?, ?, 'like', ?)")
    .bind(makeUuid("4007"), PREVIEW_USER_ID, now - 10 * 60_000).run();
  await db.prepare("INSERT OR IGNORE INTO post_comment_reactions (comment_id, user_id, reaction, created_at) VALUES (?, ?, 'like', ?)")
    .bind(makeUuid("4007"), makeUuid("3"), now - 9 * 60_000).run();

  // Active 24h Stories for Stories library
  const storySpecs = [
    { suffix: "6001", authorId: makeUuid("2"), text: "Morning studio check-in", age: 2 * hour, mediaSuffix: "6101", theme: { top: [190, 24, 93], bottom: [30, 41, 59], accent: [251, 146, 60], glow: [253, 164, 175], variant: "portrait" as const, seed: 31 } },
    { suffix: "6002", authorId: makeUuid("3"), text: "Post-run market spread", age: 3 * hour, mediaSuffix: "6102", theme: { top: [101, 163, 13], bottom: [69, 26, 3], accent: [250, 204, 21], glow: [217, 249, 157], variant: "studio" as const, seed: 32 } },
    { suffix: "6003", authorId: makeUuid("4"), text: "Blue hour in the courtyard", age: 5 * hour, mediaSuffix: "6103", theme: { top: [29, 78, 216], bottom: [15, 23, 42], accent: [125, 211, 252], glow: [224, 242, 254], variant: "portrait" as const, seed: 33 } },
    { suffix: "6004", authorId: makeUuid("5"), text: "Studio corner reset", age: 6 * hour, mediaSuffix: "6104", theme: { top: [214, 211, 209], bottom: [87, 83, 78], accent: [217, 119, 6], glow: [250, 250, 249], variant: "editorial" as const, seed: 34 } },
    { suffix: "6005", authorId: makeUuid("6"), text: "35mm contact sheet", age: 9 * hour, mediaSuffix: "6105", theme: { top: [24, 24, 27], bottom: [113, 113, 122], accent: [244, 244, 245], glow: [228, 228, 231], variant: "portrait" as const, seed: 35 } },
    { suffix: "6006", authorId: PREVIEW_USER_ID, text: "Philly tunnel walk", age: hour, mediaSuffix: "6106", theme: { top: [17, 24, 39], bottom: [225, 29, 72], accent: [251, 191, 36], glow: [244, 114, 182], variant: "sunset" as const, seed: 36 } },
  ];
  for (const st of storySpecs) {
    const storyId = makeUuid(st.suffix);
    const objectKey = `preview/story-${st.suffix}.png`;
    await seedAsset(db, media, st.authorId, st.mediaSuffix, objectKey, 360, 560, st.theme, now - st.age);
    await db.prepare(`
      INSERT OR IGNORE INTO stories (
        id, author_id, text, visibility, media_path, media_type, media_ready,
        saved_to_profile, comments_enabled, created_at, expires_at, archive_enabled
      ) VALUES (?, ?, ?, 'public', ?, 'photo', 1, 0, 1, ?, ?, 1)
    `).bind(storyId, st.authorId, st.text, objectKey, now - st.age, now + 22 * hour).run();
  }

  // Chats: DM with @cynthia98 (plus shared photo), DM with @jeffsardou, DM with @sephorah, Group chat
  const chatSpecs = [
    {
      id: makeUuid("7001"),
      createdBy: PREVIEW_USER_ID,
      title: "",
      members: [PREVIEW_USER_ID, makeUuid("2")],
      messages: [
        { id: makeUuid("8001"), authorId: makeUuid("2"), kind: "text", body: "Are we still meeting courtside before 7?", age: 35 * 60_000 },
        { id: makeUuid("8002"), authorId: PREVIEW_USER_ID, kind: "text", body: "Yes! Grabbing iced lattes on 18th first.", age: 28 * 60_000 },
        {
          id: makeUuid("8003"),
          authorId: makeUuid("2"),
          kind: "photo",
          body: "Look at the sky from the roof right now",
          age: 18 * 60_000,
          mediaSuffix: "8101",
          theme: { top: [249, 115, 22], bottom: [79, 70, 229], accent: [254, 240, 138], glow: [253, 186, 116], variant: "sunset" as const, seed: 41 },
        },
        { id: makeUuid("8004"), authorId: PREVIEW_USER_ID, kind: "text", body: "Unreal colors — see you in 15!", age: 12 * 60_000 },
      ],
    },
    {
      id: makeUuid("7002"),
      createdBy: makeUuid("3"),
      title: "",
      members: [PREVIEW_USER_ID, makeUuid("3")],
      messages: [
        { id: makeUuid("8005"), authorId: makeUuid("3"), kind: "text", body: "Drop that weekend playlist when you get a minute.", age: 3 * hour },
      ],
    },
    {
      id: makeUuid("7003"),
      createdBy: makeUuid("4"),
      title: "",
      members: [PREVIEW_USER_ID, makeUuid("4")],
      messages: [
        { id: makeUuid("8006"), authorId: makeUuid("4"), kind: "text", body: "Sent you the film scans from Sunday!", age: 6 * hour },
      ],
    },
    {
      id: makeUuid("7004"),
      createdBy: PREVIEW_USER_ID,
      title: "Philly Run Club",
      members: [PREVIEW_USER_ID, makeUuid("2"), makeUuid("3")],
      messages: [
        { id: makeUuid("8007"), authorId: makeUuid("3"), kind: "text", body: "Saturday 8:30am Art Museum steps?", age: 9 * hour },
        { id: makeUuid("8008"), authorId: makeUuid("2"), kind: "text", body: "Count me in!", age: 8 * hour },
      ],
    },
  ];

  for (const chat of chatSpecs) {
    const latest = chat.messages[chat.messages.length - 1];
    const updated = now - latest.age;
    await db.prepare(`
      INSERT OR IGNORE INTO chat_conversations (id, created_by, title, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(chat.id, chat.createdBy, chat.title, now - 5 * day, updated).run();

    for (const memberId of chat.members) {
      await db.prepare(`
        INSERT OR IGNORE INTO chat_members (conversation_id, user_id, joined_at, last_read_at, state)
        VALUES (?, ?, ?, ?, '{}')
      `).bind(chat.id, memberId, now - 5 * day, now - 10 * 60_000).run();
    }

    for (const msg of chat.messages) {
      await db.prepare(`
        INSERT OR IGNORE INTO chat_messages (id, conversation_id, author_id, kind, body, metadata, created_at)
        VALUES (?, ?, ?, ?, ?, '{}', ?)
      `).bind(msg.id, chat.id, msg.authorId, msg.kind, msg.body, now - msg.age).run();

      if (msg.mediaSuffix && msg.theme) {
        const assetId = await seedAsset(
          db,
          media,
          msg.authorId,
          msg.mediaSuffix,
          `preview/chat-${msg.id}.png`,
          420,
          300,
          msg.theme,
          now - msg.age,
        );
        await db.prepare("INSERT OR IGNORE INTO chat_message_media (message_id, media_id, position) VALUES (?, ?, 0)")
          .bind(msg.id, assetId).run();
      }
    }
  }
}

export async function handlePreviewSession(db: Database): Promise<Response> {
  const user = await db.prepare(`
    SELECT id, email, username, display_name, created_at, email_verified_at, email_verification_known,
      followers_visible, following_visible
    FROM users WHERE id = ? AND is_virtual = 0 LIMIT 1
  `).bind(PREVIEW_USER_ID).first<{
    id: string;
    email: string;
    username: string;
    display_name: string;
    created_at: number;
    email_verified_at: number | null;
    email_verification_known: number;
    followers_visible: number;
    following_visible: number;
  }>();

  if (!user) {
    return new Response(JSON.stringify({ error: "Preview account unavailable." }), {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const accessToken = randomBytes(32).toString("base64url");
  await db.prepare(`
    INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).bind(randomUUID(), user.id, sha256(accessToken), now, expiresAt).run();

  return new Response(JSON.stringify({
    accessToken,
    tokenType: "Bearer",
    expiresAt,
    account: {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      email: user.email,
      emailVerified: user.email_verified_at ? true : user.email_verification_known === 1 ? false : null,
      profileListVisibility: {
        followers: user.followers_visible ? "public" : "private",
        following: user.following_visible ? "public" : "private",
      },
      joinedAt: user.created_at,
    },
  }), {
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
