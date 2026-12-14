use std::panic::PanicHookInfo;

/// 結構化桌面端錯誤碼（對齊前端 `src/shell/errorCodes.ts` 與 `docs/TROUBLESHOOTING.md`）。
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErrorCode {
    /// Tauri 桌面視窗或執行期啟動失敗
    BootRuntimeInit,
    /// Rust 核心層發生未預期 Panic
    CorePanic,
}

impl ErrorCode {
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::BootRuntimeInit => "CS-BOOT-001",
            Self::CorePanic => "CS-CORE-001",
        }
    }
}

/// 脫敏本機使用者路徑，避免於診斷訊息或錯誤回報洩漏本機使用者名稱。
#[must_use]
pub fn sanitize_diagnostic_text(raw: &str) -> String {
    let step1 = redact_after_prefix(raw, "/Users/", '/');
    let step2 = redact_after_prefix(&step1, "/home/", '/');
    redact_windows_user_path(&step2)
}

fn redact_after_prefix(input: &str, prefix: &str, sep: char) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some(idx) = rest.find(prefix) {
        out.push_str(&rest[..idx]);
        out.push_str(prefix);
        let after = &rest[idx + prefix.len()..];
        let seg_end = after
            .find(|c: char| c == sep || c.is_whitespace() || matches!(c, '"' | '\'' | ')' | ']'))
            .unwrap_or(after.len());
        let segment = &after[..seg_end];
        if segment.is_empty() || segment == "<user>" {
            out.push_str(segment);
        } else {
            out.push_str("<user>");
        }
        rest = &after[seg_end..];
    }
    out.push_str(rest);
    out
}

fn redact_windows_user_path(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    let marker = ":\\Users\\";
    while let Some(idx) = rest.find(marker) {
        out.push_str(&rest[..idx]);
        out.push_str(marker);
        let after = &rest[idx + marker.len()..];
        let seg_end = after
            .find(|c: char| c == '\\' || c.is_whitespace() || matches!(c, '"' | '\'' | ')' | ']'))
            .unwrap_or(after.len());
        let segment = &after[..seg_end];
        if segment.is_empty() || segment == "<user>" {
            out.push_str(segment);
        } else {
            out.push_str("<user>");
        }
        rest = &after[seg_end..];
    }
    out.push_str(rest);
    out
}

/// 產生單行結構化且已脫敏的診斷報告字串。
#[must_use]
pub fn format_diagnostic_report(
    code: ErrorCode,
    summary: &str,
    location: Option<(&str, u32)>,
) -> String {
    let clean_summary = sanitize_diagnostic_text(summary);
    let loc_part = match location {
        Some((file, line)) => format!(" | loc: {}:{line}", sanitize_diagnostic_text(file)),
        None => String::new(),
    };
    format!(
        "[{}] Cibo Supernova v{} ({}/{}){} | {}",
        code.as_str(),
        env!("CARGO_PKG_VERSION"),
        std::env::consts::OS,
        std::env::consts::ARCH,
        loc_part,
        clean_summary
    )
}

fn extract_panic_message<'a>(info: &'a PanicHookInfo<'_>) -> &'a str {
    if let Some(msg) = info.payload().downcast_ref::<&str>() {
        msg
    } else if let Some(msg) = info.payload().downcast_ref::<String>() {
        msg.as_str()
    } else {
        "unexpected non-string panic payload"
    }
}

/// 掛載全域 Rust Panic Hook，於異常終止前輸出結構化錯誤碼與脫敏診斷摘要。
pub fn install_panic_hook() {
    std::panic::set_hook(Box::new(|info| {
        let message = extract_panic_message(info);
        let location = info.location().map(|loc| (loc.file(), loc.line()));
        let report = format_diagnostic_report(ErrorCode::CorePanic, message, location);
        eprintln!("{report}");
    }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_unix_and_windows_user_paths() {
        assert_eq!(
            sanitize_diagnostic_text("failed at /Users/alice/project/src/lib.rs"),
            "failed at /Users/<user>/project/src/lib.rs"
        );
        assert_eq!(
            sanitize_diagnostic_text("failed at /home/bob/app/main.rs"),
            "failed at /home/<user>/app/main.rs"
        );
        assert_eq!(
            sanitize_diagnostic_text(r"failed at C:\Users\carol\app\main.rs"),
            r"failed at C:\Users\<user>\app\main.rs"
        );
        assert_eq!(
            sanitize_diagnostic_text("relative path src-tauri/src/lib.rs"),
            "relative path src-tauri/src/lib.rs"
        );
    }

    #[test]
    fn formats_structured_report_without_leaking_username() {
        let report = format_diagnostic_report(
            ErrorCode::CorePanic,
            "boom at /Users/secret_user/file.rs",
            Some(("/Users/secret_user/src-tauri/src/lib.rs", 42)),
        );
        assert!(report.starts_with("[CS-CORE-001] Cibo Supernova v"));
        assert!(report.contains("loc: /Users/<user>/src-tauri/src/lib.rs:42"));
        assert!(!report.contains("secret_user"));
    }
}
