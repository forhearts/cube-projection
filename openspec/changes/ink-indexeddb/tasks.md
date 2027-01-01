## 1. 阅读器与文档

- [x] 1.1 在 `code/MediaWiki/Ink.js` 读取作者的 `data-ink-storage`，移除读者面板开关和 `code/MediaWiki/Ink.css` 对应样式；复用 cpDB，打开时按作者设置自动迁移旧版存档、续读并处理失败。
- [x] 1.2 更新 `code/Module/Libs` 中的阅读器脚本和样式版本。
- [x] 1.3 同步 `code/docs/reference/libs` 与 `code/docs/llms.txt`，说明默认方式、切换及数据范围。

## 2. 验证与发布

- [x] 2.1 更新并运行 `tests/ink-indexeddb.html`，回归 `tests/ink.html`、`tests/ink-html.html`，检查 `code/MediaWiki/Ink.js` 语法及本变更的 OpenSpec 严格校验。共通过 82 项检查；另在 390 和 1280 像素宽度下验证从 `9ac08d6` 旧版开关升级、双向迁移、关页重开和三个手动槽。
- [x] 2.2 已依次发布 `模块:Libs`、`MediaWiki:Ink.css`、`MediaWiki:Ink.js`、`Docs:Reference/libs`、`Docs:Llms.txt`（修订 572–576），回读与本地一致。在 390 和 1280 像素宽度下验证默认无读者开关，并仅在测试浏览器中添加作者属性，验证双向迁移、关页续读、剧情选项和三个手动槽。
