use serde::Serialize;
use std::num::NonZeroUsize;

/// 強型別 1-based 節點識別碼：編譯期與型別層直接杜絕 `node-0` 錯位問題。
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct NodeId(NonZeroUsize);

impl NodeId {
    /// 建立 1-based `NodeId`；若傳入 0 回傳 `None`，使非法狀態無法建構。
    #[must_use]
    pub fn from_one_based(index: usize) -> Option<Self> {
        NonZeroUsize::new(index).map(Self)
    }

    /// 格式化為與前端 `builder.ts` 一致的 `node-1`, `node-2`, ...
    #[must_use]
    pub fn to_label(self) -> String {
        format!("node-{}", self.0.get())
    }
}

/// 強型別層序 Token：將「空節點」與「有效值」在型別層徹底分離。
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TreeToken {
    Empty,
    Value(String),
}

impl TreeToken {
    #[must_use]
    pub fn into_option(self) -> Option<String> {
        match self {
            Self::Empty => None,
            Self::Value(v) => Some(v),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ParseTreeOutput {
    pub tokens: Vec<Option<String>>,
    pub non_null_count: usize,
    pub first_node_id: Option<String>,
}

fn is_null_keyword(value: &str) -> bool {
    matches!(
        value.to_ascii_lowercase().as_str(),
        "" | "null" | "none" | "nil" | "undefined" | "-"
    )
}

fn strip_matching_quotes(part: &str) -> &str {
    if part.len() >= 2
        && ((part.starts_with('"') && part.ends_with('"'))
            || (part.starts_with('\'') && part.ends_with('\'')))
    {
        part[1..part.len() - 1].trim()
    } else {
        part
    }
}

fn parse_token_str(raw: &str) -> TreeToken {
    let cleaned = strip_matching_quotes(raw.trim());
    if is_null_keyword(cleaned) {
        TreeToken::Empty
    } else {
        TreeToken::Value(cleaned.to_string())
    }
}

/// 以純 Rust O(L) 解析精簡層序樹狀資料（相容 BOM、JSON 陣列、CSV 連續逗號、空白與換行）。
/// 時間複雜度：O(L)，L 為輸入字串長度
/// 空間複雜度：O(N)，N 為輸出 token 數量
#[must_use]
pub fn parse_tree_tokens(raw_text: &str) -> ParseTreeOutput {
    let mut normalized = raw_text.trim_start_matches('\u{feff}').trim();
    if normalized.is_empty() {
        return ParseTreeOutput {
            tokens: Vec::new(),
            non_null_count: 0,
            first_node_id: None,
        };
    }

    // 優先解析標準 JSON 陣列（保留含空白的字串，如 ["Node A", null, 42]）
    if normalized.starts_with('[') && normalized.ends_with(']') {
        if let Ok(serde_json::Value::Array(items)) =
            serde_json::from_str::<serde_json::Value>(normalized)
        {
            let mut tokens = Vec::with_capacity(items.len());
            let mut non_null_count = 0usize;
            for item in items {
                let parsed = match item {
                    serde_json::Value::Null => TreeToken::Empty,
                    serde_json::Value::String(s) => parse_token_str(&s),
                    other => parse_token_str(&other.to_string()),
                };
                if matches!(parsed, TreeToken::Value(_)) {
                    non_null_count += 1;
                }
                tokens.push(parsed.into_option());
            }
            let first_node_id = if non_null_count > 0 {
                NodeId::from_one_based(1).map(NodeId::to_label)
            } else {
                None
            };
            return ParseTreeOutput {
                tokens,
                non_null_count,
                first_node_id,
            };
        }
        normalized = normalized[1..normalized.len() - 1].trim();
    }

    if normalized.is_empty() {
        return ParseTreeOutput {
            tokens: Vec::new(),
            non_null_count: 0,
            first_node_id: None,
        };
    }

    let has_explicit_delimiter = normalized.contains([',', '，', ';']);
    let mut tokens = Vec::new();
    let mut non_null_count = 0usize;

    if has_explicit_delimiter {
        for line in normalized.lines() {
            let trimmed_line = line.trim();
            if trimmed_line.is_empty() {
                continue;
            }
            for cell in trimmed_line.split([',', '，', ';']) {
                let parsed = parse_token_str(cell);
                if matches!(parsed, TreeToken::Value(_)) {
                    non_null_count += 1;
                }
                tokens.push(parsed.into_option());
            }
        }
    } else {
        for part in normalized.split_whitespace() {
            let parsed = parse_token_str(part);
            if matches!(parsed, TreeToken::Value(_)) {
                non_null_count += 1;
            }
            tokens.push(parsed.into_option());
        }
    }

    let first_node_id = if non_null_count > 0 {
        NodeId::from_one_based(1).map(NodeId::to_label)
    } else {
        None
    };

    ParseTreeOutput {
        tokens,
        non_null_count,
        first_node_id,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn node_id_rejects_zero_and_formats_one_based() {
        assert_eq!(NodeId::from_one_based(0), None);
        let first = NodeId::from_one_based(1);
        assert_eq!(first.map(NodeId::to_label).as_deref(), Some("node-1"));
    }

    #[test]
    fn parses_empty_and_bom_inputs_safely() {
        let empty = parse_tree_tokens("   \n\t  ");
        assert!(empty.tokens.is_empty());
        assert_eq!(empty.non_null_count, 0);
        assert_eq!(empty.first_node_id, None);

        let bom = parse_tree_tokens("\u{feff}10, 5, 15");
        assert_eq!(bom.non_null_count, 3);
        assert_eq!(bom.first_node_id.as_deref(), Some("node-1"));
    }

    #[test]
    fn preserves_csv_empty_slots_and_parses_json_arrays() {
        let csv = parse_tree_tokens("1,,2,null,3");
        assert_eq!(
            csv.tokens,
            vec![
                Some("1".to_string()),
                None,
                Some("2".to_string()),
                None,
                Some("3".to_string()),
            ]
        );
        assert_eq!(csv.non_null_count, 3);

        let json = parse_tree_tokens(r#"[1, null, "Node A", -7]"#);
        assert_eq!(
            json.tokens,
            vec![
                Some("1".to_string()),
                None,
                Some("Node A".to_string()),
                Some("-7".to_string()),
            ]
        );
        assert_eq!(json.non_null_count, 3);
    }
}
