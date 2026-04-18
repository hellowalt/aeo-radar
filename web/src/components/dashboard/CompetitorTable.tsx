// web/src/components/dashboard/CompetitorTable.tsx
'use client';

import { useState } from 'react';
import { Card, Table, Tag, Tooltip, Button } from 'antd';
import { InfoCircleOutlined, DownOutlined, UpOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { ADS_COLORS, DS, STATUS_TAG_STYLES } from '@/lib/theme';

const TOP_N = 10;

interface MetricObj {
  current: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
}

export interface CompetitorItem {
  name: string;
  mentionCount: MetricObj;
  avgRank: MetricObj;
  categories: string[];
  isNew: boolean;
}

interface CompetitorTableProps {
  competitors: CompetitorItem[];
  brandAvgRank?: number | null;
}

function DeltaInline({ value, isInverted = false }: { value: number | null; isInverted?: boolean }) {
  if (value === null || value === 0) {
    return <span style={{ color: DS.textTertiary, fontSize: 11 }}>—</span>;
  }
  const wentUp = value > 0;
  const improved = isInverted ? !wentUp : wentUp;
  const color = improved ? ADS_COLORS.success.success : ADS_COLORS.error.error;
  const Arrow = wentUp ? ArrowUpOutlined : ArrowDownOutlined;
  return (
    <span style={{ color, fontSize: 11 }}>
      <Arrow style={{ marginRight: 2 }} />
      {wentUp ? '+' : ''}{value}
    </span>
  );
}

export default function CompetitorTable({ competitors, brandAvgRank }: CompetitorTableProps) {
  const [expanded, setExpanded] = useState(false);
  const [filteredCategories, setFilteredCategories] = useState<string[]>([]);

  const hasFilter = filteredCategories.length > 0;
  // When a filter is active, skip the top-N limit so the filter can reach
  // rows beyond the first 10. Otherwise keep the default "top 10 + expand"
  // UX so the table doesn't explode on first render.
  const visible = hasFilter || expanded ? competitors : competitors.slice(0, TOP_N);
  const hasMore = !hasFilter && competitors.length > TOP_N;

  // Collect unique category values for the filter dropdown, sorted alphabetically
  const categoryOptions = Array.from(
    new Set(competitors.flatMap(c => c.categories)),
  ).sort().map(c => ({ text: c, value: c }));

  const columns = [
    {
      title: 'Competitor',
      dataIndex: 'name',
      key: 'name',
      width: 160,
      render: (_: unknown, row: CompetitorItem) => (
        <span>
          {row.name}
          {row.isNew && (
            <Tag bordered={false} style={{ marginLeft: 6, ...STATUS_TAG_STYLES.success }}>NEW</Tag>
          )}
        </span>
      ),
    },
    {
      title: 'Mentions',
      key: 'mentionCount',
      width: 110,
      sorter: (a: CompetitorItem, b: CompetitorItem) => (a.mentionCount.current ?? 0) - (b.mentionCount.current ?? 0),
      defaultSortOrder: 'descend' as const,
      render: (_: unknown, row: CompetitorItem) => (
        <div style={{ lineHeight: 1.3 }}>
          <div>{row.mentionCount.current ?? '—'}</div>
          <DeltaInline value={row.mentionCount.delta} />
        </div>
      ),
    },
    {
      title: 'Avg. Rank',
      key: 'avgRank',
      width: 110,
      sorter: (a: CompetitorItem, b: CompetitorItem) => {
        const aR = a.avgRank.current ?? Infinity;
        const bR = b.avgRank.current ?? Infinity;
        return aR - bR;
      },
      render: (_: unknown, row: CompetitorItem) => (
        <div style={{ lineHeight: 1.3 }}>
          <div>{row.avgRank.current ?? '—'}</div>
          <DeltaInline value={row.avgRank.delta} isInverted />
        </div>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'categories',
      key: 'categories',
      filters: categoryOptions,
      filterMultiple: true,
      filteredValue: filteredCategories.length > 0 ? filteredCategories : null,
      onFilter: (value: boolean | React.Key, record: CompetitorItem) =>
        record.categories.includes(String(value)),
      render: (cats: string[]) =>
        cats.length > 0
          ? cats.map(c => <Tag key={c} style={{ marginBottom: 2 }}>{c}</Tag>)
          : <span style={{ color: DS.textTertiary }}>—</span>,
    },
  ];

  const rowClassName = (record: CompetitorItem, index: number) => {
    const base = index % 2 === 1 ? 'table-row-alt' : '';
    if (record.avgRank.current !== null && brandAvgRank !== null && brandAvgRank !== undefined) {
      if (record.avgRank.current < brandAvgRank) return `${base} competitive-row-danger`;
      if (record.avgRank.current > brandAvgRank) return `${base} competitive-row-success`;
    }
    return base;
  };

  return (
    <Card
      title={
        <span>
          Competitor Brands
          <Tooltip title="Brands mentioned across AI answers in the selected window (vs. previous window)">
            <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
          </Tooltip>
        </span>
      }
      style={{ height: '100%' }}
    >
      <Table<CompetitorItem>
        dataSource={visible.map((c, i) => ({ ...c, key: i }))}
        columns={columns}
        pagination={false}
        size="small"
        rowClassName={rowClassName}
        onChange={(_pagination, filters) => {
          const next = (filters.categories ?? []) as string[];
          setFilteredCategories(next);
        }}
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
            {expanded ? 'Collapse' : `Show ${competitors.length - TOP_N} more brands`}
          </Button>
        </div>
      )}
    </Card>
  );
}
