# Proposal

## Why

页面作者需要在页面加载后替换已存在的元素，或在元素不存在时补充内容，而不必为每个元素单独写 Lua 或 JS。现有的 `{{rehead}}` 只处理 head，`{{libs}}` 只加载资源，正文元素替换缺少通用声明方式。

## What Changes

- 新增 `{{replace|target=选择器|content=内容}}` 声明：选择器匹配到一个或多个元素时，将每个匹配元素替换为内容副本；选择器为空、无效或没有匹配时，把内容添加在声明原本所在位置。
- 新增 `Module:Replace`（Lua）校验 `target` 并输出转义后的 `data-target`；替换内容由 MediaWiki 正常解析与过滤。
- `MediaWiki:Common.js` 在 cleanup 与 rehead 之后处理 `.mw-replace` 声明；普通页面未启用 `{{libs}}` 时也会执行。
- 新增本地回归测试 `tests/replace.html`，并同步更新人读文档、`Docs:llms.txt` 与文档索引。

## Capabilities

### New Capabilities
- `element-replace`：页面元素替换与缺失时补充的声明能力。

### Modified Capabilities

无。不改变 `page-head` 的清理、head 合并与移动端 viewport 行为。

## Impact

| 本地文件 | wiki 页面 |
| --- | --- |
| code/Module/Replace | 模块:Replace |
| code/Template/replace | 模板:replace |
| code/MediaWiki/Common.js | MediaWiki:Common.js |
| code/docs/guide/page-authoring | Docs:guide/page-authoring |
| code/docs/guide/templates | Docs:guide/templates |
| code/docs/guide/troubleshooting | Docs:guide/troubleshooting |
| code/docs/reference/modules | Docs:reference/modules |
| code/docs/llms.txt | Docs:llms.txt |
| code/docs/README.md | 本地文档索引（无 wiki 页） |
| tests/replace.html | 本地回归测试（无 wiki 页） |

不在范围内：不修改内容过滤与 MediaWiki Sanitizer 规则；不新增或修改资源库注册；不改变 cleanup、rehead 和移动端适配行为。`{{replace}}` 声明位于会被 cleanup 删除的区域时，清理后声明不参与替换；需要保留目标时通过 `clean=` 保留，或把声明放在正文内容内。
