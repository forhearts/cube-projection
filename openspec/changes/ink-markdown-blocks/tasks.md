## 1. 本站阅读器

- [x] 1.1 `code/Module/Libs`：登记 jsDelivr 上的 markdown-it 和阅读器版本。
- [x] 1.2 `code/MediaWiki/Ink.js`：读取原生 JSON 的围栏，分离变量与排版，异常时回退文本。
- [x] 1.3 `code/MediaWiki/Ink.js`：含围栏作品按引擎状态重建已读路径，保留普通作品存档格式。
- [x] 1.4 `code/MediaWiki/Ink.css`：在阅读区内限定排版与宽表格、长代码的滚动。
- [x] 1.5 `code/docs/reference/libs`、`code/docs/llms.txt`：同步单个 JSON 的站内用法与 Ink 转义规则。

## 2. 验证与发布

- [x] 2.1 运行 `tests/ink.html` 和 `tests/ink-markdown.html`，覆盖普通故事、连续块、插值、窄屏、异常和存读档。
- [x] 2.2 经浏览器控制台提交到 wiki 并在线验证：依次提交 `code/Module/Libs` → 模块:Libs、`code/MediaWiki/Ink.css` → MediaWiki:Ink.css、`code/MediaWiki/Ink.js` → MediaWiki:Ink.js、`code/docs/reference/libs` → Docs:reference/libs、`code/docs/llms.txt` → Docs:llms.txt。在本站验证原有作品和含围栏的原生 JSON 的排版、分支与续读。
