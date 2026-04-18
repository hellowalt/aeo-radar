// web/src/components/dashboard/KPICard.tsx
'use client';

import { Card, Statistic } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { ADS_COLORS, DS } from '@/lib/theme';

export interface KPIDelta {
  /** Δ value (current - previous). null = no comparison data. */
  value: number | null;
  /** Δ percentage. null = previous was 0 or no comparison data. */
  deltaPct: number | null;
  /** True if "lower is better" (e.g. avgRank). Inverts colour direction. */
  isInverted?: boolean;
}

interface KPICardProps {
  title: string;
  value: number;
  suffix?: string;
  precision?: number;
  delta?: KPIDelta;
}

function DeltaRow({ delta }: { delta: KPIDelta }) {
  if (delta.value === null) {
    return (
      <div style={{ marginTop: 4, fontSize: 12, color: DS.textTertiary }}>
        —
      </div>
    );
  }

  // direction: positive value = went up
  const wentUp = delta.value > 0;
  const wentDown = delta.value < 0;
  // semantic: did the metric improve? (depends on isInverted)
  const improved = delta.isInverted ? wentDown : wentUp;
  const declined = delta.isInverted ? wentUp : wentDown;

  let color: string = DS.textTertiary;
  if (improved) color = ADS_COLORS.success.success;
  else if (declined) color = ADS_COLORS.error.error;

  const Arrow = wentUp ? ArrowUpOutlined : wentDown ? ArrowDownOutlined : null;
  const sign = wentUp ? '+' : '';
  const pctText = delta.deltaPct !== null ? ` (${sign}${delta.deltaPct}%)` : '';

  return (
    <div style={{ marginTop: 4, fontSize: 12, color }}>
      {Arrow && <Arrow style={{ marginRight: 2 }} />}
      {sign}{delta.value}{pctText}
    </div>
  );
}

export default function KPICard({ title, value, suffix, precision = 0, delta }: KPICardProps) {
  return (
    <Card>
      <Statistic
        title={<span style={{ color: DS.textTertiary }}>{title}</span>}
        value={value}
        suffix={suffix}
        precision={precision}
        valueStyle={{ color: DS.text }}
      />
      {delta ? (
        <DeltaRow delta={delta} />
      ) : (
        // Invisible placeholder to keep card height consistent with delta-bearing cards
        <div aria-hidden style={{ marginTop: 4, fontSize: 12, visibility: 'hidden' }}>—</div>
      )}
    </Card>
  );
}
