use wasm_bindgen::prelude::*;
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
pub struct ParseResult {
    pub row_count: usize,
    pub parse_time_ms: f64,
    pub sum: f64,
}

#[wasm_bindgen]
pub fn parse_csv(content: &str) -> Result<JsValue, JsValue> {
    let start = js_sys::Date::now();

    let mut sum: f64 = 0.0;
    let mut row_count: usize = 0;

    // 手动解析 CSV，对标 JS 的简单实现
    let lines: Vec<&str> = content.split('\n').collect();

    // 跳过表头（第一行）
    for i in 1..lines.len() {
        let line = lines[i];
        if line.is_empty() {
            continue;
        }

        // 手动 split，避免分配
        let mut field_start = 0;
        let mut field_idx = 0;

        for (j, ch) in line.char_indices() {
            if ch == ',' {
                if field_idx == 3 {
                    let field_str = &line[field_start..j];
                    if let Ok(val) = field_str.parse::<f64>() {
                        sum += val;
                    }
                    break; // 只需要第4个字段，找到就可以跳出
                }
                field_idx += 1;
                field_start = j + 1;
            }
        }

        // 如果最后一个字段没有逗号结尾
        if field_idx == 3 && field_start < line.len() {
            let field_str = &line[field_start..];
            if let Ok(val) = field_str.parse::<f64>() {
                sum += val;
            }
        }

        row_count += 1;
    }

    let parse_time_ms = js_sys::Date::now() - start;

    let result = ParseResult {
        row_count,
        parse_time_ms,
        sum,
    };

    serde_wasm_bindgen::to_value(&result)
        .map_err(|e| JsValue::from_str(&e.to_string()))
}

#[wasm_bindgen]
pub fn get_wasm_info() -> JsValue {
    serde_wasm_bindgen::to_value(&serde_json::json!({
        "name": "Rust CSV Parser",
        "version": "0.2.0",
        "author": "Luckyfif",
        "description": "Manual CSV parser - zero dependency"
    })).unwrap()
}
