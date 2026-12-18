# Tasks

## 1. 实现与验证

- [x] 1.1 新增 `code/Module/Replace`、`code/Template/replace`，修改 `code/MediaWiki/Common.js` 增加 `applyReplace()`，并在 `tests/replace.html` 覆盖单匹配、多匹配、嵌套匹配、缺失添加、空选择器、无效选择器、空内容以及与 cleanup/rehead 组合。
- [x] 1.2 更新 `code/docs/guide/page-authoring`、`code/docs/guide/templates`、`code/docs/guide/troubleshooting`、`code/docs/reference/modules`、`code/docs/README.md` 与 `code/docs/llms.txt`，同步模板语法、模块接口、行为说明和排错条目。

## 2. 发布

- [x] 2.1 经浏览器控制台提交到 wiki 并在线验证。按 proposal.md 的本地文件映射，依次上传 模块:Replace、模板:replace、MediaWiki:Common.js、Docs:guide/page-authoring、Docs:guide/templates、Docs:guide/troubleshooting、Docs:reference/modules、Docs:llms.txt；核对修订并在线验证替换已有元素、缺失元素添加、普通页面和 cleanup/rehead 组合场景。
