"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GitCommit, Flame, TrendingUp } from "lucide-react";
import { timeAgo } from "@/lib/utils";

interface GitHubCardProps {
  data: any;
  loading?: boolean;
}

export function GitHubCard({ data, loading }: GitHubCardProps) {
  if (loading) {
    return (
      <Card className="col-span-2 animate-pulse">
        <div className="h-36" />
      </Card>
    );
  }

  return (
    <Card className="col-span-full sm:col-span-2">
      <CardHeader>
        <div className="flex items-center gap-2">
          <GitCommit className="w-4 h-4 text-accent-green" />
          <CardTitle>GitHub Activity</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="green">
            <Flame className="w-3 h-3" />
            {data?.contributions?.streak || 0}d streak
          </Badge>
          <Badge variant="amber">
            <TrendingUp className="w-3 h-3" />
            {data?.contributions?.today || 0} today
          </Badge>
        </div>
      </CardHeader>

      <div className="space-y-1.5">
        {data?.recentCommits?.slice(0, 4).map((commit: any, i: number) => (
          <div key={i} className="flex items-start gap-2 py-1">
            <div className="w-1.5 h-1.5 rounded-full bg-accent-green mt-1.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-text truncate">{commit.message}</p>
              <p className="text-[10px] text-text-dim">
                {commit.repo} · {timeAgo(commit.date)}
              </p>
            </div>
          </div>
        ))}
        {(!data?.recentCommits || data.recentCommits.length === 0) && (
          <p className="text-[11px] text-text-dim text-center py-4">No recent commits</p>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between">
        <span className="text-[10px] text-text-dim">{data?.contributions?.total?.toLocaleString() || 0} contributions this year</span>
      </div>
    </Card>
  );
}
