import { Fund, FundData, StorageData } from '../types/fund';

const STORAGE_KEY = 'fundTrackerData';

// 初始化存储
export async function initStorage(): Promise<void> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  if (!data[STORAGE_KEY]) {
    const initialData: StorageData = {
      funds: [],
      settings: {
        refreshInterval: 60000,
        autoRefresh: true
      }
    };
    await chrome.storage.local.set({
      [STORAGE_KEY]: initialData
    });
  }
}

// 获取所有基金
export async function getFunds(): Promise<FundData[]> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY]?.funds || [];
}

// 保存所有基金
export async function saveFunds(funds: FundData[]): Promise<void> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const storageData: StorageData = data[STORAGE_KEY] || {
    funds: [],
    settings: { refreshInterval: 60000, autoRefresh: true }
  };
  storageData.funds = funds;
  await chrome.storage.local.set({ [STORAGE_KEY]: storageData });
}

// 添加基金
export async function addFund(fund: Fund): Promise<void> {
  const funds = await getFunds();
  const fundData: FundData = {
    ...fund,
    netValue: 0,
    estimatedValue: 0,
    dailyGrowth: 0,
    totalValue: 0,
    profitLoss: 0,
    profitLossRate: 0,
    lastUpdate: 0
  };
  funds.push(fundData);
  await saveFunds(funds);
}

// 删除基金
export async function removeFund(code: string): Promise<void> {
  const funds = await getFunds();
  const filtered = funds.filter(f => f.code !== code);
  await saveFunds(filtered);
}

// 更新基金数据
export async function updateFundData(code: string, data: Partial<FundData>): Promise<void> {
  const funds = await getFunds();
  const fund = funds.find(f => f.code === code);
  if (fund) {
    Object.assign(fund, data, { lastUpdate: Date.now() });
    await saveFunds(funds);
  }
}

// 批量更新基金数据
export async function updateMultipleFunds(fundsData: FundData[]): Promise<void> {
  await saveFunds(fundsData);
}

// 获取设置
export async function getSettings() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY]?.settings || { refreshInterval: 60000, autoRefresh: true };
}

// 保存设置
export async function saveSettings(settings: any): Promise<void> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const storageData: StorageData = data[STORAGE_KEY] || {
    funds: [],
    settings: { refreshInterval: 60000, autoRefresh: true }
  };
  storageData.settings = settings;
  await chrome.storage.local.set({ [STORAGE_KEY]: storageData });
}
