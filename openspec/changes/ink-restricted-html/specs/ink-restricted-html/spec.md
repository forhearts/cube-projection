## ADDED Requirements

### Requirement: 原生 JSON 中的受限正文标签

阅读器 SHALL 继续从原有地址读取单个 Inky JSON。阅读器 MUST 直接识别正文字面量中的 `br`、`hr`、`wbr`、`img` 和成对 `a`，不加载 Markdown 分词器，不依赖围栏。

#### Scenario: 正文有行内标签

- **WHEN** 一段中混合文字、换行、分隔线、断行提示、图片和同一行内的链接
- **THEN** 依次显示对应内容，接受空元素的自闭合写法，图片不撑宽阅读区

#### Scenario: 文本不参与解析

- **WHEN** 作者使用旧 Markdown 语法、不支持的标签、未闭合链接、包含标签的 Ink 插值或选项
- **THEN** 这些内容不会形成可执行元素或把后续段落变成链接，Markdown 不再排版

### Requirement: 对属性和地址实施白名单

阅读器 MUST 仅复制允许的属性，不启用事件、内联样式或任意加载源。标签和属性不得由插值生成。

#### Scenario: 链接

- **WHEN** 正文包含站内路径、片段、查询或 HTTPS 链接
- **THEN** 允许 href 和 title；外站链接在新标签页打开并设置 noopener noreferrer，其他协议不产生可点击链接

#### Scenario: 图片

- **WHEN** 正文包含图片
- **THEN** 只允许本站路径和本站的 WikiTide 图片目录，支持 src、alt、title 以及一至四位正整数宽高，地址不合法时保留替代文字

### Requirement: 标签故事的阅读恢复

自动续读与三个手动槽位 SHALL 保留选择、变量、随机结果和阅读位置。含标签作品 MUST 从引擎状态重建历史，不单独保存 HTML。

#### Scenario: 切换分支后恢复

- **WHEN** 用户在链接文字插值变化后重开故事或读档
- **THEN** 前文保留当时的值，标签、位置及待选分支与存档一致，重建失败不改变当前分支
