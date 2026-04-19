// web/src/app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { Col, Row, Spin, Empty, Typography } from 'antd';
import dayjs from 'dayjs';

const { Title } = Typography;
import AppLayout from '@/components/layout/AppLayout';
import KPICard from '@/components/dashboard/KPICard';
import DateRangePicker from '@/components/dashboard/DateRangePicker';
import dynamic from 'next/dynamic';
import type { DateRange } from '@/lib/range';
import { defaultRange } from '@/lib/range';

const PlatformCompareChart = dynamic(() => import('@/components/dashboard/PlatformCompareChart'), { ssr: false });
const KeywordTable = dynamic(() => import('@/components/dashboard/KeywordTable'), { ssr: false });
const TrendChart = dynamic(() => import('@/components/dashboard/TrendChart'), { ssr: false });
const ResultsTable = dynamic(() => import('@/components/dashboard/ResultsTable'), { ssr: false });
const KeywordManager = dynamic(() => import('@/components/settings/KeywordManager'), { ssr: false });
const CrawlHistory = dynamic(() => import('@/components/settings/CrawlHistory'), { ssr: false });
const DomainChart = dynamic(() => import('@/components/dashboard/DomainChart'), { ssr: false });
const CompetitorTable = dynamic(() => import('@/components/dashboard/CompetitorTable'), { ssr: false });

interface MetricObj {
  current: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
}

interface OverviewResponse {
  range: DateRange;
  previous: DateRange | null;
  sampleSize: { current: number; previous: number | null };
  data: {
    mentionRate: MetricObj;
    avgRank: MetricObj;
    positiveRate: MetricObj;
  };
}

interface PlatformRow {
  platform: string;
  mentionRate: MetricObj;
  avgRank: MetricObj;
  positiveRate: MetricObj;
}

interface KeywordRow {
  keyword: string;
  category: string;
  platforms: Record<string, { mentionRate: MetricObj; avgRank: MetricObj }>;
}

interface DomainItem {
  domain: string;
  count: { current: number; previous: number | null; delta: number | null; deltaPct: number | null };
  contexts: string[];
  isNew: boolean;
}

interface DomainsResponse {
  range: DateRange;
  previous: DateRange | null;
  sampleSize: { current: number; previous: number | null };
  data: DomainItem[];
}

interface CompetitorItem {
  name: string;
  mentionCount: MetricObj;
  avgRank: MetricObj;
  categories: string[];
  isNew: boolean;
}

interface TrendPoint {
  date: string;
  platforms: Record<string, number>;
  overall: number;
  avgRankByPlatform: Record<string, number | null>;
  rankScoreByPlatform: Record<string, number | null>;
  sampleSize: number;
}

interface TrendsResponse {
  range: DateRange;
  data: TrendPoint[];
}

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

function SectionDivider({ title }: { title: string }) {
  return (
    <div
      style={{
        marginTop: 48,
        marginBottom: 24,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 3,
          height: 20,
          background: 'var(--color-white)',
          borderRadius: 0,
        }}
      />
      <h2
        style={{
          margin: 0,
          fontSize: 22,
          lineHeight: '28px',
          fontWeight: 600,
          letterSpacing: '-0.01em',
          color: 'var(--app-text)',
        }}
      >
        {title}
      </h2>
    </div>
  );
}

