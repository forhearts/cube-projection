## 1. 版块与发帖

- [x] 1.1 在 `code/Template/论坛版块`、`code/论坛`、`code/方圆学会`、`code/方圆桌会`、`code/方圆茶会` 实现导航、独立列表与版块发帖入口。
- [x] 1.2 在 `code/Template/论坛预载`、`code/Template/论坛页尾` 实现版块预载、分类和返回链接，兼容无参数页尾。
- [x] 1.3 更新 `code/MediaWiki/Forum.css` 的桌面与手机布局及 `code/Module/Libs` 中相应的缓存版本。

## 2. 验证与发布

- [x] 2.1 更新 `tests/forum.html`，验证导航、版块预载参数、分页、筛选和窄屏显示。
- [x] 2.2 同步 `README.md`、`code/docs/reference/libs` 和 `code/docs/llms.txt`，说明版块使用和恢复方法。
- [x] 2.3 按上述 `code/` 文件映射，经浏览器控制台提交到 wiki 并在线验证：MediaWiki:Forum.css → 模块:Libs → 模板:论坛页尾 → 模板:论坛预载 → 模板:论坛版块 → 方圆学会 → 方圆桌会 → 方圆茶会 → 论坛 → Docs:reference/libs → Docs:llms.txt。核对源码并检查手机、桌面、预载、分类隔离和返回路径。
