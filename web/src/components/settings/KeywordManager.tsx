'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Card,
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Switch,
  Space,
  Popconfirm,
  message,
  Spin,
  Tag,
  Tooltip,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';

/* ---------- Types ---------- */

interface KeywordItem {
  id: number;
  keyword: string;
  category: string;
  isActive: boolean;
}

interface PromptItem {
  id: number;
  keywordId: number;
  promptText: string;
  intentType: string;
  isActive: boolean;
  keywordName: string;
}

/* ---------- Component ---------- */

export default function KeywordManager() {
  const [keywords, setKeywords] = useState<KeywordItem[]>([]);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Keyword modal
  const [kwModalOpen, setKwModalOpen] = useState(false);
  const [kwEditing, setKwEditing] = useState<KeywordItem | null>(null);
  const [kwForm] = Form.useForm();

  // Prompt modal
  const [pmModalOpen, setPmModalOpen] = useState(false);
  const [pmEditing, setPmEditing] = useState<PromptItem | null>(null);
  const [pmForm] = Form.useForm();

  /* ---------- Fetch ---------- */

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [kwRes, pmRes] = await Promise.all([
        fetch('/api/settings/keywords'),
        fetch('/api/settings/prompts'),
      ]);
      setKeywords(await kwRes.json());
      setPrompts(await pmRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  /* ---------- Keyword CRUD ---------- */

  const openKwModal = (item?: KeywordItem) => {
    setKwEditing(item ?? null);
    kwForm.setFieldsValue(item ?? { keyword: '', category: '' });
    setKwModalOpen(true);
  };

  const handleKwSubmit = async () => {
    const values = await kwForm.validateFields();
    if (kwEditing) {
      await fetch('/api/settings/keywords', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: kwEditing.id, ...values }),
      });
      message.success('Updated');
    } else {
      await fetch('/api/settings/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      message.success('Created');
    }
    setKwModalOpen(false);
    kwForm.resetFields();
    fetchAll();
  };

  const handleKwDelete = async (id: number) => {
    await fetch('/api/settings/keywords', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    message.success('Deleted');
    fetchAll();
  };

  const handleKwToggle = async (id: number, isActive: boolean) => {
    await fetch('/api/settings/keywords', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive }),
    });
    fetchAll();
  };

  /* ---------- Prompt CRUD ---------- */

  const openPmModal = (item?: PromptItem) => {
    setPmEditing(item ?? null);
    pmForm.setFieldsValue(
      item
        ? { promptText: item.promptText, intentType: item.intentType, keywordId: item.keywordId }
        : { promptText: '', intentType: '', keywordId: undefined }
    );
    setPmModalOpen(true);
  };

  const handlePmSubmit = async () => {
    const values = await pmForm.validateFields();
    if (pmEditing) {
      await fetch('/api/settings/prompts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: pmEditing.id, ...values }),
      });
      message.success('Updated');
    } else {
      await fetch('/api/settings/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      message.success('Created');
    }
    setPmModalOpen(false);
    pmForm.resetFields();
    fetchAll();
  };

  const handlePmDelete = async (id: number) => {
    await fetch('/api/settings/prompts', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    message.success('Deleted');
    fetchAll();
  };

  const handlePmToggle = async (id: number, isActive: boolean) => {
    await fetch('/api/settings/prompts', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isActive }),
    });
    fetchAll();
  };

  /* ---------- Keyword Columns ---------- */

  const kwColumns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: 'Keyword', dataIndex: 'keyword', key: 'keyword' },
    { title: 'Category', dataIndex: 'category', key: 'category', width: 140 },
    {
      title: 'Enabled',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 80,
      render: (val: boolean, record: KeywordItem) => (
        <Switch checked={val} onChange={(v) => handleKwToggle(record.id, v)} size="small" />
      ),
    },
    {
      title: 'Actions',
      key: 'action',
      width: 100,
      render: (_: unknown, record: KeywordItem) => (
        <Space>
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openKwModal(record)} />
          </Tooltip>
          <Popconfirm title="Confirm delete?" onConfirm={() => handleKwDelete(record.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  /* ---------- Prompt Columns ---------- */

  const pmColumns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    {
      title: 'Prompt',
      dataIndex: 'promptText',
      key: 'promptText',
      ellipsis: true,
      render: (text: string) => (
        <Tooltip title={text}>
          <span>{text.length > 60 ? text.slice(0, 60) + '...' : text}</span>
        </Tooltip>
      ),
    },
    {
      title: 'Intent',
      dataIndex: 'intentType',
      key: 'intentType',
      width: 150,
      render: (value: string) => (
        <Tag bordered={false} style={{ whiteSpace: 'nowrap' }}>
          {value}
        </Tag>
      ),
    },
    {
      title: 'Keyword',
      dataIndex: 'keywordName',
      key: 'keywordName',
      width: 180,
      render: (value: string) => <span style={{ whiteSpace: 'nowrap' }}>{value}</span>,
    },
    {
      title: 'Enabled',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 80,
      render: (val: boolean, record: PromptItem) => (
        <Switch checked={val} onChange={(v) => handlePmToggle(record.id, v)} size="small" />
      ),
    },
    {
      title: 'Actions',
      key: 'action',
      width: 100,
      render: (_: unknown, record: PromptItem) => (
        <Space>
          <Tooltip title="Edit">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openPmModal(record)} />
          </Tooltip>
          <Popconfirm title="Confirm delete?" onConfirm={() => handlePmDelete(record.id)}>
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  /* ---------- Render ---------- */

  return (
    <Spin spinning={loading}>
      {/* Section 1: Keywords */}
      <Card
        title="Keywords"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openKwModal()}>
            Add Keyword
          </Button>
        }
      >
        <Table
          dataSource={keywords.map((k) => ({ ...k, key: k.id }))}
          columns={kwColumns}
          pagination={false}
          size="small"
        />
      </Card>

      {/* Section 2: Prompts */}
      <Card
        title="Prompts"
        style={{ marginTop: 24 }}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openPmModal()}>
            Add Prompt
          </Button>
        }
      >
        <Table
          dataSource={prompts.map((p) => ({ ...p, key: p.id }))}
          columns={pmColumns}
          pagination={{ pageSize: 20, showSizeChanger: true }}
          size="small"
        />
      </Card>

      {/* Keyword Modal */}
      <Modal
        title={kwEditing ? 'Edit Keyword' : 'Add Keyword'}
        open={kwModalOpen}
        onOk={handleKwSubmit}
        onCancel={() => {
          setKwModalOpen(false);
          kwForm.resetFields();
        }}
        destroyOnHidden
      >
        <Form form={kwForm} layout="vertical">
          <Form.Item name="keyword" label="Keyword" rules={[{ required: true, message: 'Please enter a keyword' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="category" label="Category" rules={[{ required: true, message: 'Please select a category' }]}>
            <Select
              options={[
                { value: 'brand', label: 'Brand' },
                { value: 'product', label: 'Product' },
                { value: 'industry', label: 'Industry' },
                { value: 'competitor', label: 'Competitor' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Prompt Modal */}
      <Modal
        title={pmEditing ? 'Edit Prompt' : 'Add Prompt'}
        open={pmModalOpen}
        onOk={handlePmSubmit}
        onCancel={() => {
          setPmModalOpen(false);
          pmForm.resetFields();
        }}
        destroyOnHidden
      >
        <Form form={pmForm} layout="vertical">
          <Form.Item name="promptText" label="Prompt" rules={[{ required: true, message: 'Please enter a prompt' }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="intentType" label="Intent Type" rules={[{ required: true, message: 'Please select an intent' }]}>
            <Select
              options={[
                { value: 'informational', label: 'Informational' },
                { value: 'navigational', label: 'Navigational' },
                { value: 'transactional', label: 'Transactional' },
                { value: 'comparison', label: 'Comparison' },
              ]}
            />
          </Form.Item>
          <Form.Item name="keywordId" label="Keyword" rules={[{ required: true, message: 'Please select a keyword' }]}>
            <Select
              options={keywords.map((k) => ({
                value: k.id,
                label: k.keyword,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Spin>
  );
}
