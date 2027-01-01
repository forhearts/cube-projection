## 1. 替换排版方式

- [x] 1.1 `code/Module/Libs` 移除 markdown-it，更新阅读器的资源版本。
- [x] 1.2 `code/MediaWiki/Ink.js` 仅解析允许的正文字面标签，检查属性和地址，兼容自动续读和手动槽。
- [x] 1.3 `code/MediaWiki/Ink.css` 移除 Markdown 排版，限制图片宽度，提供分隔线和链接样式。
- [x] 1.4 `code/docs/reference/libs`、`code/docs/llms.txt` 记录标签、转义、存档和单 JSON 用法。

## 2. 验证与发布

- [x] 2.1 `tests/ink-html.html` 替代 `tests/ink-markdown.html`，与 `tests/ink.html` 一起验证标签、插值、地址限制、窄屏、分支和存读档。
- [x] 2.2 经浏览器控制台提交到 wiki 并在线验证：`code/Module/Libs` → 模块:Libs、`code/MediaWiki/Ink.css` → MediaWiki:Ink.css、`code/MediaWiki/Ink.js` → MediaWiki:Ink.js、`code/docs/reference/libs` → Docs:Reference/libs、`code/docs/llms.txt` → Docs:Llms.txt。确认旧作品、含标签的 JSON 和窄屏续读正常。
