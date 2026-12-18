# Spec Delta

## Purpose

允许页面作者通过 `{{replace}}` 声明式地替换页面中匹配 CSS 选择器的元素；当选择器为空、无效或没有匹配元素时，将内容添加在声明所在位置。

## ADDED Requirements

### Requirement: 替换匹配元素

系统 SHALL 在页面加载后按声明中的 CSS 选择器替换匹配元素，每个匹配元素各获得一份声明内容副本。

#### Scenario: 匹配单个元素

- **WHEN** 页面声明 `{{replace|target=#old|content=<div class="new">新内容</div>}}` 且存在 `#old`
- **THEN** `#old` 被包含“新内容”的元素取代，声明节点被移除

#### Scenario: 匹配多个元素

- **WHEN** 选择器匹配到多个元素
- **THEN** 每个匹配元素都被替换为独立的内容副本，嵌套匹配中已脱离文档的内层元素被跳过

#### Scenario: 内容为空

- **WHEN** 声明内容为空且选择器匹配到元素
- **THEN** 匹配元素被移除，不留下声明节点

### Requirement: 没有匹配时添加内容

系统 SHALL 在选择器为空、无效或没有匹配元素时，将声明内容展开在声明原本所在位置。

#### Scenario: 目标不存在

- **WHEN** 选择器有效但没有匹配元素
- **THEN** 内容出现在声明原本所在位置，声明节点被移除

#### Scenario: 选择器无效

- **WHEN** 选择器语法无效
- **THEN** 记录包含“选择器无效”的警告，并按没有匹配处理，将内容添加到声明位置

### Requirement: 与页面清理和 head 合并协作

系统 SHALL 在 cleanup 与 rehead 之后执行替换，并在未启用 libs 的普通页面也处理声明。

#### Scenario: 普通页面

- **WHEN** 页面没有 `.mw-use-resource` 资源声明但存在 `.mw-replace` 声明
- **THEN** 替换或添加仍然执行，隐藏声明用的样式被清除

#### Scenario: cleanup 保留元素

- **WHEN** 页面启用 cleanup 并通过 clean 保留了目标元素，声明 target 指向该元素
- **THEN** 保留元素在 cleanup 后被声明内容替换，缺失目标仍在声明位置添加内容
