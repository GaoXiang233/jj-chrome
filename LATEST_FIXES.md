# 最新修复日志 (2024-02-06)

## 问题修复

### 1. 🎯 弹窗高度为0问题 ✅

**原因**: CSS flexbox 布局没有正确设置根容器高度

**修复方案**:
```css
/* 修复前: 使用 100vh 导致溢出 */
body {
  max-height: 800px;
}
.popup {
  height: 100vh;
  max-height: 800px;
}

/* 修复后: 明确设置精确高度 */
html, body {
  height: 800px;  /* 不是 100vh */
}
#root {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.popup {
  width: 100%;
  height: 100%;
}
```

**修改文件**:
- `src/styles/popup.css` - 修复高度设置
- `src/popup/popup.tsx` - 调整布局结构

---

### 2. 🔧 API 302 循环和 JSONP 解析错误 ✅

**问题**:
- 接口返回 304 (重定向)
- JSONP 格式解析失败
- 某些基金返回空响应 `jsonpgz();`

**原因**:
1. 使用 HTTP 导致 302 重定向到 HTTPS
2. 不同基金返回的 JSONP 格式略有不同
3. 某些基金在非交易时间返回空响应

**修复方案**:

#### 2.1 URL 自动降级策略
```typescript
const urls = [
  `https://fundgz.1234567.com.cn/js/${code}.js`,  // 先尝试 HTTPS（避免302）
  `http://fundgz.1234567.com.cn/js/${code}.js`    // 降级到 HTTP
];

// 按顺序尝试，第一个成功就返回
for (const url of urls) {
  try {
    // 获取数据
    return data;
  } catch (error) {
    // 继续尝试下一个
    continue;
  }
}
```

#### 2.2 改进 JSONP 解析器
```typescript
function parseJSONP(text: string) {
  // 处理空响应
  if (!text || text === 'jsonpgz();') {
    throw new Error('Empty JSONP response');
  }

  // 多级尝试解析：
  // 1. 标准格式: jsonpgz({...});
  // 2. 无分号: jsonpgz({...})
  // 3. 手动提取 jsonpgz( 和最后一个 )
  
  // 第一步：标准正则
  let match = text.match(/jsonpgz\((.*)\);\s*$/);
  
  // 第二步：无分号正则
  if (!match) {
    match = text.match(/jsonpgz\((.*)\)\s*$/);
  }
  
  // 第三步：手动解析
  if (!match) {
    const startIdx = text.indexOf('jsonpgz(');
    const endIdx = text.lastIndexOf(')');
    if (startIdx !== -1 && endIdx !== -1) {
      return JSON.parse(text.substring(startIdx + 8, endIdx));
    }
  }
  
  if (match) {
    return JSON.parse(match[1]);
  }
  
  throw new Error('Invalid JSONP format');
}
```

**修改文件**:
- `src/utils/api.ts` - 完整重写 API 层

---

## 测试建议

### ✅ 测试清单

1. **高度测试**:
   - [ ] 弹窗显示正常高度（800px）
   - [ ] 添加多个基金时可以滚动
   - [ ] 底部按钮始终可见

2. **API 测试**:
   - [ ] 添加基金 006327 (可能返回空或错误)
   - [ ] 添加基金 110022 (正常返回)
   - [ ] 查看控制台日志中是否有 302 错误
   - [ ] 检查是否成功降级到 HTTPS

3. **错误处理**:
   - [ ] 非交易时间添加基金，是否正确处理
   - [ ] 网络错误时的提示信息

### 🔍 调试步骤

1. 打开浏览器 DevTools (F12)
2. 选择"Network"标签页
3. 刷新扩展
4. 查看请求：
   - 应该看到 HTTPS 请求（不应该有 302）
   - 响应应该是 `jsonpgz({...})`格式

---

## 已解决的问题总结

| 问题 | 原因 | 解决方案 |
|------|------|--------|
| 弹窗高度为0 | CSS flexbox 配置错误 | 使用固定 height 而不是 100vh |
| API 302 循环 | 使用 HTTP 而不是 HTTPS | 先尝试 HTTPS，失败降级到 HTTP |
| JSONP 解析失败 | 格式多样性 | 多级正则匹配 + 手动解析 |
| 空响应处理 | 非交易时间 | 添加空响应检测 |

---

## 后续改进建议

- [ ] 添加缓存机制，避免频繁请求
- [ ] 添加请求超时控制
- [ ] 实现离线模式（使用缓存数据）
- [ ] 添加更详细的错误提示给用户

