# Proposal

## Why

页面只改标题或样式时，原先的 rehead 也会删掉皮肤、图标和其他元数据。作者需要分别控制旧内容的清理与新内容的注入。

## What Changes

- **BREAKING** 单开 `cleanup` 也会清理旧 head。用 `clean` 指定要保留的元素。
- 单开 `rehead` 会保留原有页面，仅覆盖冲突项并追加新项。两者同时开启时先清理，后注入。
- 保持已有双开页面的移动端行为，更新模板说明与人读、Agent 文档。

## Capabilities

### New Capabilities
- `page-head` 管理页面头部的清理、合并与缺省值。

### Modified Capabilities

无。

## Impact

| 本地文件 | wiki 页面 |
| --- | --- |
| code/MediaWiki/Common.js | MediaWiki:Common.js |
| code/Module/Rehead | 模块:Rehead |
| code/Template/libs | 模板:libs |
| code/Template/rehead | 模板:rehead |
| code/docs/guide/page-authoring | Docs:guide/page-authoring |
| code/docs/guide/templates | Docs:guide/templates |
| code/docs/guide/troubleshooting | Docs:guide/troubleshooting |
| code/docs/reference/modules | Docs:reference/modules |
| code/docs/llms.txt | Docs:llms.txt |

本地回归测试放在 `tests/head.html`。本次不增加模板参数，不修改资源注册、脚本加载方式和页面布局。
