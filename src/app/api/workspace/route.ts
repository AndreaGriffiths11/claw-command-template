import { NextResponse } from "next/server";
import { readdir, readFile, stat, realpath } from "fs/promises";
import { existsSync } from "fs";
import { join, relative, resolve } from "path";
import { getAgent, getZoWorkspace } from "@/lib/agents";

const SKIP = new Set(["node_modules", ".git", ".next", "dist", "__pycache__", "Trash"]);

interface FileEntry {
  name: string;
  path: string;
  type: "file" | "dir";
  size?: number;
  modified?: string;
  children?: FileEntry[];
}

async function listDir(dir: string, depth = 0): Promise<FileEntry[]> {
  if (depth > 2 || !existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  const result: FileEntry[] = [];

  for (const e of entries) {
    if (e.name.startsWith(".") || SKIP.has(e.name)) continue;
    const fullPath = join(dir, e.name);
    const s = await stat(fullPath).catch(() => null);
    if (!s) continue;

    if (e.isDirectory()) {
      const children = depth < 2 ? await listDir(fullPath, depth + 1) : [];
      result.push({ name: e.name, path: fullPath, type: "dir", children });
    } else {
      result.push({ name: e.name, path: fullPath, type: "file", size: s.size, modified: s.mtime.toISOString() });
    }
  }
  return result.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const agentId = url.searchParams.get("agent") || "zo";
    const filePath = url.searchParams.get("file");

    const agent = getAgent(agentId);
    const workspace = agent?.workspace || getZoWorkspace();

    if (filePath) {
      // Resolve to absolute path and follow symlinks to prevent traversal
      const resolvedWorkspace = await realpath(resolve(workspace));
      if (!existsSync(filePath)) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const resolvedFile = await realpath(filePath);
      const rel = relative(resolvedWorkspace, resolvedFile);
      if (rel.startsWith("..") || resolve(resolvedWorkspace, rel) !== resolvedFile) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }
      const content = await readFile(resolvedFile, "utf-8");
      return NextResponse.json({ path: filePath, content });
    }

    const tree = await listDir(workspace);
    return NextResponse.json({ workspace, agent: agentId, tree });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
