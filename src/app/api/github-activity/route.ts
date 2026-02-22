import { NextResponse } from "next/server";

const USERNAME = process.env.GITHUB_USERNAME || "";

export async function GET() {
  if (!USERNAME) {
    return NextResponse.json({ recentCommits: [], repos: [], contributions: { today: 0, total: 0, streak: 0 } });
  }

  try {
    const [eventsRes, reposRes, contribRes] = await Promise.all([
      fetch(`https://api.github.com/users/${USERNAME}/events/public?per_page=10`, {
        headers: { "User-Agent": "ClawCommandCenter" },
        next: { revalidate: 60 },
      }),
      fetch(`https://api.github.com/users/${USERNAME}/repos?sort=updated&per_page=8`, {
        headers: { "User-Agent": "ClawCommandCenter" },
        next: { revalidate: 60 },
      }),
      fetch(`https://github-contributions-api.jogruber.de/v4/${USERNAME}?y=last`, {
        next: { revalidate: 300 },
      }),
    ]);

    const events = eventsRes.ok ? await eventsRes.json() : [];
    const repos = reposRes.ok ? await reposRes.json() : [];
    const contribs = contribRes.ok ? await contribRes.json() : { total: {}, contributions: [] };

    const recentCommits = events
      .filter((e: any) => e.type === "PushEvent")
      .slice(0, 5)
      .map((e: any) => ({
        repo: e.repo?.name?.replace(`${USERNAME}/`, ""),
        message: e.payload?.commits?.[0]?.message || "",
        date: e.created_at,
      }));

    const contributions = contribs.contributions || [];
    const today = new Date().toISOString().split("T")[0];
    const todayEntry = contributions.find((d: any) => d.date === today);

    let streak = 0;
    const sorted = [...contributions].sort((a: any, b: any) => (b.date > a.date ? 1 : -1));
    for (const d of sorted) {
      if (d.count > 0) streak++;
      else if (d.date === today) continue;
      else break;
    }

    return NextResponse.json({
      recentCommits,
      repos: repos.slice(0, 6).map((r: any) => ({
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
        updatedAt: r.updated_at,
      })),
      contributions: {
        today: todayEntry?.count || 0,
        total: contribs.total?.lastYear || 0,
        streak,
      },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
