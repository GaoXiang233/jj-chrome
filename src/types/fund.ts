// 基金基础信息
export interface Fund {
  code: string;           // 基金代码 (6位)
  name: string;           // 基金名称
  shares: number;         // 持有份额
  costPrice?: number;     // 成本价（可选，用于收益计算）
  currentNetValue?: number; // 当前净值（用户手动输入，用于某些无法从API获取的基金）
  addedAt: number;        // 添加时间戳
}

// 基金实时数据
export interface FundRealTimeData {
  code: string;
  name: string;
  netValue: number;       // 当前净值
  estimatedValue: number; // 实时估值
  dailyGrowth: number;    // 日涨幅 (%)
}

// 合并后的完整基金数据（用于UI显示）
export interface FundData extends Fund, FundRealTimeData {
  totalValue: number;     // 当前总价值 = estimatedValue * shares
  profitLoss: number;     // 收益额
  profitLossRate: number; // 收益率 (%)
  lastUpdate: number;     // 最后更新时间
  holdings?: FundHolding[]; // 基金持仓列表
  useHoldingsForEstimate?: boolean; // 是否使用持仓计算估值
}

// 存储结构
export interface StorageData {
  funds: FundData[];
  settings: {
    refreshInterval: number;  // 刷新间隔(ms)
    autoRefresh: boolean;
  };
}

// 基金持仓信息
export interface FundHolding {
  stockCode: string;    // 股票代码（如：000858）
  stockName: string;    // 股票名称
  shares: number;       // 持仓数量
  percentage: number;   // 占比 (%)
  currentPrice?: number; // 当前价格（实时获取）
  dayGrowth?: number;   // 日涨幅 (%)
}

// 扩展 Fund 接口支持持仓
export interface FundWithHoldings extends Fund {
  holdings?: FundHolding[]; // 基金持仓列表
  useHoldingsForEstimate?: boolean; // 是否使用持仓计算估值
}

// API 响应类型
export interface APIResponse {
  success: boolean;
  data?: any;
  error?: string;
}
