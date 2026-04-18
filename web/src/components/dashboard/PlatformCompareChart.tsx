// web/src/components/dashboard/PlatformCompareChart.tsx
'use client';

import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, CHART_PALETTE, DS } from '@/lib/theme';
import dynamic from 'next/dynamic';

const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });
const Bar = dynamic(() => import('recharts').then(m => m.Bar), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(m => m.CartesianGrid), { ssr: false });
const RechartsTooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });
const Legend = dynamic(() => import('recharts').then(m => m.Legend), { ssr: false });

interface MetricObj {
  current: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
}

export interface PlatformRow {
  platform: string;
  mentionRate: MetricObj;
  avgRank: MetricObj;
  positiveRate: MetricObj;
}

interface PlatformCompareChartProps {
  data: PlatformRow[];
}

export default function PlatformCompareChart({ data }: PlatformCompareChartProps) {
  // Recharts needs flat structure — pull `current` out of each metric object
  const chartData = data.map(d => ({
    platform: d.platform,
    mentionRate: d.mentionRate.current ?? 0,
    avgRank: d.avgRank.current ?? 0,
    positiveRate: d.positiveRate.current ?? 0,
    // for tooltip
    mentionRateDelta: d.mentionRate.delta,
    avgRankDelta: d.avgRank.delta,
    positiveRateDelta: d.positiveRate.delta,
  }));

  return (
    <Card title={
      <span>
        Platform Analysis
        <Tooltip title="Brand mention rate, rank, and sentiment per AI platform (cumulative window average)">
          <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
        </Tooltip>
      </span>
    } style={{ height: '100%' }}>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 10, right: 40, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray={CHART_COLORS.gridDash} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="platform" tick={{ fill: CHART_COLORS.axisTick }} />
          <YAxis yAxisId="left" domain={[0, 100]} tick={{ fill: CHART_COLORS.axisTick }} unit="%" />
          <YAxis yAxisId="right" orientation="right" tick={{ fill: CHART_COLORS.axisTick }} label={{ value: 'Rank', angle: -90, position: 'insideRight', fill: CHART_COLORS.axisTick }} />
          <RechartsTooltip
            {...CHART_TOOLTIP_STYLE}
            formatter={(value, name) => {
              const numValue = typeof value === 'number' ? value : 0;
              if (name === 'Avg. Rank') return [numValue.toFixed(2), name];
              return [`${numValue.toFixed(1)}%`, name];
            }}
          />
          <Legend wrapperStyle={{ color: DS.text }} />
          <Bar yAxisId="right" dataKey="avgRank" name="Avg. Rank" fill={CHART_PALETTE[2]} radius={[4, 4, 0, 0]} />
          <Bar yAxisId="left" dataKey="mentionRate" name="Mention Rate %" fill={CHART_PALETTE[0]} radius={[4, 4, 0, 0]} />
          <Bar yAxisId="left" dataKey="positiveRate" name="Positive Sentiment %" fill={CHART_PALETTE[1]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
