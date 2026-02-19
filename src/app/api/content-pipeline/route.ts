import { NextResponse } from "next/server";
import { readdir, stat, readFile } from "fs/promises";
import { existsSync } from "fs";
import { join, extname } from "path";
import { homedir } from "os";
import { getGitHubUsername } from "@/lib/auth";

async function getContentDirs(): Promise<{ path: string; type: string }[]> {
  const username = await getGitHubUsername();

  if (username) {
    const configPath = join(homedir(), ".claw-config", `${username}.json`);
    if (existsSync(configPath)) {
      try {
        const configContent = await readFile(configPath, "utf-8");
        const config = JSON.parse(configContent);
        if (config.contentDirs && Array.isArray(config.contentDirs)) {
          return config.contentDirs;
        }
      } catch {}
    }
  }

  const raw = process.env.CONTENT_DIRS;
  if (raw) {
    try { return JSON.parse(raw); } catch {}
  }
  return [];
}

interface ContentItem {
  title: string;
  type: string;
  path: string;
  modified: string;
  stage: "idea" | "draft" | "review" | "published";
  size: number;
}

function inferStage(filename: string, content: string, size: number): ContentItem["stage"] {
  const lower = filename.toLowerCase() + " " + content.toLowerCase().slice(0, 500);
  if (lower.includes("published") || lower.includes("final")) return "published";
  if (lower.includes("review") || lower.includes("ready")) return "review";
  if (lower.includes("draft") || size > 2000) return "draft";
  return "idea";
}

function cleanTitle(filename: string): string {
  return filename.replace(/\.(md|txt|docx|pdf)$/i, "").replace(/[-_]/g, " ").trim();
}

async function scanDir(dir: string, type: string): Promise<ContentItem[]> {
  if (!existsSync(dir)) return [];
  const items: ContentItem[] = [];

  try {
    const entries = await readdir(dir);
    for (const entry of entries) {
      const ext = extname(entry).toLowerCase();
      if (![".md", ".txt", ".docx", ".pdf"].includes(ext)) continue;

      const fullPath = join(dir, entry);
      const fileStat = await stat(fullPath).catch(() => null);
      if (!fileStat || !fileStat.isFile()) continue;

      let content = "";
      if (ext === ".md" || ext === ".txt") {
        try { content = await readFile(fullPath, "utf-8"); } catch {}
      }

      items.push({
        title: cleanTitle(entry),
        type,
        path: fullPath,
        modified: fileStat.mtime.toISOString(),
        stage: inferStage(entry, content, fileStat.size),
        size: fileStat.size,
      });
    }
  } catch {}

  return items;
}

export async function GET() {
  try {
    const dirs = await getContentDirs();
    if (dirs.length === 0) {
      return NextResponse.json({ total: 0, columns: { idea: [], draft: [], review: [], published: [] }, note: "Create ~/.claw-config/{username}.json with contentDirs to enable content pipeline" });
    }

    const allItems: ContentItem[] = [];
    for (const dir of dirs) {
      const items = await scanDir(dir.path, dir.type);
      allItems.push(...items);
    }

    allItems.sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime());

    return NextResponse.json({
      total: allItems.length,
      columns: {
        idea: allItems.filter(i => i.stage === "idea"),
        draft: allItems.filter(i => i.stage === "draft"),
        review: allItems.filter(i => i.stage === "review"),
        published: allItems.filter(i => i.stage === "published"),
      },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
