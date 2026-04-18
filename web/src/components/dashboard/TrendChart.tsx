// web/src/components/dashboard/TrendChart.tsx
'use client';

import { Card, Tooltip } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, PLATFORM_COLORS, DS } from '@/lib/theme';
import dayjs from 'dayjs';
import dynamic from 'next/dynamic';

const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const ComposedChart = dynamic(() => import('recharts').then(m => m.ComposedChart), { ssr: false });
const Line = dynamic(() => import('recharts').then(m => m.Line), { ssr: false });
const Bar = dynamic(() => import('recharts').then(m => m.Bar), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(m => m.CartesianGrid), { ssr: false });
const RechartsTooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });
const Legend = dynamic(() => import('recharts').then(m => m.Legend), { ssr: false });

export interface TrendPoint {
  date: string;
  platforms: Record<string, number>; // platform → mentionRate
  overall: number;
  /** avg brand_rank per platform on that day. null = 0 mentions that day. */
  avgRankByPlatform: Record<string, number | null>;
  /** derived rank score = round(100 / avgRank). null = 0 mentions. */
  rankScoreByPlatform: Record<string, number | null>;
  sampleSize: number;
}

interface TrendChartProps {
  data: TrendPoint[];
}

// Recharts tooltip payload entry — only fields we actually read
interface TooltipPayloadEntry {
  name?: string;
  value?: number | null;
  payload?: Record<string, unknown>;
}

export default function TrendChart({ data }: TrendChartProps) {
  // Discover platforms present in the data (already filtered server-side)
  const platformSet = new Set<string>();
  for (const p of data) {
    for (const key of Object.keys(p.platforms)) platformSet.add(key);
  }
  const platforms = Array.from(platformSet).sort();

  // Flatten rows for Recharts. Keys:
  //   <platform>            = mention rate %        (bar series, left axis)
  //   rankScore_<platform>  = round(100 / avgRank)  (line series, left axis)
  //   rank_<platform>       = raw avg rank          (read by tooltip only)
  const chartData = data.map(p => {
    const flat: Record<string, unknown> = {
      date: dayjs(p.date).format('MM-DD'),
      sampleSize: p.sampleSize,
      overall: p.overall,
    };
    for (const key of platforms) {
      flat[key] = p.platforms[key] ?? 0;
      flat[`rankScore_${key}`] = p.rankScoreByPlatform[key];
      flat[`rank_${key}`] = p.avgRankByPlatform[key];
    }
    return flat;
  });

  return (
    <Card
      title={
        <span>
          Trends
          <Tooltip title="Bars: daily brand mention rate per platform. Lines: rank performance = 100 ÷ avg rank (rank 1 = 100, rank 2 = 50); higher is better. All metrics share the left axis so 'higher = better' everywhere.">
            <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
          </Tooltip>
        </span>
      }
      style={{ height: '100%' }}
    >
      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray={CHART_COLORS.gridDash} stroke={CHART_COLORS.grid} />
          <XAxis dataKey="date" tick={{ fill: CHART_COLORS.axisTick }} />
          {/* Single Y axis: mention rate % and rankScore both live in 0-100 */}
          <YAxis
            domain={[0, 100]}
            tick={{ fill: CHART_COLORS.axisTick }}
            unit="%"
          />
          <RechartsTooltip
            {...CHART_TOOLTIP_STYLE}
            formatter={(value, name, entry) => {
              if (name === 'Samples') return [value, name];
              // Rank score series: pull raw rank from the same payload row
              // so the tooltip shows "Rank N (M pts)" instead of just a score.
              if (typeof name === 'string' && name.startsWith('Rank Score ')) {
                const platform = name.replace('Rank Score ', '');
                const payload = (entry as TooltipPayloadEntry | undefined)?.payload;
                const rawRank = payload?.[`rank_${platform}`];
                if (value === null || value === undefined || rawRank === null || rawRank === undefined) {
                  return ['—', name];
                }
                const rankNum = typeof rawRank === 'number' ? rawRank : 0;
                const scoreNum = typeof value === 'number' ? value : 0;
                return [`Rank ${rankNum.toFixed(1)} (${scoreNum} pts)`, name];
              }
              const num = typeof value === 'number' ? value : 0;
              return [`${num.toFixed(1)}%`, name];
            }}
          />
          <Legend wrapperStyle={{ color: DS.text }} />
          {/* Bars (mention rate) — grouped per day */}
          {platforms.map(platform => (
            <Bar
              key={`bar-${platform}`}
              dataKey={platform}
              name={platform}
              fill={PLATFORM_COLORS[platform] ?? DS.textTertiary}
              fillOpacity={0.7}
              radius={[4, 4, 0, 0]}
            />
          ))}
          {/* Lines (rank score) */}
          {platforms.map(platform => (
            <Line
              key={`line-rankscore-${platform}`}
              type="monotone"
              dataKey={`rankScore_${platform}`}
              name={`Rank Score ${platform}`}
              stroke={PLATFORM_COLORS[platform] ?? DS.textTertiary}
              strokeWidth={2}
              dot={{ r: 4 }}
              connectNulls
            />
          ))}
          {/* Overall mention rate (dashed white line) */}
          <Line
            type="monotone"
            dataKey="overall"
            name="Overall"
            stroke={DS.text}
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Card>
  );
}