export default function Home() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [range, setRange] = useState<DateRange>(defaultRange());
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [platforms, setPlatforms] = useState<PlatformRow[]>([]);
  const [keywords, setKeywords] = useState<KeywordRow[]>([]);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [results, setResults] = useState<ResultRow[]>([]);
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorItem[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    async function fetchAll() {
      setDataLoading(true);
      try {
        const params = `from=${range.from}&to=${range.to}&compare=${compareEnabled}`;
        const [overviewRes, platformsRes, keywordsRes, domainsRes, competitorsRes, trendsRes, resultsRes] = await Promise.all([
          fetch(`/api/overview?${params}`),
          fetch(`/api/platforms?${params}`),
          fetch(`/api/keywords?${params}`),
          fetch(`/api/competitive/domains?${params}`),
          fetch(`/api/competitive/competitors?${params}`),
          fetch(`/api/trends?${params}`),
          fetch(`/api/results?${params}`),
        ]);
        const overviewData: OverviewResponse = await overviewRes.json();
        const platformsData: { data: PlatformRow[] } = await platformsRes.json();
        const keywordsData: { data: KeywordRow[] } = await keywordsRes.json();
        const domainsData: DomainsResponse = await domainsRes.json();
        const competitorsData: { data: CompetitorItem[] } = await competitorsRes.json();
        const trendsData: TrendsResponse = await trendsRes.json();
        const resultsData: { data: ResultRow[] } = await resultsRes.json();
        setOverview(overviewData);
        setPlatforms(platformsData.data);
        setKeywords(keywordsData.data);
        setDomains(domainsData.data);
        setCompetitors(competitorsData.data);
        setTrends(trendsData.data);
        setResults(resultsData.data);
      } finally {
        setDataLoading(false);
      }
    }
    fetchAll();
  }, [range, compareEnabled]);

  const hasAnyData = overview !== null && overview.sampleSize.current > 0;

  return (
    <AppLayout currentPage={currentPage} onNavigate={setCurrentPage}>
      {currentPage === 'settings' ? (
        <KeywordManager />
      ) : currentPage === 'crawl-history' ? (
        <CrawlHistory />
      ) : (
        <>
          {/* Date range picker — right aligned */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
            <DateRangePicker
              value={range}
              onChange={setRange}
              compareEnabled={compareEnabled}
              onCompareToggle={setCompareEnabled}
            />
          </div>

          <Spin spinning={dataLoading}>
            {!hasAnyData && !dataLoading ? (
              <Empty
                description="No data in this window. Pick a different date range or seed more prompts."
                style={{ marginTop: 80 }}
              />
            ) : (
              <>
                {/* Brand visibility overview */}
                <Title level={4} style={{ marginBottom: 16 }}>Brand Visibility Overview</Title>
                <Row gutter={[20, 20]}>
                  <Col xs={12} sm={6}>
                    <KPICard
                      title="Mention Rate"
                      value={overview?.data.mentionRate.current ?? 0}
                      suffix="%"
                      precision={1}
                      delta={
                        overview && compareEnabled
                          ? { value: overview.data.mentionRate.delta, deltaPct: overview.data.mentionRate.deltaPct }
                          : undefined
                      }
                    />
                  </Col>
                  <Col xs={12} sm={6}>
                    <KPICard
                      title="Avg. Rank"
                      value={overview?.data.avgRank.current ?? 0}
                      precision={1}
                      delta={
                        overview && compareEnabled
                          ? { value: overview.data.avgRank.delta, deltaPct: overview.data.avgRank.deltaPct, isInverted: true }
                          : undefined
                      }
                    />
                  </Col>
                  <Col xs={12} sm={6}>
                    <KPICard
                      title="Positive Sentiment"
                      value={overview?.data.positiveRate.current ?? 0}
                      suffix="%"
                      precision={1}
                      delta={
                        overview && compareEnabled
                          ? { value: overview.data.positiveRate.delta, deltaPct: overview.data.positiveRate.deltaPct }
                          : undefined
                      }
                    />
                  </Col>
                  <Col xs={12} sm={6}>
                    <KPICard
                      title="Total Samples"
                      value={overview?.sampleSize.current ?? 0}
                    />
                  </Col>
                </Row>

                {/* Platform analysis */}
                <SectionDivider title="Platform Analysis" />
                <Row gutter={[20, 20]}>
                  <Col xs={24} lg={14}>
                    <PlatformCompareChart data={platforms} />
                  </Col>
                  <Col xs={24} lg={10}>
                    <DomainChart domains={domains} />
                  </Col>
                </Row>
                <Row gutter={[20, 20]} style={{ marginTop: 20 }}>
                  <Col xs={24} lg={14}>
                    <KeywordTable data={keywords} />
                  </Col>
                  <Col xs={24} lg={10}>
                    <CompetitorTable
                      competitors={competitors}
                      brandAvgRank={overview?.data.avgRank.current ?? null}
                    />
                  </Col>
                </Row>

                {/* Trend tracking */}
                <SectionDivider title="Trends" />
                <Row gutter={[20, 20]}>
                  <Col span={24}>
                    <TrendChart data={trends} />
                  </Col>
                </Row>

                {/* Raw query results */}
                <SectionDivider title="Query Results" />
                <Row gutter={[20, 20]}>
                  <Col span={24}>
                    <ResultsTable data={results} />
                  </Col>
                </Row>
              </>
            )}
          </Spin>
        </>
      )}
    </AppLayout>
  );
}
