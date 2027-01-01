## Why

长篇互动小说的正文、自动进度和三个分支存档可能超出 localStorage 配额。作品作者应能按篇幅在作品页选用本站已有的 IndexedDB，读者无需配置存储方式。

## What Changes

- 由作者在作品页的 `.ink-mount` 上声明 `data-ink-storage="indexeddb"`。未声明时默认使用 localStorage，移除读者端存储开关。
- 打开作品时，按作者配置自动双向迁移当前进度、阅读位置、三个手动槽及旧版第一槽回退存档。目标写入失败时保留原方式。
- 沿用原 JSON 和挂载方式。不代作者更改作品页、不引入额外库、不做账号或跨设备同步。

## Capabilities

### New Capabilities

- `ink-indexeddb`：由作品作者指定的互动小说进度存储。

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
