## Why

已有存档能恢复阅读位置和剧情，但 Inky 默认不会为每个场景生成访问计数。需要知道当前路线实际加载了哪些场景，并让场景记录与重读和读档一致。

## What Changes

- 随本书自动进度和三个手动槽保存已进入的命名场景。确认重读清空当前记录，读档以槽内记录替换。
- 继续由作者选择 IndexedDB，不引入额外配置、故事预处理、跨设备同步或独立的全局解锁列表。无需修改小说页面和 JSON。

## Capabilities

### New Capabilities

- `ink-scene-progress`：按故事和存档记录实际进入过的场景。

## Impact

- `code/Module/Libs` → 模块:Libs：更新 inkplayer 脚本版本。
- `code/MediaWiki/Ink.js` → MediaWiki:Ink.js：记录场景并兼容旧档。
- `code/docs/reference/libs` → Docs:Reference/libs、`code/docs/llms.txt` → Docs:llms.txt：说明记录范围和恢复方式。
- `tests/ink-indexeddb.html`：本地浏览器回归。
