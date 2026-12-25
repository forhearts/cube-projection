## Why

站点已启用论坛和评论扩展，但线上没有入口，本地草稿还把所有发帖者导向同一条「新帖」，要求手动加分类和编辑别人的正文来回复。需要可发现、能发帖和跟帖的论坛。

## What Changes

- 首页增加论坛入口；主空间「论坛」提供按创建时间排列的话题、分页、筛选及空状态。
- 用 InputBox 打开独立的论坛命名空间页面，在原生编辑器中确认发布；预载页尾自动归类并接入 Comments。
- 保留 DPLforum 生成的链接、作者和时间，渐进增强回复数和重复标题提示。

## Capabilities

### New Capabilities
- `forum-page`：发现、创建和回复论坛话题。

### Modified Capabilities
无。

## Impact

| 本地文件 | wiki 页面 |
| --- | --- |
| code/Module/Libs | 模块:Libs |
| code/MediaWiki/Forum.js | MediaWiki:Forum.js |
| code/MediaWiki/Forum.css | MediaWiki:Forum.css |
| code/Template/论坛页尾 | 模板:论坛页尾 |
| code/Template/论坛预载 | 模板:论坛预载 |
| code/论坛 | 论坛 |
| code/首页 | 首页 |
| code/docs/reference/libs | Docs:reference/libs |
| code/docs/llms.txt | Docs:llms.txt |
| tests/forum.html | 本地回归测试 |

不安装插件、不更改 ManageWiki 设置或权限、不代用户发表正式话题或评论；帖子内容不进入仓库。
