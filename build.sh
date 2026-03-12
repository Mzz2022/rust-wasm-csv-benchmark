#!/bin/bash

# Rust + WASM CSV Parser Build Script
# 用于编译 WASM 模块的便捷脚本

set -e

echo "🦀 Building Rust WASM module..."
echo ""

# 进入 Rust 项目目录
cd csv-parser

# 检查 wasm-pack 是否安装
if ! command -v wasm-pack &> /dev/null; then
    echo "❌ wasm-pack not found!"
    echo "Please install wasm-pack:"
    echo "  cargo install wasm-pack"
    exit 1
fi

# 编译 WASM
echo "📦 Running wasm-pack..."
wasm-pack build --target web

# 检查编译结果
if [ ! -d "pkg" ]; then
    echo "❌ Build failed - pkg directory not found"
    exit 1
fi

# 创建项目根目录的 pkg 目录（如果不存在）
if [ ! -d "../pkg" ]; then
    mkdir -p ../pkg
fi

# 复制到项目根目录
echo "📋 Copying to project root..."
cp -r pkg/* ../pkg/

# 返回项目根目录
cd ..

echo ""
echo "✅ Build completed successfully!"
echo "📦 WASM files are in: ./pkg/"
echo ""
echo "File sizes:"
ls -lh pkg/*.wasm 2>/dev/null || echo "  (no .wasm file found)"
echo ""
echo "You can now run: npm run dev"
