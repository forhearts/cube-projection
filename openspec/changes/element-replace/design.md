# Design

## Context

现有资源管线由 `Module:Libs` 生成资源 JSON，`Module:Rehead` 生成 head 声明，`MediaWiki:Common.js` 在浏览器端完成 cleanup、head 合并和资源加载。页面正文目前只能通过普通 wikitext 编写，缺少“替换已有元素，缺失则添加”的通用声明。

## Goals / Non-Goals

目标是提供声明式元素替换能力：用 CSS 选择器定位一个或多个元素，将匹配元素替换为给定内容；选择器为空、无效或没有匹配时在声明位置添加内容。非目标是实现通用模板编程、在服务端判断 DOM，或绕过 MediaWiki 内容过滤。

## Decisions

1. **Lua 只校验选择器，内容交给 MediaWiki 解析。** `Module:Replace` 从模板调用参数读取 `target` 或位置参数 `1`，裁剪空白、限制长度并转义后返回字符串，由 `Template:replace` 写入 `data-target`。替换内容直接写在模板的隐藏容器中，不经过 Lua 输出，保留正常 wikitext 解析和 MediaWiki 过滤，避免二次转义与注入风险。
2. **模板以隐藏声明节点承载内容。** `Template:replace` 输出 `<div class="mw-replace" data-target="..." hidden>` 包裹内容。隐藏节点在无 JavaScript 时不显示；普通页面和启用 `{{libs}}` 的页面都能被发现。
3. **Common.js 在 cleanup 与 rehead 之后执行替换。** 新增 `applyReplace()`，在存在 `.mw-replace` 时先收集声明内容为 DocumentFragment 并记录原父节点与后继节点，再移除声明。匹配成功时对每个匹配元素执行 `replaceChild`（最后一个使用原片段，其余克隆）；嵌套匹配中外层替换后已脱离文档的内层节点跳过。没有匹配或选择器无效时，将片段插回声明原位置。普通页面（无 `.mw-use-resource`）在解除隐藏前也执行该函数，使其不依赖 `{{libs}}`。
4. **无效选择器降级为添加并记录警告。** `querySelectorAll` 抛出异常时记录 `[libs] replace 选择器无效` 警告，随后按没有匹配处理，保证页面不中断。

## Risks / Trade-offs

- JavaScript 未执行时声明保持隐藏，内容不可见；与现有 cleanup/rehead 依赖 Common.js 的前提一致。
- 多个匹配元素各获得一份内容副本；若内容包含固定 `id`，会产生重复 id，文档中提醒优先使用 class 或仅匹配单个元素。
- cleanup 会先移除正文外节点；放在被清理区域的声明不会执行，需要在文档中说明使用 `clean=` 保留或把声明放在正文内。
- 替换在大资源加载前执行，库脚本初始化时可看到替换后的 DOM；不改变资源加载顺序。
