'use client';

import { useEffect, useState } from 'react';
import { Card, Table, Tag, Spin, Typography, Descriptions } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, SyncOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { PLATFORM_COLORS, DS, tagStyle, STATUS_TAG_STYLES } from '@/lib/theme';
import SchedulerLog from './SchedulerLog';

const { Title } = Typography;

interface PlatformStat {
  success: number;
  failed: number;
}

interface CrawlRun {
  id: number;
  runAt: string;
  status: string;
  totalQueries: number;
  completedQueries: number;
  failedQueries: number;
  platforms: Record<string, PlatformStat>;
}

const STATUS_CONFIG: Record<string, { style: React.CSSProperties; icon: React.ReactNode; label: string }> = {
  completed: { style: STATUS_TAG_STYLES.success, icon: <CheckCircleOutlined />, label: 'Success' },
  failed: { style: STATUS_TAG_STYLES.error, icon: <CloseCircleOutlined />, label: 'Failed' },
  running: { style: STATUS_TAG_STYLES.accent, icon: <SyncOutlined spin />, label: 'Running' },
};


export default function CrawlHistory() {
  const [runs, setRuns] = useState<CrawlRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/crawl-history')
      .then(res => res.json())
      .then(data => setRuns(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    {
      title: 'Run',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      render: (id: number) => <span style={{ color: DS.textSecondary }}>#{id}</span>,
    },
    {
      title: 'Run Time',
      dataIndex: 'runAt',
      key: 'runAt',
      width: 180,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      filters: [
        { text: 'Success', value: 'completed' },
        { text: 'Failed', value: 'failed' },
        { text: 'Running', value: 'running' },
      ],
      onFilter: (value: unknown, record: CrawlRun) => record.status === value,
      render: (status: string) => {
        const config = STATUS_CONFIG[status] || { style: {}, icon: null, label: status };
        return <Tag bordered={false} style={config.style} icon={config.icon}>{config.label}</Tag>;
      },
    },
    {
      title: 'Platforms',
      key: 'platforms',
      render: (_: unknown, record: CrawlRun) => {
        const entries = Object.entries(record.platforms);
        if (entries.length === 0) return <span style={{ color: DS.textTertiary }}>—</span>;
        return (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {entries.map(([platform, stats]) => (
              <Tag
                key={platform}
                bordered={false}
                style={stats.failed > 0 && stats.success === 0 ? STATUS_TAG_STYLES.error : tagStyle(PLATFORM_COLORS[platform] ?? DS.textTertiary)}
              >
                {platform} {stats.success}/{stats.success + stats.failed}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      title: 'Success',
      dataIndex: 'completedQueries',
      key: 'completedQueries',
      width: 70,
      render: (val: number) => <span style={{ color: DS.success }}>{val}</span>,
    },
    {
      title: 'Failed',
      dataIndex: 'failedQueries',
      key: 'failedQueries',
      width: 70,
      render: (val: number) => (
        <span style={{ color: val > 0 ? DS.error : DS.textTertiary }}>{val}</span>
      ),
    },
  ];

  // Stats summary
  const totalRuns = runs.length;
  const completedRuns = runs.filter(r => r.status === 'completed').length;
  const lastRun = runs.length > 0 ? runs[0] : null;

  return (
    <Spin spinning={loading}>
      <Title level={4} style={{ marginBottom: 16 }}>Crawl History</Title>

      <SchedulerLog />

      <Card style={{ marginBottom: 24 }}>
        <Descriptions column={4} size="small">
          <Descriptions.Item label="Schedule">
            <Tag icon={<ClockCircleOutlined />} bordered={false} style={STATUS_TAG_STYLES.accent}>Daily 12:00</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Platforms">
            {Object.keys(PLATFORM_COLORS).map(p => (
              <Tag key={p} bordered={false} style={{ marginRight: 4, ...tagStyle(PLATFORM_COLORS[p] ?? DS.textTertiary) }}>{p}</Tag>
            ))}
          </Descriptions.Item>
          <Descriptions.Item label="Total Runs">
            {totalRuns} ({completedRuns} successful)
          </Descriptions.Item>
          <Descriptions.Item label="Last Run">
            {lastRun ? dayjs(lastRun.runAt).format('MM-DD HH:mm') : '—'}
            {lastRun && (
              <Tag bordered={false} style={{ marginLeft: 8, ...STATUS_CONFIG[lastRun.status]?.style }}>
                {STATUS_CONFIG[lastRun.status]?.label}
              </Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Run History">
        <Table
          dataSource={runs.map(r => ({ ...r, key: r.id }))}
          columns={columns}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          size="small"
          rowClassName={(_, index) => index % 2 === 1 ? 'table-row-alt' : ''}
        />
      </Card>
    </Spin>
  );
}
