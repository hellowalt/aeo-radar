'use client';

import { Layout, Menu } from 'antd';
import { DashboardOutlined, SettingOutlined, HistoryOutlined } from '@ant-design/icons';
import { ReactNode } from 'react';
import { COLORS, DS } from '@/lib/theme';

const { Content, Sider } = Layout;

interface AppLayoutProps {
  children: ReactNode;
  currentPage?: string;
  onNavigate?: (page: string) => void;
}

export default function AppLayout({ children, currentPage = 'dashboard', onNavigate }: AppLayoutProps) {
  return (
    <Layout style={{ minHeight: '100vh', background: COLORS.black }}>
      <Sider
        theme="dark"
        width={220}
        style={{ background: COLORS.black, borderRight: `1px solid ${DS.border}` }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            paddingLeft: 20,
            borderBottom: `1px solid ${DS.border}`,
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: '-0.02em',
            }}
          >
            AEO Radar
          </h1>
        </div>
        <Menu
          mode="inline"
          theme="dark"
          selectedKeys={[currentPage]}
          onClick={({ key }) => onNavigate?.(key)}
          items={[
            { key: 'dashboard', icon: <DashboardOutlined />, label: 'Overview' },
            { key: 'crawl-history', icon: <HistoryOutlined />, label: 'Crawl History' },
            { key: 'settings', icon: <SettingOutlined />, label: 'Keywords' },
          ]}
          style={{ borderRight: 0, background: COLORS.black, padding: '12px 8px' }}
        />
      </Sider>
      <Layout style={{ background: COLORS.black }}>
        <Content
          style={{
            margin: 24,
            background: COLORS.gray950,
            borderRadius: 8,
            padding: 24,
            border: `1px solid ${DS.border}`,
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
