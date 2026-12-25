## 1. 论坛与发帖

- [x] 1.1 核实站点命名空间、插件和权限；在 `code/Module/Libs` 注册站内资源，创建 `code/Template/论坛页尾`、`code/Template/论坛预载`。
- [x] 1.2 重写 `code/论坛`，实现 `code/MediaWiki/Forum.css`、`code/MediaWiki/Forum.js`，更新 `code/首页` 的入口。

## 2. 文档和测试

- [x] 2.1 更新 `code/docs/reference/libs` 与 `code/docs/llms.txt` 的论坛资源、依赖与恢复说明。
- [x] 2.2 使用 `tests/forum.html` 覆盖筛选、分页、评论计数降级、发帖检查和窄屏；运行 OpenSpec 校验。

## 3. 经浏览器控制台提交到 wiki 并在线验证

- [x] 3.1 按顺序发布：`code/Module/Libs` → 模块:Libs，`code/MediaWiki/Forum.css` → MediaWiki:Forum.css，`code/MediaWiki/Forum.js` → MediaWiki:Forum.js，`code/Template/论坛页尾` → 模板:论坛页尾，`code/Template/论坛预载` → 模板:论坛预载，`code/论坛` → 论坛，`code/首页` → 首页，`code/docs/reference/libs` → Docs:reference/libs，最后 `code/docs/llms.txt` → Docs:llms.txt。
- [x] 3.2 验证 `code/论坛` 的桌面和手机布局、首页入口、预载编辑器、列表与 Comments 回复入口；清理临时验证话题。
