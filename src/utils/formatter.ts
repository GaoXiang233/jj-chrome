// 格式化数字（保留指定小数位）
export function formatNumber(value: number, decimals = 2): string {
  if (isNaN(value)) return '0.00';
  return value.toFixed(decimals);
}

// 格式化金额
export function formatCurrency(value: number, decimals = 2): string {
  if (isNaN(value)) return '¥ 0.00';
  return `¥ ${value.toFixed(decimals)}`;
}

// 格式化百分比
export function formatPercent(value: number, decimals = 2): string {
  if (isNaN(value)) return '0.00%';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

// 格式化时间
export function formatTime(timestamp: number): string {
  if (!timestamp || timestamp === 0) return '未更新';
  try {
    const date = new Date(timestamp);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  } catch (error) {
    return '未更新';
  }
}

// 根据涨跌幅返回颜色
export function getGrowthColor(value: number): string {
  if (value > 0) return '#ef4444';      // 红色（涨）
  if (value < 0) return '#22c55e';      // 绿色（跌）
  return '#666666';                      // 灰色（平）
}

// 获取涨跌对应的符号和颜色
export function getGrowthDisplay(value: number): { text: string; color: string } {
  const text = formatPercent(value);
  const color = getGrowthColor(value);
  return { text, color };
}
