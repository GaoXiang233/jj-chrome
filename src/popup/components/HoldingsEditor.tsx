import React, { useState } from 'react';
import { FundHolding } from '../../types/fund';

interface HoldingsEditorProps {
  holdings: FundHolding[];
  onChange: (holdings: FundHolding[]) => void;
}

const HoldingsEditor: React.FC<HoldingsEditorProps> = ({ holdings, onChange }) => {
  const [newHolding, setNewHolding] = useState<Partial<FundHolding>>({});
  const [importText, setImportText] = useState('');
  const [showImporter, setShowImporter] = useState(false);

  const addHolding = () => {
    if (!newHolding.stockCode || !newHolding.stockName || !newHolding.shares) {
      alert('请填写完整的持仓信息');
      return;
    }

    const holding: FundHolding = {
      stockCode: newHolding.stockCode,
      stockName: newHolding.stockName,
      shares: newHolding.shares,
      percentage: newHolding.percentage || 0
    };

    onChange([...holdings, holding]);
    setNewHolding({});
  };

  const removeHolding = (index: number) => {
    onChange(holdings.filter((_, i) => i !== index));
  };

  /**
   * 解析导入的文本
   * 支持的格式:
   * 1. 每行一个: 代码 名称 数量 (如: 000858 盐业股份 5000)
   * 2. 逗号分隔: 代码,名称,数量 (如: 000858,盐业股份,5000)
   * 3. Tab分隔: 代码\t名称\t数量
   */
  const parseImportText = () => {
    try {
      const lines = importText.trim().split('\n').filter(line => line.trim());
      const newHoldings: FundHolding[] = [];

      for (const line of lines) {
        let code = '', name = '', sharesStr = '', percentage = '';

        // 尝试不同的分隔符
        if (line.includes('\t')) {
          [code, name, sharesStr, percentage] = line.split('\t').map(s => s.trim());
        } else if (line.includes(',')) {
          [code, name, sharesStr, percentage] = line.split(',').map(s => s.trim());
        } else {
          [code, name, sharesStr, percentage] = line.split(/\s+/);
        }

        if (!code || !name || !sharesStr) continue;

        // 清理代码（移除非数字字符）
        code = code.replace(/\D/g, '').substring(0, 6);
        if (code.length !== 6) continue;

        const shares = parseFloat(sharesStr);
        if (isNaN(shares) || shares <= 0) continue;

        const pct = percentage ? parseFloat(percentage) : 0;

        newHoldings.push({
          stockCode: code,
          stockName: name,
          shares,
          percentage: pct
        });
      }

      if (newHoldings.length === 0) {
        alert('未能解析任何持仓数据。请确保格式正确。');
        return;
      }

      // 合并已有的和新导入的
      onChange([...holdings, ...newHoldings]);
      setImportText('');
      setShowImporter(false);
      alert(`成功导入 ${newHoldings.length} 个持仓`);
    } catch (error) {
      alert(`解析失败: ${(error as Error).message}`);
    }
  };

  return (
    <div className="holdings-editor">
      <div style={{ marginBottom: '12px' }}>
        <h4 style={{ marginBottom: '8px', marginTop: '0' }}>添加持仓</h4>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
          <input
            type="text"
            placeholder="股票代码 (如: 000858)"
            value={newHolding.stockCode || ''}
            onChange={e => setNewHolding({ ...newHolding, stockCode: e.target.value })}
            maxLength={6}
            style={{ padding: '6px', fontSize: '12px' }}
          />
          <input
            type="text"
            placeholder="股票名称"
            value={newHolding.stockName || ''}
            onChange={e => setNewHolding({ ...newHolding, stockName: e.target.value })}
            style={{ padding: '6px', fontSize: '12px' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
          <input
            type="number"
            placeholder="持仓数量"
            value={newHolding.shares || ''}
            onChange={e => setNewHolding({ ...newHolding, shares: parseFloat(e.target.value) })}
            step="1"
            style={{ padding: '6px', fontSize: '12px' }}
          />
          <input
            type="number"
            placeholder="占比 (%)"
            value={newHolding.percentage || ''}
            onChange={e => setNewHolding({ ...newHolding, percentage: parseFloat(e.target.value) })}
            step="0.01"
            style={{ padding: '6px', fontSize: '12px' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
          <button
            onClick={addHolding}
            style={{
              padding: '6px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            添加单个
          </button>
          <button
            onClick={() => setShowImporter(!showImporter)}
            style={{
              padding: '6px',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            {showImporter ? '收起批量导入' : '批量导入'}
          </button>
        </div>
      </div>

      {showImporter && (
        <div
          style={{
            marginBottom: '12px',
            padding: '8px',
            backgroundColor: '#f0f7ff',
            border: '1px solid #2196F3',
            borderRadius: '4px'
          }}
        >
          <h5 style={{ marginTop: '0', marginBottom: '6px', color: '#2196F3' }}>批量导入持仓</h5>
          <p style={{ fontSize: '11px', color: '#666', margin: '0 0 8px 0' }}>
            支持格式: 每行一个，用空格、逗号或Tab分隔
            <br />
            示例: 000858 盐业股份 5000 或 000858,盐业股份,5000
          </p>
          <textarea
            value={importText}
            onChange={e => setImportText(e.target.value)}
            placeholder="粘贴持仓数据（每行一个）&#10;示例:&#10;000858 盐业股份 5000&#10;000666 中国人保 3000"
            style={{
              width: '100%',
              height: '80px',
              padding: '6px',
              fontSize: '11px',
              fontFamily: 'monospace',
              border: '1px solid #ddd',
              borderRadius: '4px',
              boxSizing: 'border-box',
              marginBottom: '8px',
              resize: 'vertical'
            }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              onClick={() => setShowImporter(false)}
              style={{
                padding: '6px',
                backgroundColor: '#ccc',
                color: '#333',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              取消
            </button>
            <button
              onClick={parseImportText}
              style={{
                padding: '6px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              导入
            </button>
          </div>
        </div>
      )}

      {holdings.length > 0 && (
        <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #eee' }}>
          <h4 style={{ marginBottom: '8px', marginTop: '0' }}>已添加持仓 ({holdings.length})</h4>
          {holdings.map((holding, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px',
                backgroundColor: '#f9f9f9',
                borderRadius: '4px',
                marginBottom: '6px',
                fontSize: '12px'
              }}
            >
              <div>
                <strong>{holding.stockCode}</strong> {holding.stockName}
                <br />
                {holding.shares} 股 ({holding.percentage}%)
              </div>
              <button
                onClick={() => removeHolding(idx)}
                style={{
                  padding: '4px 8px',
                  backgroundColor: '#ff6b6b',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                删除
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HoldingsEditor;
