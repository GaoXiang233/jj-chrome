import React from 'react';
import { FundData } from '../../types/fund';
import { formatNumber, formatCurrency, formatPercent, getGrowthColor, formatTime } from '../../utils/formatter';

interface FundListProps {
  funds: FundData[];
  onRemove: (code: string) => void;
}

const FundList: React.FC<FundListProps> = ({ funds, onRemove }) => {
  return (
    <div className="fund-list">
      {funds.map(fund => (
        <div key={fund.code} className="fund-item">
          <div className="fund-header">
            <div className="fund-info">
              <h3 className="fund-name">{fund.name}</h3>
              <span className="fund-code">{fund.code}</span>
            </div>
            <button 
              className="remove-btn"
              onClick={() => onRemove(fund.code)}
              title="删除"
            >
              ✕
            </button>
          </div>

          <div className="fund-content">
            {fund.estimatedValue === 0 && (
              <div style={{ 
                backgroundColor: '#fff3cd', 
                padding: '8px', 
                borderRadius: '4px', 
                marginBottom: '8px',
                fontSize: '11px',
                color: '#856404',
                lineHeight: '1.5'
              }}>
                <strong>⚠️ 无法从数据源获取数据</strong>
                <br />解决方案：
                <br />• 基于持仓计算（推荐）
                <br />• 手动输入当前净值
              </div>
            )}
            <div className="row">
              <span className="label">实时估值</span>
              <span className="value">{formatCurrency(fund.estimatedValue)}</span>
            </div>
            <div className="row">
              <span className="label">持有份额</span>
              <span className="value">{formatNumber(fund.shares)}</span>
            </div>
            <div className="row">
              <span className="label">当前价值</span>
              <span className="value">{formatCurrency(fund.totalValue)}</span>
            </div>
          </div>

          <div className="fund-footer">
            <div 
              className="growth" 
              style={{ color: getGrowthColor(fund.dailyGrowth) }}
            >
              <span>日涨跌</span>
              <span className="value">{formatPercent(fund.dailyGrowth)}</span>
            </div>
            {fund.profitLossRate !== 0 && (
              <div 
                className="profit"
                style={{ color: getGrowthColor(fund.profitLossRate) }}
              >
                <span>收益率</span>
                <span className="value">{formatPercent(fund.profitLossRate)}</span>
              </div>
            )}
            <div className="update-time">
              {formatTime(fund.lastUpdate)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default FundList;
