import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { FundData } from '../types/fund';
import FundList from './components/FundList';
import AddFundModal from './components/AddFundModal';
import '../styles/popup.css';

const Popup: React.FC = () => {
  const [funds, setFunds] = useState<FundData[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [totalAssets, setTotalAssets] = useState(0);

  // 初始加载
  useEffect(() => {
    loadFunds();
  }, []);

  // 定时刷新（每60秒）
  useEffect(() => {
    if (funds.length === 0) {
      setLoading(false);
      return;
    }

    // 初始刷新（立即刷新）
    refreshFunds();
    setLoading(false);

    // 定时刷新（每60秒）
    const interval = setInterval(refreshFunds, 60000);
    return () => clearInterval(interval);
  }, [funds.length]); // 只依赖 funds.length 的变化

  const loadFunds = async () => {
    try {
      const result = await chrome.storage.local.get('fundTrackerData');
      const fundList = result.fundTrackerData?.funds || [];
      setFunds(fundList);
      calculateTotal(fundList);
    } catch (error) {
      console.error('Error loading funds:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshFunds = async () => {
    try {
      chrome.runtime.sendMessage(
        { action: 'refreshAllFunds' },
        (response) => {
          if (response?.success) {
            setFunds(response.data);
            calculateTotal(response.data);
          }
        }
      );
    } catch (error) {
      console.error('Error refreshing funds:', error);
    }
  };

  const calculateTotal = (fundList: FundData[]) => {
    const total = fundList.reduce((sum, fund) => sum + fund.totalValue, 0);
    setTotalAssets(total);
  };

  const handleAddFund = async (fundInfo: any) => {
    try {
      // 通过Storage API添加
      const result = await chrome.storage.local.get('fundTrackerData');
      if (result.fundTrackerData) {
        // 如果用户手动输入了净值，则直接使用
        const initialNetValue = fundInfo.currentNetValue || 0;
        const initialTotalValue = initialNetValue * fundInfo.shares;
        
        result.fundTrackerData.funds.push({
          ...fundInfo,
          addedAt: Date.now(),
          netValue: initialNetValue,
          estimatedValue: initialNetValue,
          dailyGrowth: 0,
          totalValue: initialTotalValue,
          profitLoss: fundInfo.costPrice ? (initialNetValue - fundInfo.costPrice) * fundInfo.shares : 0,
          profitLossRate: fundInfo.costPrice ? ((initialNetValue - fundInfo.costPrice) / fundInfo.costPrice) * 100 : 0,
          lastUpdate: initialNetValue > 0 ? Date.now() : 0
        });
        await chrome.storage.local.set({ fundTrackerData: result.fundTrackerData });
        
        // 刷新数据
        await refreshFunds();
        setShowAddModal(false);
      }
    } catch (error) {
      console.error('Error adding fund:', error);
    }
  };

  const handleRemoveFund = async (code: string) => {
    try {
      const result = await chrome.storage.local.get('fundTrackerData');
      if (result.fundTrackerData) {
        result.fundTrackerData.funds = result.fundTrackerData.funds.filter(
          (f: FundData) => f.code !== code
        );
        await chrome.storage.local.set({ fundTrackerData: result.fundTrackerData });
        
        // 刷新列表
        const newFunds = result.fundTrackerData.funds;
        setFunds(newFunds);
        calculateTotal(newFunds);
      }
    } catch (error) {
      console.error('Error removing fund:', error);
    }
  };

  const handleManualRefresh = async () => {
    setLoading(true);
    await refreshFunds();
    setTimeout(() => setLoading(false), 500);
  };

  return (
    <div className="popup">
      <div className="popup-header">
        <div className="total-assets">
          <span className="label">总资产</span>
          <span className="amount">¥ {totalAssets.toFixed(2)}</span>
        </div>
        <button 
          className="refresh-btn" 
          onClick={handleManualRefresh}
          disabled={loading}
          title="刷新"
        >
          🔄
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        ) : funds.length === 0 ? (
          <div className="empty-state">
            <p>还没有添加基金</p>
            <p className="hint">点击下方按钮添加你购买的基金</p>
          </div>
        ) : (
          <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
            <FundList funds={funds} onRemove={handleRemoveFund} />
          </div>
        )}
      </div>

      <button 
        className="add-fund-btn"
        style={{ margin: '16px', borderRadius: '4px' }}
        onClick={() => setShowAddModal(true)}
      >
        + 添加基金
      </button>

      {showAddModal && (
        <AddFundModal 
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddFund}
        />
      )}
    </div>
  );
};

export default Popup;

// 挂载React应用
const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<Popup />);
