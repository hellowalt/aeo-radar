'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, Tabs, Tag, Button, Empty, Typography } from 'antd';
import { ReloadOutlined, WarningOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { ADS_COLORS, ADS_SHAPE, ADS_SPACER, DS, STATUS_TAG_STYLES } from '@/lib/theme';

const { Text } = Typography;

interface LogPaneData {
  tail: string;
  size: number;
  modifiedAt: string | null;
  exists: boolean;
}

interface SchedulerLogResponse {
  stdout: LogPaneData;
  stderr: LogPaneData;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function LogPane({ data, emptyHint }: { data: LogPaneData; emptyHint: string }) {
  if (!data.exists || data.tail.trim().length === 0) {
    return (
      <Empty
        description={<Text style={{ color: DS.textTertiary }}>{emptyHint}</Text>}
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        style={{ padding: ADS_SPACER[32] }}
      />
    );
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: ADS_SPACER[8],
        fontSize: 12,
        color: DS.textTertiary,
      }}>
        <span>File size: {formatBytes(data.size)}</span>
        <span>Updated at: {data.modifiedAt ? dayjs(data.modifiedAt).format('YYYY-MM-DD HH:mm:ss') : '—'}</span>
      </div>
      <pre style={{
        backgroundColor: ADS_COLORS.surface.containerLowest,
        color: ADS_COLORS.surface.onSurface,
        border: `1px solid ${ADS_COLORS.outline.variant}`,
        borderRadius: ADS_SHAPE.xs,
        padding: ADS_SPACER[16],
        margin: 0,
        maxHeight: 480,
        overflow: 'auto',
        fontSize: 12,
        lineHeight: 1.5,
        fontFamily: "'SF Mono', Menlo, Monaco, Consolas, monospace",
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
      }}>
        {data.tail}
      </pre>
    </div>
  );
}

export default function SchedulerLog() {
  const [data, setData] = useState<SchedulerLogResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch('/api/scheduler-log')
      .then(res => res.json())
      .then((res: SchedulerLogResponse) => setData(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-select tab on first data load: stderr if there are errors, otherwise stdout
  useEffect(() => {
    if (data && activeKey === null) {
      const initialHasErrors = !!(data.stderr.exists && data.stderr.tail.trim().length > 0);
      setActiveKey(initialHasErrors ? 'stderr' : 'stdout');
    }
  }, [data, activeKey]);

  const hasErrors = !!(data?.stderr.exists && data.stderr.tail.trim().length > 0);

  const items = [
    {
      key: 'stderr',
      label: (
        <span>
          <WarningOutlined style={{ marginRight: 4 }} />
          Standard Error (stderr)
          {hasErrors && (
            <Tag bordered={false} style={{ ...STATUS_TAG_STYLES.error, marginLeft: 8 }}>
              Has errors
            </Tag>
          )}
        </span>
      ),
      children: data && (
        <LogPane
          data={data.stderr}
          emptyHint="No scheduler errors — everything looks good."
        />
      ),
    },
    {
      key: 'stdout',
      label: (
        <span>
          <FileTextOutlined style={{ marginRight: 4 }} />
          Standard Output (stdout)
        </span>
      ),
      children: data && (
        <LogPane
          data={data.stdout}
          emptyHint="No crawl output yet."
        />
      ),
    },
  ];

  return (
    <Card
      title="Scheduler Log"
      extra={
        <Button
          icon={<ReloadOutlined spin={loading} />}
          onClick={load}
          size="small"
        >
          Refresh
        </Button>
      }
      style={{ marginBottom: ADS_SPACER[24] }}
    >
      <Tabs activeKey={activeKey ?? 'stdout'} onChange={setActiveKey} items={items} />
    </Card>
  );
}
