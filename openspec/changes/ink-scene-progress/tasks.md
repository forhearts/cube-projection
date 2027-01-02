## 1. 实现与文档

- [x] 1.1 在 `code/MediaWiki/Ink.js` 统计命名场景，随自动进度和手动槽保存，处理归零、续读、存档切换及旧档兼容。
- [x] 1.2 在 `code/Module/Libs` 更新 inkplayer 脚本版本至 8。
- [x] 1.3 更新 `code/docs/reference/libs`、`code/docs/llms.txt` 的作者说明与数据格式。

## 2. 验证与发布

- [x] 2.1 扩展 `tests/ink-indexeddb.html` 并回归 `tests/ink.html`、`tests/ink-html.html`，通过 69 + 28 + 24 项检查。使用《科学修仙日志》JSON 本地副本，在 390 和 1280 像素宽度下验证连续场景、两个分支快照、重读清空、关闭页面后重开及读档。
- [x] 2.2 经浏览器控制台提交到 Wiki 并在线验证。依次发布 `code/Module/Libs` → 模块:Libs（577）、`code/MediaWiki/Ink.js` → MediaWiki:Ink.js（578）、`code/docs/reference/libs` → Docs:Reference/libs（579）、`code/docs/llms.txt` → Docs:llms.txt（580）。四页回读一致。在 390 和 1280 像素宽度的独立浏览器环境中临时启用 IndexedDB，验证《科学修仙日志》开篇 8 个场景、推进后 9 个、读取第一槽恢复 8 个、重读并重开保持 0 个、读取第二槽并重开恢复 9 个；未改作品页和故事 JSON。
