// web/src/components/dashboard/KeywordTable.tsx
'use client';

import { Card, Table, Tag, Tooltip } from 'antd';
import { InfoCircleOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { PLATFORM_COLORS, ADS_COLORS, DS } from '@/lib/theme';
import type { ColumnType, ColumnGroupType } from 'antd/es/table';

interface MetricObj {
  current: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
}

interface PlatformRow {
  mentionRate: MetricObj;
  avgRank: MetricObj;
}

export interface KeywordRow {
  keyword: string;
  category: string;
  platforms: Record<string, PlatformRow>;
}

interface KeywordTableProps {
  data: KeywordRow[];
}

function deltaText(delta: number | null, isInverted = false): React.ReactNode {
  if (delta === null || delta === 0) {
    return <span style={{ color: DS.textTertiary, fontSize: 10 }}>—</span>;
  }
  const wentUp = delta > 0;
  const improved = isInverted ? !wentUp : wentUp;
  const color = improved ? ADS_COLORS.success.success : ADS_COLORS.error.error;
  const Arrow = wentUp ? ArrowUpOutlined : ArrowDownOutlined;
  const sign = wentUp ? '+' : '';
  return (
    <span style={{ color, fontSize: 10 }}>
      <Arrow style={{ marginRight: 2 }} />
      {sign}{delta}
    </span>
  );
}

export default function KeywordTable({ data }: KeywordTableProps) {
  const platformSet = new Set<string>();
  for (const row of data) {
    for (const p of Object.keys(row.platforms)) {
      platformSet.add(p);
    }
  }
  const platforms = Array.from(platformSet).sort();

  const platformColumns: (ColumnGroupType<KeywordRow> | ColumnType<KeywordRow>)[] = platforms.map(platform => ({
    title: (
      <span style={{ color: PLATFORM_COLORS[platform] || DS.text, fontWeight: 600 }}>{platform}</span>
    ),
    key: platform,
    children: [
      {
        title: 'Mention Rate',
        key: `${platform}_mention`,
        width: 100,
        render: (_: unknown, record: KeywordRow) => {
          const ps = record.platforms[platform];
          const color = PLATFORM_COLORS[platform] || DS.border;
          if (!ps) {
            return <span style={{ color: DS.textTertiary, borderLeft: `3px solid ${color}`, paddingLeft: 8 }}>—</span>;
          }
          const cur = ps.mentionRate.current;
          return (
            <div style={{ borderLeft: `3px solid ${color}`, paddingLeft: 8, lineHeight: 1.3 }}>
              <div style={{ color: cur && cur > 0 ? DS.text : DS.textTertiary }}>
                {cur !== null ? `${cur}%` : '—'}
              </div>
              <div>{deltaText(ps.mentionRate.delta)}</div>
            </div>
          );
        },
      },
      {
        title: 'Rank',
        key: `${platform}_rank`,
        width: 80,
        render: (_: unknown, record: KeywordRow) => {
          const ps = record.platforms[platform];
          if (!ps || ps.avgRank.current === null) {
            return <span style={{ color: DS.textTertiary }}>—</span>;
          }
          return (
            <div style={{ lineHeight: 1.3 }}>
              <div>#{ps.avgRank.current}</div>
              <div>{deltaText(ps.avgRank.delta, true)}</div>
            </div>
          );
        },
      },
    ],
  }));

  const columns: (ColumnGroupType<KeywordRow> | ColumnType<KeywordRow>)[] = [
    { title: 'Keyword', dataIndex: 'keyword', key: 'keyword', width: 160, fixed: 'left' as const },
    { title: 'Category', dataIndex: 'category', key: 'category', width: 120, render: (cat: string) => <Tag>{cat}</Tag> },
    ...platformColumns,
  ];

  return (
    <Card title={
      <span>
        Keyword Breakdown
        <Tooltip title="Mention rate and avg. rank per keyword across platforms (cumulative window average, vs. previous window)">
          <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
        </Tooltip>
      </span>
    } style={{ height: '100%' }}>
      <Table
        dataSource={data.map((row, i) => ({ ...row, key: i }))}
        columns={columns}
        pagination={false}
        scroll={{ x: 'max-content' }}
        size="small"
        rowClassName={(_, index) => index % 2 === 1 ? 'table-row-alt' : ''}
      />
    </Card>
  );
}
