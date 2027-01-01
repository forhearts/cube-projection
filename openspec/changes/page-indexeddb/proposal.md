## Why

多个作品或工具需要在浏览器保存数据。页面脚本不应各自维护数据库版本、事务和键前缀；同一作品的章节应能共享进度，其他作品即使用同名键也不能互相覆盖。

## What Changes

- 在加载 Common.js 的页面直接提供 `window.cpDB`，首次使用时才打开 IndexedDB。普通页面和通过 `{{libs}}` 加载的脚本都不需要额外声明存储依赖。
- 按完整页面标题的第一段选择数据库。`/a`、`/a/b` 和 `/a/c` 共享，`/b` 独立。
- 提供接入示例和原生浏览器回归测试。

## Capabilities

### New Capabilities

- `page-indexeddb`：按页面根目录共享的浏览器键值存储。

### Modified Capabilities

无。不改变页面清理、资源加载顺序和现有作品的存档协议。

## Impact

| 本地文件 | Wiki 页面 |
| --- | --- |
| `code/MediaWiki/Common.js` | MediaWiki:Common.js |
| `code/docs/guide/page-authoring` | Docs:guide/page-authoring |
| `code/docs/llms.txt` | Docs:llms.txt |
| `tests/indexeddb.html` | 仅本地验证 |

不迁移现有 localStorage 数据，不同步到服务端，不按账号或更深层目录分区，不提供跨同源脚本的安全隔离。
