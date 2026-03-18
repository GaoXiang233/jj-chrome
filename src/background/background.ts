import { fetchFundData, fetchMultipleFunds } from '../utils/api';
import { generateFundDataFromHoldings } from '../utils/holdings';
import { 
  getFunds, 
  saveFunds, 
  updateFundData, 
  initStorage,
  updateMultipleFunds
} from '../utils/storage';
import { FundData } from '../types/fund';

// 初始化扩展
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed');
  initStorage();
});

// 监听来自Popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // 代理网络请求（绕过 CORS 限制）
  if (request.action === 'fetchUrl') {
    fetch(request.url)
      .then(response => response.text())
      .then(data => {
        sendResponse({ success: true, data });
      })
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // 异步响应
  }

  if (request.action === 'getFundData') {
    handleGetFundData(request.code).then(data => {
      sendResponse({ success: true, data });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // 保持连接以发送异步响应
  }

  if (request.action === 'refreshAllFunds') {
    handleRefreshAllFunds().then(funds => {
      sendResponse({ success: true, data: funds });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }
});

// 处理单个基金数据获取
async function handleGetFundData(code: string): Promise<FundData> {
  try {
    const funds = await getFunds();
    const fund = funds.find(f => f.code === code);
    
    if (!fund) {
      throw new Error('Fund not found');
    }

    let realTimeData;

    // 如果基金有持仓信息且启用了持仓计算，则使用持仓计算
    if (fund.useHoldingsForEstimate && fund.holdings && fund.holdings.length > 0) {
      console.log(`📊 Using holdings to calculate fund value for ${code}`);
      realTimeData = await generateFundDataFromHoldings(
        fund.code,
        fund.name,
        fund.holdings,
        fund.shares,
        fund.netValue || 0
      );
    } else {
      // 否则从API获取
      realTimeData = await fetchFundData(code);
    }

    const totalValue = realTimeData.estimatedValue * fund.shares;
    const profitLossRate = fund.costPrice 
      ? ((realTimeData.netValue - fund.costPrice) / fund.costPrice) * 100 
      : 0;
    
    const updated: FundData = {
      ...fund,
      ...realTimeData,
      totalValue,
      profitLoss: (realTimeData.netValue - (fund.costPrice || realTimeData.netValue)) * fund.shares,
      profitLossRate,
      lastUpdate: Date.now()
    };
    
    await updateFundData(code, updated);
    return updated;
  } catch (error) {
    throw error;
  }
}

// 刷新所有基金数据
async function handleRefreshAllFunds(): Promise<FundData[]> {
  const funds = await getFunds();
  if (funds.length === 0) return [];

  const results = await fetchMultipleFunds(funds.map(f => f.code));
  const updatedFunds: FundData[] = [];

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const fund = funds[i];

    if (result.status === 'fulfilled') {
      const realTimeData = result.value;
      const totalValue = realTimeData.estimatedValue * fund.shares;
      const profitLossRate = fund.costPrice 
        ? ((realTimeData.netValue - fund.costPrice) / fund.costPrice) * 100 
        : 0;

      const updated: FundData = {
        ...fund,
        ...realTimeData,
        totalValue,
        profitLoss: (realTimeData.netValue - (fund.costPrice || realTimeData.netValue)) * fund.shares,
        profitLossRate,
        lastUpdate: Date.now()
      };
      updatedFunds.push(updated);
    } else {
      // 如果请求失败，使用缓存的数据（但只有在已有数据时）
      // 如果是全0数据（新添加的基金），保持原样
      if (fund.lastUpdate > 0) {
        // 已有数据，保持旧数据
        updatedFunds.push(fund);
      } else {
        // 是新添加的基金且获取失败，继续保持0值状态，不更新
        updatedFunds.push(fund);
      }
    }
  }

  await updateMultipleFunds(updatedFunds);
  return updatedFunds;
}

// 设置定时刷新
chrome.alarms.create('refreshFunds', { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'refreshFunds') {
    try {
      await handleRefreshAllFunds();
      console.log('Auto-refresh completed');
    } catch (error) {
      console.error('Auto-refresh failed:', error);
    }
  }
});
