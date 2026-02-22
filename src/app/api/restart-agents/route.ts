import { NextResponse } from "next/server";
import { getAgents, checkAgentHealth, restartAgent } from "@/lib/agents";

export async function POST() {
  const agents = getAgents().filter(a => a.healthUrl);
  const results = await Promise.all(agents.map(restartAgent));
  return NextResponse.json({ results, timestamp: new Date().toISOString() });
}

export async function GET() {
  const agents = getAgents().filter(a => a.healthUrl);
  const statuses = await Promise.all(
    agents.map(async (a) => ({
      id: a.id,
      name: a.name,
      status: (await checkAgentHealth(a)) ? "online" : "offline",
    }))
  );

  const result: Record<string, any> = { agents: statuses, timestamp: new Date().toISOString() };
  return NextResponse.json(result);
}
