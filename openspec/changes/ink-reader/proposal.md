## Why

长篇 Ink 故事会不断撑长 Wiki 页面。原来的单个存档只保存引擎状态，读档时看不到之前的段落，关页后也不能自动回到阅读位置。

## What Changes

- 将正文和选项放入有独立滚动条的阅读区。向上回看时，在右下角显示「从头阅读」图标。
- 自动续读，另提供三个可独立保存、读取的手动槽位。兼容旧存档。

## Capabilities

### New Capabilities

- `ink-reader`：限高阅读、阅读进度和分支存档。

## Impact

| 本地文件 | Wiki 页面 |
| --- | --- |
| `code/MediaWiki/Ink.js` | MediaWiki:Ink.js |
| `code/MediaWiki/Ink.css` | MediaWiki:Ink.css |
| `code/Module/Libs` | 模块:Libs |
| `code/docs/reference/libs` | Docs:reference/libs |
| `code/docs/llms.txt` | Docs:llms.txt |

`tests/ink.html` 仅用于本地验证。不增加服务端存储、跨设备同步或 Ink 源码编译，不改变故事发布格式。
