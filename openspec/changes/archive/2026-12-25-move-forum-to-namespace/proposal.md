## Why

目前话题已经属于论坛命名空间（110），但总览和三个版块仍占用主空间标题。将入口与话题放在同一空间，避免与作品、研究成果重名。

## What Changes

- **BREAKING** 使用原生移动保留四页历史，主空间不留重定向；旧书签需改用新地址。
- 站点首页、版块导航、登录回跳、分页、话题页尾与文档使用完整论坛标题。分类和预载仍使用短版块名。
- 发帖检查区分入口与同名话题；站内搜索工具提供「论坛」命名空间筛选。

## Capabilities

### New Capabilities

- `forum-namespace`：论坛入口的规范地址、导航及与话题共用命名空间时的处理。

### Modified Capabilities

无已归档的论坛规格。此次地址约定取代早期 `forum-page` 变更中的主空间入口约定。

## Impact

| 本地路径 | wiki 页面 |
| --- | --- |
| code/Forum/首页 | 论坛 → 论坛:首页 |
| code/Forum/方圆学会 | 方圆学会 → 论坛:方圆学会 |
| code/Forum/方圆桌会 | 方圆桌会 → 论坛:方圆桌会 |
| code/Forum/方圆茶会 | 方圆茶会 → 论坛:方圆茶会 |
| code/首页 | 首页 |
| code/Template/论坛版块 | 模板:论坛版块 |
| code/Template/论坛预载 | 模板:论坛预载 |
| code/Template/论坛页尾 | 模板:论坛页尾 |
| code/MediaWiki/Forum.js | MediaWiki:Forum.js |
| code/MediaWiki/Search.js | MediaWiki:Search.js |
| code/Module/Libs | 模块:Libs |
| code/docs/reference/libs | Docs:reference/libs |
| code/docs/llms.txt | Docs:llms.txt |

仅本地同步 `README.md`、`openspec/config.yaml` 和 `tests/forum.html`。不改站点命名空间、权限、扩展、讨论空间（111）或用户帖子。
