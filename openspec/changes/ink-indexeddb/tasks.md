## 1. 阅读器与文档

- [x] 1.1 在 `code/MediaWiki/Ink.js` 和 `code/MediaWiki/Ink.css` 增加存档开关，复用 cpDB 实现双向迁移、自动续读、手动槽及失败处理。
- [x] 1.2 更新 `code/Module/Libs` 中的阅读器脚本和样式版本。
- [x] 1.3 同步 `code/docs/reference/libs` 与 `code/docs/llms.txt`，说明默认方式、切换及数据范围。

## 2. 验证与发布

- [x] 2.1 新增并运行 `tests/ink-indexeddb.html`，回归 `tests/ink.html`、`tests/ink-html.html`，检查 `code/MediaWiki/Ink.js` 语法及本变更的 OpenSpec 严格校验。
- [x] 2.2 经浏览器控制台提交到 wiki 并在线验证：按 `code/Module/Libs` → 模块:Libs（修订 567）、`code/MediaWiki/Ink.css` → MediaWiki:Ink.css（修订 568）、`code/MediaWiki/Ink.js` → MediaWiki:Ink.js（修订 569）、`code/docs/reference/libs` → Docs:Reference/libs（修订 570）、`code/docs/llms.txt` → Docs:Llms.txt（修订 571）的顺序发布。五页源码回读一致；《科学修仙日志》在 1280×800 和 390×844 视口均通过默认关闭、双向迁移、关页重开续读、滚动位置、分支及三个存档槽验证。
