# Design

## Context

Common.js 原先在 rehead 内清空 head。Lua 在页面模板未声明 viewport 时也会输出默认值，单独注入标题就可能改变原有缩放。清理函数原本把 clean 匹配到的所有节点都放回 body。

## Goals / Non-Goals

让保留皮肤、仅清理、清理后自定义三种用法共存。保持现有首个 .mw-rehead 的读取规则和资源加载顺序。删除 script 节点不会撤销已经运行的脚本。

## Decisions

1. Lua 继续校验参数并只生成显式声明。只有浏览器知道原有 DOM，Common.js 在合并结束后补缺失的 UTF-8 和移动端 viewport。
2. 先读取声明，再清理旧 head 与 body，最后合并并加载资源。clean 匹配的 head 子元素及 data-cp-libs 资源原位保留。正文按节点身份去重。未找到正文时保留原有 body 保护逻辑。
3. 对净化后的直接子元素进行匹配。标题和 charset 各占一个位置。meta 按 name、property、http-equiv 或 itemprop 区分。icon 按 media 区分并兼容 shortcut icon，ink-game 按 rel 区分。不同的样式共存，完全相同的节点去重，带 id 的样式或 SVG 可按同类同 id 覆盖。只替换命中项，保留无关节点与其顺序。

## Risks / Trade-offs

- 原先仅开 cleanup 的页面会失去皮肤样式。可用 clean 保留特定资源。仓库内已启用 cleanup 的页面同时使用 rehead。
- 先部署 Common.js 的缺省值处理，再移除 Lua 的默认 viewport，减小缓存切换时移动端退化的风险。发布前检查线上版本，验证后保留可回退的修订号。
