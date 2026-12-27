## 1. 阅读与存档

- [x] 1.1 在 `code/MediaWiki/Ink.css`、`code/MediaWiki/Ink.js` 实现独立阅读区和回看重读按钮，在 `code/Module/Libs` 注册资源并更新版本。
- [x] 1.2 在 `code/MediaWiki/Ink.js` 实现自动续读、三个手动槽位、旧档兼容与错误提示。

## 2. 文档和验证

- [x] 2.1 同步 `code/docs/reference/libs` 和 `code/docs/llms.txt`。
- [x] 2.2 通过 `tests/ink.html` 验证长篇滚动、重读、跨页恢复、分支存档与异常处理，检查 `code/Module/Libs` 的依赖输出并校验 OpenSpec。

## 3. 发布

- [x] 3.1 经浏览器控制台提交到 wiki 并在线验证，按 proposal.md 的文件映射，依次发布 MediaWiki:Ink.css、MediaWiki:Ink.js、模块:Libs、Docs:reference/libs、Docs:llms.txt。核对已用 inkplayer 的页面在桌面和手机上加载样式、续读和读写存档。
