mod diagnostics;
mod tree_core;

use diagnostics::{format_diagnostic_report, install_panic_hook, ErrorCode};
use serde::Serialize;
use tree_core::{parse_tree_tokens, ParseTreeOutput};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RuntimeInfo {
    pub os: &'static str,
    pub arch: &'static str,
    pub app_version: &'static str,
    pub engine: &'static str,
}

#[tauri::command]
fn get_runtime_info() -> RuntimeInfo {
    RuntimeInfo {
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        app_version: env!("CARGO_PKG_VERSION"),
        engine: "rust-tauri-v2",
    }
}

#[tauri::command]
fn parse_tree_tokens_rust(raw_text: String) -> ParseTreeOutput {
    parse_tree_tokens(&raw_text)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    install_panic_hook();

    let result = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_runtime_info,
            parse_tree_tokens_rust
        ])
        .run(tauri::generate_context!());

    if let Err(err) = result {
        let report = format_diagnostic_report(ErrorCode::BootRuntimeInit, &err.to_string(), None);
        eprintln!("{report}");
    }
}
