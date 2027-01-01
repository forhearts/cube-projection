## Why

Inky 在导出前就会把 Markdown 分隔线、行首星号等解释为剧情结构。本站需要作者直接在正文里写换行、分隔线、图片和链接，不再要求作者记住 Markdown 围栏及保护行的写法。

## What Changes

- **BREAKING**：取代变更 `ink-markdown-blocks` 的排版语法。取消 Markdown 分词、专用样式及 markdown-it 依赖；旧围栏与 Markdown 标记不再排版。
- 仅识别正文中的 `br`、`hr`、`wbr`、`img` 和同一行内闭合的 `a`。按白名单创建节点、校验资源地址。插值和选项仍为文字。
- 不改变单个原生 JSON 的上传方式、Wiki 页面调用、独立滚动或存档槽。不开放完整 HTML、任意外站图片、表单、页面元数据、样式或脚本，不改编译器，不自动改写已有作品。

## Capabilities

### New Capabilities

- `ink-restricted-html`：本站 Ink 阅读器的受限正文标签和存读档。

## Impact

- `code/Module/Libs` → 模块:Libs：移除 markdown-it，更新脚本和样式版本。
- `code/MediaWiki/Ink.js` → MediaWiki:Ink.js；`code/MediaWiki/Ink.css` → MediaWiki:Ink.css。
- `code/docs/reference/libs` → Docs:Reference/libs；`code/docs/llms.txt` → Docs:Llms.txt。
- `tests/ink-html.html` 取代 `tests/ink-markdown.html`，仅作本地回归。
