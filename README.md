# Rust + WASM CSV Performance Benchmark

> 前端 JavaScript vs Rust WebAssembly CSV 解析性能对比演示项目

这是一个展示 Rust + WebAssembly 在前端性能优化方面优势的实战项目，通过实际的 CSV 解析场景，对比 JavaScript 原生实现和 WASM 实现的性能差异。

[![Live Demo](https://img.shields.io/badge/demo-online-blue)](https://your-demo-url.com)
[![Rust](https://img.shields.io/badge/rust-1.74+-orange.svg)](https://www.rust-lang.org/)
[![WebAssembly](https://img.shields.io/badge/wasm-browser-purple.svg)](https://webassembly.org/)

## ✨ 特性

- 📊 **可视化性能对比** - 实时对比 JS 原生解析 vs Rust + WASM 解析性能
- 🚀 **多种测试模式** - 支持生成测试数据和上传本地 CSV 文件
- 📈 **详细性能指标** - 显示解析时间、行数、数据大小、计算结果
- 🎨 **精美 UI 设计** - 现代化暗色主题界面
- 💡 **技术科普** - 内置 WebAssembly 和 Rust 技术介绍

## 📊 性能对比数据

| 数据规模 | 文件大小 | JavaScript | Rust + WASM | 性能提升 |
|---------|---------|-----------|-------------|----------|
| 1,000 行 | ~64KB | ~0.5ms | ~1ms | JS 更快 |
| 10,000 行 | ~640KB | ~2ms | ~2ms | 持平 |
| 50,000 行 | ~2.96MB | 12.30ms | 8.00ms | **1.54x** ⚡ |
| 100,000 行 | ~6.4MB | ~25ms | ~15ms | **1.67x** ⚡ |
| 500,000 行 | ~31MB | 150-171ms | 73-81ms | **1.85x-2.32x** ⚡ |

> 测试环境：MacBook Pro (Apple Silicon), Chrome 最新版

### 关键发现

- **小数据量** (< 10K 行)：JS 足够快，WASM 初始化开销反而可能更慢
- **中等数据量** (10K-100K 行)：WASM 开始显现优势
- **大数据量** (> 100K 行)：WASM 优势明显，性能提升可达 **2x+**

## 🛠️ 技术栈

- **前端框架**: Vanilla JavaScript + Vite
- **WASM 编译**: Rust + wasm-pack
- **样式**: 纯 CSS（暗色主题）
- **构建工具**: Vite 5.x

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/your-username/rust-wasm-csv-benchmark.git
cd rust-wasm-csv-benchmark
```

### 2. 安装依赖

```bash
npm install
```

### 3. 编译 WASM 模块

#### 方式 A：使用 rustup（推荐）

```bash
# 安装 Rust（如果没有）
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# 安装 wasm-pack
cargo install wasm-pack

# 编译 WASM
cd csv-parser
wasm-pack build --target web

# 复制到项目根目录
cp -r pkg/* ../pkg/
cd ..
```

#### 方式 B：使用系统 Rust（如 Homebrew）

```bash
# 确保 rustup 的 cargo 优先
export PATH="$HOME/.cargo/bin:$PATH"

# 然后执行编译
cd csv-parser
wasm-pack build --target web
cp -r pkg/* ../pkg/
cd ..
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:5173 查看效果

## 📁 项目结构

```
rust-wasm-csv-benchmark/
├── index.html              # 主页面
├── main.js                 # 前端逻辑
├── vite.config.js          # Vite 配置
├── package.json            # npm 配置
├── README.md               # 项目说明
├── rust-wasm-csv-optimization.md  # 技术博客
├── pkg/                    # WASM 编译输出（运行 `wasm-pack build` 后生成）
│   ├── csv_parser.js       # JavaScript 绑定
│   ├── csv_parser_bg.wasm  # ⭐ WASM 二进制文件
│   └── csv_parser.d.ts     # TypeScript 类型定义
└── csv-parser/             # Rust WASM 项目
    ├── Cargo.toml          # Rust 项目配置
    └── src/
        └── lib.rs          # CSV 解析实现
```

## 🔧 核心实现

### Rust 手动解析器（零依赖）

```rust
#[wasm_bindgen]
pub fn parse_csv(content: &str) -> Result<JsValue, JsValue> {
    let start = js_sys::Date::now();

    let mut sum: f64 = 0.0;
    let mut row_count: usize = 0;

    let lines: Vec<&str> = content.split('\n').collect();

    // 跳过表头，手动解析
    for i in 1..lines.len() {
        let line = lines[i];
        if line.is_empty() { continue; }

        // 只解析需要的字段，找到后立即跳出
        let mut field_start = 0;
        let mut field_idx = 0;

        for (j, ch) in line.char_indices() {
            if ch == ',' {
                if field_idx == 3 {
                    let field_str = &line[field_start..j];
                    if let Ok(val) = field_str.parse::<f64>() {
                        sum += val;
                    }
                    break;
                }
                field_idx += 1;
                field_start = j + 1;
            }
        }
        row_count += 1;
    }

    // 只返回计算结果，不返回原始数据
    let result = ParseResult {
        row_count,
        parse_time_ms: js_sys::Date::now() - start,
        sum,
    };

    serde_wasm_bindgen::to_value(&result)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}
```

### 性能优化要点

1. **避免数据传输开销** - 只返回计算结果，不返回原始数据
2. **零依赖** - 手动实现解析器，移除高级 CSV 库
3. **切片操作** - 使用 `&str` 切片而非创建 `String`
4. **提前退出** - 找到目标字段后立即跳出循环

## 📖 相关文章

详细的技术分析和优化过程请查看：
- [技术博客：Rust + WASM 助力前端 CSV 解析性能提升 2 倍](./rust-wasm-csv-optimization.md)

## 🎯 适用场景

| 场景 | 推荐方案 |
|------|----------|
| 小文件解析 (< 1MB) | 纯 JavaScript 足够 |
| 中等文件 (1-10MB) | 根据需求选择，WASM 开始显现优势 |
| 大文件 (> 10MB) | ✅ Rust + WASM（1.5x-2x+ 提升） |
| 复杂计算（图像处理、加密等） | ✅ Rust + WASM |
| 简单 DOM 操作 | 纯 JavaScript |

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🌟 致谢

- [Rust Wasm Book](https://rustwasm.github.io/docs/book/) - 官方文档
- [wasm-bindgen](https://github.com/rustwasm/wasm-bindgen) - Rust ↔ JavaScript 互操作
- [Vite](https://vitejs.dev/) - 下一代前端构建工具

---

Made with 💙 by [Luckyfif](https://github.com/luckyfif)

如果这个项目对你有帮助，请给个 ⭐️ Star！
