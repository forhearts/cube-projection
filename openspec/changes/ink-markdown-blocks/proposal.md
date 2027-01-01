## Why

> 历史变更：后续变更 `ink-restricted-html` 取代此处的 Markdown 围栏排版方案，沿用单 JSON 上传与存档协议。

方之投影的互动小说已经通过 Miraheze 模块子页分发 Inky 导出的 JSON。作者希望在同一个故事中排版告示、信件和代码，仍只上传一份 JSON，读者也能继续使用原有的自动续读和三个存档槽。

## What Changes

- 阅读器识别独占一行的 `<<<md` 与 `>>>`，仅对其中的输出进行 Markdown 排版。
- 由 inkjs 计算变量和分支。Markdown 中的变量值作为文本显示；读档时按引擎状态重建，不另存排版正文。
- 不改变已有的 `ink-game`、`inkplayer` 和挂载点。不新增上传入口、编译步骤、预处理器、编辑器、预览服务或其他平台适配。

## Capabilities

### New Capabilities

- `ink-markdown-blocks`：本站原生 Ink JSON 中的 Markdown 阅读和续读。

## Impact

- `code/Module/Libs` → 模块:Libs：声明 jsDelivr 的 markdown-it 依赖并升级阅读器资源版本。
- `code/MediaWiki/Ink.js` → MediaWiki:Ink.js；`code/MediaWiki/Ink.css` → MediaWiki:Ink.css。
- `code/docs/reference/libs` → Docs:reference/libs；`code/docs/llms.txt` → Docs:llms.txt。
- 本地回归页 `tests/ink-markdown.html`，不上传。
