## Why

观测者目前只能在同一个列表发帖，很难区分研究与创作、网站事务和日常闲聊。需要三个用途明确、能分享链接并分别翻页的版块。

## What Changes

- 「论坛」展示三个版块入口和跨版块的最新话题；选择版块后再发帖。
- 方圆学会交流研究成果与作品写法，方圆桌会讨论网站事务，方圆茶会用于闲聊。
- 原生编辑器预载所属版块。话题页尾生成对应分类、返回链接和评论区，兼容已有无参数页尾。

## Capabilities

### New Capabilities

- `forum-sections`：三版块导航、独立列表、发帖归类与返回路径。

### Modified Capabilities

无。复用原有论坛的列表、搜索、原生编辑器和回复功能。

## Impact

| 本地路径 | wiki 页面 |
| --- | --- |
| code/MediaWiki/Forum.css | MediaWiki:Forum.css |
| code/Module/Libs | 模块:Libs |
| code/Template/论坛页尾 | 模板:论坛页尾 |
| code/Template/论坛预载 | 模板:论坛预载 |
| code/Template/论坛版块 | 模板:论坛版块 |
| code/方圆学会 | 方圆学会 |
| code/方圆桌会 | 方圆桌会 |
| code/方圆茶会 | 方圆茶会 |
| code/论坛 | 论坛 |
| code/docs/reference/libs | Docs:reference/libs |
| code/docs/llms.txt | Docs:llms.txt |

仅本地更新 `tests/forum.html` 和 `README.md`。不调整网站权限、扩展和命名空间，不重命名话题、改写用户帖子或新增第四个发帖区。
