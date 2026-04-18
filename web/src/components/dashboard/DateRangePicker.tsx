'use client';

import { Space, Button, Switch, DatePicker } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { ADS_COLORS, DS } from '@/lib/theme';
import type { DateRange } from '@/lib/range';
import { lastNDays } from '@/lib/range';

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  compareEnabled: boolean;
  onCompareToggle: (enabled: boolean) => void;
}

type Preset = '7d' | '30d' | 'custom';

function presetForRange(range: DateRange): Preset {
  const seven = lastNDays(7);
  if (range.from === seven.from && range.to === seven.to) return '7d';
  const thirty = lastNDays(30);
  if (range.from === thirty.from && range.to === thirty.to) return '30d';
  return 'custom';
}

export default function DateRangePicker({
  value,
  onChange,
  compareEnabled,
  onCompareToggle,
}: DateRangePickerProps) {
  const active = presetForRange(value);

  const presetButton = (label: string, key: Preset, range: DateRange | null) => (
    <Button
      key={key}
      size="small"
      type={active === key ? 'primary' : 'default'}
      onClick={() => {
        if (range) onChange(range);
      }}
      style={{
        backgroundColor: active === key ? ADS_COLORS.primary.primary : undefined,
        color: active === key ? ADS_COLORS.primary.onPrimary : undefined,
        borderColor: active === key ? ADS_COLORS.primary.primary : undefined,
      }}
    >
      {label}
    </Button>
  );

  return (
    <Space size="middle" wrap>
      {presetButton('Last 7 days', '7d', lastNDays(7))}
      {presetButton('Last 30 days', '30d', lastNDays(30))}
      <DatePicker.RangePicker
        value={[dayjs(value.from), dayjs(value.to)]}
        onChange={(dates) => {
          if (!dates || !dates[0] || !dates[1]) return;
          const [from, to] = dates as [Dayjs, Dayjs];
          if (from.isAfter(to)) return; // safety
          onChange({
            from: from.format('YYYY-MM-DD'),
            to: to.format('YYYY-MM-DD'),
          });
        }}
        disabledDate={(d) => d.isAfter(dayjs(), 'day')}
        allowClear={false}
      />
      <Space size="small">
        <span style={{ color: DS.textTertiary, fontSize: 12 }}>Compare to previous</span>
        <Switch checked={compareEnabled} onChange={onCompareToggle} size="small" />
      </Space>
    </Space>
  );
}
