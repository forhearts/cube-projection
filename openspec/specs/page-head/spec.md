# page-head Specification

## Purpose
允许页面作者独立选择是否清除原有的页面外壳和头部元素，以及是否注入自定义的头部声明。作者既可以保留原生皮肤并局部更新标题、样式和元数据，也可以先清理页面，再按需保留指定元素并应用新的声明。

## Requirements

### Requirement: 独立清理页面

系统 SHALL 仅在 cleanup 开启时统一清理旧 head 和正文外壳，保留正文、clean 指定的元素和带 data-cp-libs 的资源。

#### Scenario: 只开清理

- **WHEN** 页面只启用 cleanup，clean 选择了 head 中的某个 link 和正文外的一个元素
- **THEN** 所选 link 留在 head，额外元素和正文留在 body，原有未保留的标题、皮肤和导航消失，缺失的字符集与 viewport 得到补充

#### Scenario: 两个开关均关闭

- **WHEN** 页面没有启用 cleanup 和 rehead
- **THEN** 现有 head 和正文外壳均保留，不应用隐藏的头部声明

### Requirement: 按声明合并头部

系统 SHALL 在 rehead 开启且有声明时，先过滤危险标签和事件属性，再以新声明覆盖冲突项，保留无关内容。

#### Scenario: 保留皮肤并更新部分内容

- **WHEN** 仅开启 rehead 并声明标题、同名 meta、图标和一段样式
- **THEN** 冲突的旧值只留下新值，不同 media 的图标可以共存，原有皮肤、其他样式和未声明的 viewport 不变

#### Scenario: 同时清理和注入

- **WHEN** 同时开启两个开关
- **THEN** 先清理再注入，保留项与新声明冲突时采用新值，缺少 viewport 时补充移动端默认值，后续库资源正常加载

#### Scenario: 缺少声明

- **WHEN** 开启 rehead 但找不到 .mw-rehead
- **THEN** 记录警告并跳过注入，cleanup 仍按开关执行
