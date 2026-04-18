// web/src/components/dashboard/ResultsTable.tsx
'use client';

import { useState, useMemo } from 'react';
import { Card, Segmented, Table, Tag, Tooltip, Typography } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import { PLATFORM_COLORS, DS, STATUS_TAG_STYLES } from '@/lib/theme';

interface ResultRow {
  id: number;
  date: string;
  promptText: string;
  keyword: string;
  platform: string;
  status?: string;
  mentioned: boolean | null;
  rank: number | null;
  sentiment: string | null;
  responseText: string | null;
  screenshotPath: string | null;
}

interface ResultsTableProps {
  data: ResultRow[];
}

const SENTIMENT_STYLES: Record<string, React.CSSProperties> = {
  positive: STATUS_TAG_STYLES.success,
  neutral: STATUS_TAG_STYLES.neutral,
  negative: STATUS_TAG_STYLES.error,
};

const SENTIMENT_LABELS: Record<string, string> = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
};

export default function ResultsTable({ data }: ResultsTableProps) {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');
  const [selectedKeyword, setSelectedKeyword] = useState<string>('All');

  const platforms = useMemo(() => {
    const set = new Set<string>();
    for (const row of data) set.add(row.platform);
    return Array.from(set).sort();
  }, [data]);

  const keywords = useMemo(() => {
    const set = new Set<string>();
    for (const row of data) set.add(row.keyword);
    return Array.from(set);
  }, [data]);

  const dateFilters = useMemo(() => {
    const set = new Set<string>();
    for (const row of data) if (row.date) set.add(row.date);
    return Array.from(set).sort().reverse().map(d => ({ text: d, value: d }));
  }, [data]);

  const platformOptions = useMemo(() => [
    { label: 'All platforms', value: 'All' },
    ...platforms.map(p => ({ label: p, value: p })),
  ], [platforms]);

  const keywordOptions = useMemo(() => [
    { label: 'All keywords', value: 'All' },
    ...keywords.map(k => ({ label: k, value: k })),
  ], [keywords]);

  const filteredData = useMemo(() => {
    let result = data;
    if (selectedPlatform !== 'All') result = result.filter(row => row.platform === selectedPlatform);
    if (selectedKeyword !== 'All') result = result.filter(row => row.keyword === selectedKeyword);
    return result;
  }, [data, selectedPlatform, selectedKeyword]);

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: 110,
      sorter: (a: ResultRow, b: ResultRow) => a.date.localeCompare(b.date),
      defaultSortOrder: 'descend' as const,
      filters: dateFilters,
      onFilter: (value: unknown, record: ResultRow) => record.date === value,
      render: (date: string) => <span style={{ fontSize: 12, color: DS.textSecondary }}>{date}</span>,
    },
    {
      title: 'Prompt',
      dataIndex: 'promptText',
      key: 'promptText',
      width: 280,
      render: (text: string) => (
        <Tooltip title={text}>
          <span style={{ cursor: 'default' }}>
            {text.length > 40 ? text.slice(0, 40) + '…' : text}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'Keyword',
      dataIndex: 'keyword',
      key: 'keyword',
      width: 130,
      render: (kw: string) => <Tag>{kw}</Tag>,
    },
    {
      title: 'Platform',
      dataIndex: 'platform',
      key: 'platform',
      width: 110,
      render: (platform: string) => {
        const color = PLATFORM_COLORS[platform];
        return (
          <Tag
            bordered={false}
            style={color ? {
              backgroundColor: `${color}22`,
              color,
              border: `1px solid ${color}55`,
            } : undefined}
          >
            {platform}
          </Tag>
        );
      },
    },
    {
      title: 'Mentioned',
      dataIndex: 'mentioned',
      key: 'mentioned',
      width: 80,
      render: (mentioned: boolean | null) => {
        if (mentioned === null) return <Tag bordered={false}>—</Tag>;
        return mentioned
          ? <Tag bordered={false} style={STATUS_TAG_STYLES.success}>Yes</Tag>
          : <Tag bordered={false}>No</Tag>;
      },
    },
    {
      title: 'Rank',
      dataIndex: 'rank',
      key: 'rank',
      width: 70,
      render: (rank: number | null) => rank ?? '—',
    },
    {
      title: 'Sentiment',
      dataIndex: 'sentiment',
      key: 'sentiment',
      width: 90,
      render: (sentiment: string | null) => {
        if (!sentiment) return <Tag bordered={false}>—</Tag>;
        return (
          <Tag bordered={false} style={SENTIMENT_STYLES[sentiment]}>
            {SENTIMENT_LABELS[sentiment] ?? sentiment}
          </Tag>
        );
      },
    },
  ];

  return (
    <Card
      title={
        <span>
          Query Results
          <Tooltip title="Full AI platform responses and analysis for each query in the selected window">
            <InfoCircleOutlined style={{ marginLeft: 6, color: DS.textTertiary, fontSize: 13 }} />
          </Tooltip>
        </span>
      }
      style={{ height: '100%' }}
    >
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ color: DS.textTertiary, fontSize: 12, marginBottom: 4 }}>Keyword</div>
          <Segmented
            options={keywordOptions}
            value={selectedKeyword}
            onChange={(v) => setSelectedKeyword(v as string)}
          />
        </div>
        <div>
          <div style={{ color: DS.textTertiary, fontSize: 12, marginBottom: 4 }}>Platform</div>
          <Segmented
            options={platformOptions}
            value={selectedPlatform}
            onChange={(v) => setSelectedPlatform(v as string)}
          />
        </div>
      </div>
      <Table
        dataSource={filteredData.map(row => ({ ...row, key: row.id }))}
        columns={columns}
        pagination={{ pageSize: 20, showSizeChanger: true }}
        scroll={{ x: 'max-content' }}
        size="small"
        rowClassName={(_, index) => index % 2 === 1 ? 'table-row-alt' : ''}
        expandable={{
          defaultExpandAllRows: false,
          expandedRowRender: (record: ResultRow) => (
            <div style={{ padding: '12px 0', background: DS.bgBase }}>
              {record.responseText && (
                <Typography.Paragraph
                  style={{
                    whiteSpace: 'pre-wrap',
                    maxHeight: 400,
                    overflow: 'auto',
                    background: DS.bgBase,
                    padding: 12,
                    borderRadius: 4,
                    fontSize: 13,
                    color: DS.textSecondary,
                    marginBottom: record.screenshotPath ? 16 : 0,
                  }}
                >
                  {record.responseText}
                </Typography.Paragraph>
              )}
              {record.screenshotPath && (
                <div>
                  <div style={{ color: DS.textTertiary, fontSize: 12, marginBottom: 8 }}>Screenshot:</div>
                  <img
                    src={`/api/screenshot/${record.screenshotPath}`}
                    alt="screenshot"
                    style={{ maxWidth: '100%', borderRadius: 4 }}
                  />
                </div>
              )}
              {!record.responseText && !record.screenshotPath && (
                <span style={{ color: DS.textTertiary }}>No details available</span>
              )}
            </div>
          ),
        }}
      />
    </Card>
  );
}
