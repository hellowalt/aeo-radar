// web/src/components/dashboard/DomainChart.tsx
'use client';

import { useState } from 'react';
import { Card, Tooltip, Button, Table, Tag } from 'antd';
import { InfoCircleOutlined, DownOutlined, UpOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { CHART_COLORS, CHART_TOOLTIP_STYLE, ADS_COLORS, DS, STATUS_TAG_STYLES } from '@/lib/theme';
import dynamic from 'next/dynamic';

const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });
const Bar = dynamic(() => import('recharts').then(m => m.Bar), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(m => m.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(m => m.YAxis), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(m => m.CartesianGrid), { ssr: false });
const RechartsTooltip = dynamic(() => import('recharts').then(m => m.Tooltip), { ssr: false });

const TOP_N = 10;

interface MetricObj {
  current: number;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
}

export interface DomainItem {
  domain: string;
  count: MetricObj;
  contexts: string[];
  isNew: boolean;
}

interface DomainChartProps {
  domains: DomainItem[];
}

function DeltaCell({ value }: { value: number | null }) {
  if (value === null || value === 0) {
    return <span style={{ color: DS.textTertiary, fontSize: 11 }}>—</span>;
  }
  const wentUp = value > 0;
  const color = wentUp ? ADS_COLORS.success.success : ADS_COLORS.error.error;
  const Arrow = wentUp ? ArrowUpOutlined : ArrowDownOutlined;
  return (
    <span style={{ color, fontSize: 11 }}>
      <Arrow style={{ marginRight: 2 }} />
      {wentUp ? '+' : ''}{value}
    </span>
  );
}

export default function DomainChart({ domains }: DomainChartProps) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = domains.length > TOP_N;
  const visible = expanded ? domains : domains.slice(0, TOP_N);

  const chartData = visible.map(d => ({ domain: d.domain, count: d.count.current }));

  const tableColumns = [
    {
      title: 'Domain',
      dataIndex: 'domain',
      key: 'domain',
      render: (_: unknown, row: DomainItem) => (
        <span>
          {row.domain}
          {row.isNew && (
            <Tag bordered={false} style={{ marginLeft: 6, ...STATUS_TAG_STYLES.success }}>
              NEW
            </Tag>
          )}
        </span>
      ),
    },
    {
      title: 'Citations',
      dataIndex: ['count', 'current'],
      key: 'count',
      width: 70,
      align: 'right' as const,
    },
    {
      title: 'Δ',
      key: 'delta',
      width: 70,
      align: 'right' as const,
      render: (_: unknown, row: DomainItem) => <DeltaCell value={row.count.delta} />,
    },
  ];

  return (
    <Card
      title={
        <span>
          Top Referenced Domains
          <Tooltip title="External domains most frequently cited across AI answers (cumulative in window, vs. previous window)">
            <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
          </Tooltip>
        </span>
      }
      style={{ height: '100%' }}
    >
      {visible.length > 0 ? (
        <>
          <ResponsiveContainer width="100%" height={Math.max(visible.length * 28, 120)}>
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 40, left: 80, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray={CHART_COLORS.gridDash} stroke={CHART_COLORS.grid} horizontal={false} />
              <XAxis type="number" tick={{ fill: CHART_COLORS.axisTick }} allowDecimals={false} />
              <YAxis type="category" dataKey="domain" tick={{ fill: DS.text, fontSize: 12 }} width={80} interval={0} />
              <RechartsTooltip
                {...CHART_TOOLTIP_STYLE}
                formatter={(value) => [value ?? 0, 'Citations']}
              />
              <Bar dataKey="count" name="Citations" fill={DS.accent} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <Table<DomainItem>
            dataSource={visible.map((d, i) => ({ ...d, key: i }))}
            columns={tableColumns}
            pagination={false}
            size="small"
            showHeader={true}
            style={{ marginTop: 12 }}
          />
          {hasMore && (
            <div style={{ textAlign: 'center', marginTop: 8 }}>
              <Button
                type="link"
                size="small"
                icon={expanded ? <UpOutlined /> : <DownOutlined />}
                onClick={() => setExpanded(!expanded)}
                style={{ color: DS.textSecondary, fontSize: 12 }}
              >
                {expanded ? 'Collapse' : `Show ${domains.length - TOP_N} more domains`}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div style={{ color: DS.textTertiary, padding: '16px 0' }}>No referenced domains yet</div>
      )}
    </Card>
  );
}
