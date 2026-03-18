import { FundHolding, FundRealTimeData } from '../types/fund';

// 通过 Service Worker 代理网络请求
async function fetchViaBackgroundWorker(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { action: 'fetchUrl', url },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response?.success) {
          resolve(response.data);
        } else {
          reject(new Error(response?.error || 'Unknown error'));
        }
      }
    );
  });
}

/**
 * 从新浪财经获取股票实时行情
 * @param stockCode 股票代码（如：000858）
 */
export async function getStockPrice(stockCode: string): Promise<{
  price: number;
  dayGrowth: number;
  name: string;
}> {
  try {
    // 新浪财经 API: var hq_str_sz000858="盐业股份,16.45,16.45,16.45,..."
    const code = `sz${stockCode}`; // 假设都是深市，可根据需要改进
    const url = `https://hq.sinajs.cn/?list=${code}`;
    const text = await fetchViaBackgroundWorker(url);

    // 解析新浪财经格式
    const match = text.match(/hq_str_\w+="([^"]+)"/);
    if (!match) {
      throw new Error('Invalid Sina response format');
    }

    const parts = match[1].split(',');
    if (parts.length < 4) {
      throw new Error('Insufficient fields in response');
    }

    const name = parts[0];
    const price = parseFloat(parts[1]); // 当前价格
    const prevClose = parseFloat(parts[2]); // 昨日收盘价
    const dayGrowth = ((price - prevClose) / prevClose) * 100; // 日涨幅百分比

    if (price === 0) {
      throw new Error('Invalid stock price');
    }

    console.log(`✓ Stock ${stockCode} (${name}): ${price}, ${dayGrowth.toFixed(2)}%`);
    return { price, dayGrowth, name };
  } catch (error) {
    console.error(`Failed to fetch stock ${stockCode}:`, (error as Error).message);
    throw error;
  }
}

/**
 * 基于持仓列表计算基金的实时估值
 * @param holdings 持仓列表
 * @param fundShares 基金份额
 * @param lastNetValue 上一个交易日净值（用于计算日涨幅）
 */
export async function calculateFundValueFromHoldings(
  holdings: FundHolding[],
  fundShares: number,
  lastNetValue: number = 0
): Promise<{
  estimatedValue: number;
  dailyGrowth: number;
  holdingDetails: Array<FundHolding & { currentPrice: number; dayGrowth: number }>;
}> {
  console.log(`📊 Calculating fund value from ${holdings.length} holdings...`);

  const details: Array<FundHolding & { currentPrice: number; dayGrowth: number }> = [];
  let totalValue = 0;

  // 并行获取所有股票价格
  const stockPricePromises = holdings.map(async (holding) => {
    try {
      const { price, dayGrowth } = await getStockPrice(holding.stockCode);
      const holdingValue = price * holding.shares;
      totalValue += holdingValue;
      
      details.push({
        ...holding,
        currentPrice: price,
        dayGrowth
      });
      
      console.log(`  • ${holding.stockCode} ${holding.stockName}: ${holding.shares} shares @ ${price} = ${holdingValue}`);
    } catch (error) {
      console.warn(`  ⚠️ Failed to fetch ${holding.stockCode}:`, (error as Error).message);
      // 失败时使用旧价格
      if (holding.currentPrice) {
        const holdingValue = holding.currentPrice * holding.shares;
        totalValue += holdingValue;
        details.push({
          ...holding,
          currentPrice: holding.currentPrice,
          dayGrowth: holding.dayGrowth || 0
        });
      }
    }
  });

  await Promise.all(stockPricePromises);

  // 计算基金净值
  const estimatedValue = fundShares > 0 ? totalValue / fundShares : 0;
  
  // 计算日涨幅
  let dailyGrowth = 0;
  if (lastNetValue > 0) {
    dailyGrowth = ((estimatedValue - lastNetValue) / lastNetValue) * 100;
  }

  console.log(`✅ Fund estimated value: ${estimatedValue.toFixed(4)}, Daily growth: ${dailyGrowth.toFixed(2)}%`);

  return {
    estimatedValue,
    dailyGrowth,
    holdingDetails: details
  };
}

/**
 * 生成基金数据（使用持仓计算）
 */
export async function generateFundDataFromHoldings(
  code: string,
  name: string,
  holdings: FundHolding[],
  fundShares: number,
  lastNetValue: number = 0
): Promise<FundRealTimeData> {
  const result = await calculateFundValueFromHoldings(holdings, fundShares, lastNetValue);

  return {
    code,
    name,
    netValue: result.estimatedValue,
    estimatedValue: result.estimatedValue,
    dailyGrowth: result.dailyGrowth
  };
}
