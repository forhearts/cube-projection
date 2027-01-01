## 1. 实现与文档

- [x] 1.1 在 `code/MediaWiki/Common.js` 提供按根目录选库的异步键值接口，处理并发打开、事务提交和连接失效。
- [x] 1.2 更新 `code/docs/guide/page-authoring`、`code/docs/llms.txt`，说明直接接入、分区、示例和失败处理。

## 2. 回归验证

- [x] 2.1 新增并运行 `tests/indexeddb.html`，覆盖普通页、库加载时机、路径、同根共享、跨根隔离、键值操作和异常恢复。
- [x] 2.2 回归 `tests/head.html`、`tests/replace.html`，检查 `code/MediaWiki/Common.js` 语法并校验本 OpenSpec 变更。
- [x] 2.3 在本地浏览器用 `code/Module/Libs` 登记的 Datastar 验证 `code/docs/guide/page-authoring` 的示例：在 `/a/b` 保存章节 3，`/a/c` 与 `/a` 均读到 3，`/b` 读到默认值 1。

## 3. 发布

- [x] 3.1 经浏览器控制台提交到 wiki 并在线验证：按 `code/MediaWiki/Common.js` → MediaWiki:Common.js（修订 564）、`code/docs/guide/page-authoring` → Docs:Guide/page-authoring（修订 565）、`code/docs/llms.txt` → Docs:Llms.txt（修订 566）的顺序提交。三个页面均已核对源码与渲染。Docs:Guide/page-authoring 写入的临时键可在 Docs:Guide/quickstart 读取，在 Docs:Llms.txt 不可见；删除后已在同根页面确认键不存在。
