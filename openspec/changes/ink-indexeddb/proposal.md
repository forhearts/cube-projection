## Why

长篇互动小说的正文、自动进度和三个分支存档可能超出 localStorage 配额。读者应能自行决定是否换用本站已有的 IndexedDB，而不是让所有作品强制迁移。

## What Changes

- 在阅读器「存档」面板增加默认关闭的 IndexedDB 选项，按页面根目录和故事地址记住选择。
- 双向迁移当前进度、阅读位置、三个手动槽及旧版第一槽回退存档。目标写入失败时保留原方式。
- 沿用原 JSON 和页面调用方式。不修改作品、不引入额外库、不做账号或跨设备同步。

## Capabilities

### New Capabilities

- `ink-indexeddb`：读者可选的互动小说进度存储。

### Modified Capabilities

无。

## Impact

| 本地文件 | Wiki 页面 |
| --- | --- |
| `code/Module/Libs` | 模块:Libs |
| `code/MediaWiki/Ink.css` | MediaWiki:Ink.css |
| `code/MediaWiki/Ink.js` | MediaWiki:Ink.js |
| `code/docs/reference/libs` | Docs:Reference/libs |
| `code/docs/llms.txt` | Docs:Llms.txt |
| `tests/ink-indexeddb.html` | 仅本地测试 |
