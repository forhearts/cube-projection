## 1. 迁移与集成

- [x] 1.1 将 `code/论坛`、`code/方圆学会`、`code/方圆桌会`、`code/方圆茶会` 移入 `code/Forum/`，总览改名为 `首页`，同步 `README.md`、`openspec/config.yaml`。
- [x] 1.2 更新 `code/首页`、`code/Template/论坛版块`、`code/Template/论坛页尾`、`code/Template/论坛预载` 的入口、总览判断、回跳与返回链接。
- [x] 1.3 在 `code/MediaWiki/Forum.js` 区分入口标题，在 `code/MediaWiki/Search.js` 提供论坛筛选，更新 `code/Module/Libs` 资源版本。
- [x] 1.4 同步 `code/docs/reference/libs`、`code/docs/llms.txt` 的地址、目录和使用规则。

## 2. 验证与发布

- [x] 2.1 在 `tests/forum.html` 覆盖入口重名及普通话题；回归测试并预览 `code/Template/论坛版块` 在四个新地址的导航、表单和分页。
- [x] 2.2 经浏览器控制台提交到 wiki 并在线验证（文件映射见 proposal.md）：检查目标、来源、讨论页和引用后，按 MediaWiki:Forum.js → MediaWiki:Search.js → 模块:Libs → 模板:论坛页尾 → 模板:论坛预载 → 模板:论坛版块 → 移动至论坛:首页、论坛:方圆学会、论坛:方圆桌会、论坛:方圆茶会 → 首页 → Docs:reference/libs → Docs:llms.txt 的顺序发布。核对 ID、历史、源码、站内链接、登录回跳、发帖预载、列表、评论和搜索筛选。
