// 导入 WASM 模块
// 真实 WASM 模块默认导出初始化函数，同时有命名导出
import initWasmModule, { parse_csv, get_wasm_info } from './pkg/csv_parser.js';

let wasmModule = null;
let csvData = null;

// 初始化 WASM 模块
async function initWasm() {
  try {
    wasmModule = await initWasmModule();
    console.log('WASM 模块加载成功');
    console.log('WASM Info:', get_wasm_info());
    return true;
  } catch (error) {
    console.error('WASM 加载失败:', error);
    return false;
  }
}

// 生成测试 CSV 数据
function generateCSVData(rowCount) {
  const headers = ['ID', 'Name', 'Email', 'Value', 'Date', 'Category'];
  let csv = headers.join(',') + '\n';
  
  const categories = ['Electronics', 'Clothing', 'Food', 'Books', 'Sports', 'Home'];
  const domains = ['gmail.com', 'qq.com', '163.com', 'outlook.com', 'icloud.com'];
  
  for (let i = 1; i <= rowCount; i++) {
    const id = i;
    const name = `User_${i}`;
    const email = `user${i}@${domains[i % domains.length]}`;
    const value = (Math.random() * 10000).toFixed(2);
    const date = `2024-${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`;
    const category = categories[i % categories.length];
    
    csv += `${id},${name},${email},${value},${date},${category}\n`;
  }
  
  return csv;
}

// JavaScript 原生 CSV 解析
function parseCSVWithJS(csvContent) {
  const start = performance.now();
  
  const lines = csvContent.split('\n');
  const headers = lines[0].split(',');
  
  const data = [];
  let sum = 0;
  
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    
    const row = lines[i].split(',');
    data.push(row);
    
    // 计算第四列的数值总和
    if (row.length >= 4) {
      const val = parseFloat(row[3]);
      if (!isNaN(val)) {
        sum += val;
      }
    }
  }
  
  const end = performance.now();
  
  return {
    data,
    headers,
    row_count: data.length,
    parse_time_ms: end - start,
    sum
  };
}

// 格式化文件大小
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// 更新 UI 显示
function updateUI(result, type) {
  const timeEl = document.getElementById(`${type}Time`);
  const rowsEl = document.getElementById(`${type}Rows`);
  const sizeEl = document.getElementById(`${type}Size`);
  const sumEl = document.getElementById(`${type}Sum`);
  
  timeEl.innerHTML = `${result.parse_time_ms.toFixed(2)}<span class="time-unit">ms</span>`;
  rowsEl.textContent = result.row_count.toLocaleString();
  sizeEl.textContent = formatFileSize(new TextEncoder().encode(csvData).length);
  sumEl.textContent = result.sum.toFixed(2);
}

// 更新对比图表
function updateComparison(jsResult, wasmResult) {
  const maxTime = Math.max(jsResult.parse_time_ms, wasmResult.parse_time_ms);
  
  const jsBar = document.getElementById('jsBar');
  const wasmBar = document.getElementById('wasmBar');
  
  const jsPercent = (jsResult.parse_time_ms / maxTime) * 100;
  const wasmPercent = (wasmResult.parse_time_ms / maxTime) * 100;
  
  jsBar.style.width = `${Math.max(jsPercent, 5)}%`;
  jsBar.textContent = `${jsResult.parse_time_ms.toFixed(2)}ms`;
  
  wasmBar.style.width = `${Math.max(wasmPercent, 5)}%`;
  wasmBar.textContent = `${wasmResult.parse_time_ms.toFixed(2)}ms`;
  
  // 计算加速比
  const speedup = jsResult.parse_time_ms / wasmResult.parse_time_ms;
  const speedupBadge = document.getElementById('speedupBadge');
  speedupBadge.textContent = `🚀 WASM 速度提升: ${speedup.toFixed(2)}x`;
}

// 运行基准测试
async function runBenchmark() {
  const runBtn = document.getElementById('runBtn');
  runBtn.disabled = true;
  runBtn.innerHTML = '<span class="spinner"></span> 测试中...';
  
  // 获取数据源
  const dataSource = document.getElementById('dataSource').value;
  
  if (dataSource === 'generate') {
    const rowCount = parseInt(document.getElementById('rowCount').value);
    csvData = generateCSVData(rowCount);
  }
  
  if (!csvData) {
    alert('请先选择 CSV 文件或生成测试数据');
    runBtn.disabled = false;
    runBtn.innerHTML = '🚀 开始测试';
    return;
  }
  
  console.log(`测试数据大小: ${formatFileSize(new TextEncoder().encode(csvData).length)}`);
  
  // 先测试 JavaScript
  console.log('开始 JavaScript 解析测试...');
  const jsResult = parseCSVWithJS(csvData);
  console.log('JavaScript 解析完成:', jsResult);
  updateUI(jsResult, 'js');
  
  // 再测试 WASM
  console.log('开始 WASM 解析测试...');
  try {
    const wasmResult = parse_csv(csvData);
    console.log('WASM 解析完成:', wasmResult);
    updateUI(wasmResult, 'wasm');
    updateComparison(jsResult, wasmResult);
  } catch (error) {
    console.error('WASM 解析失败:', error);
    alert('WASM 解析失败: ' + error.message);
  }
  
  runBtn.disabled = false;
  runBtn.innerHTML = '🚀 开始测试';
}

// 事件监听
document.addEventListener('DOMContentLoaded', async () => {
  // 初始化 WASM
  const wasmReady = await initWasm();
  
  if (!wasmReady) {
    alert('WASM 模块加载失败，请刷新页面重试');
    return;
  }
  
  // 数据源切换
  const dataSourceSelect = document.getElementById('dataSource');
  const rowCountGroup = document.getElementById('rowCountGroup');
  const fileGroup = document.getElementById('fileGroup');
  
  dataSourceSelect.addEventListener('change', (e) => {
    if (e.target.value === 'generate') {
      rowCountGroup.style.display = 'block';
      fileGroup.style.display = 'none';
    } else {
      rowCountGroup.style.display = 'none';
      fileGroup.style.display = 'block';
    }
  });
  
  // 文件上传
  const fileInput = document.getElementById('fileInput');
  const fileDisplay = document.getElementById('fileDisplay');
  
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      fileDisplay.textContent = `📄 ${file.name} (${formatFileSize(file.size)})`;
      
      // 读取文件内容
      csvData = await file.text();
      console.log('文件加载完成，大小:', formatFileSize(csvData.length));
    }
  });
  
  // 运行按钮
  const runBtn = document.getElementById('runBtn');
  runBtn.addEventListener('click', runBenchmark);
});
