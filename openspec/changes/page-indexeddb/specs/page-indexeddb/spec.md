## ADDED Requirements

### Requirement: 页面直接接入

系统 SHALL 在 Common.js 加载页面库前提供 `window.cpDB`，不要求额外模板、库或初始化。未调用方法时 MUST NOT 打开数据库。

#### Scenario: 普通页面和自定义页面

- **WHEN** 页面没有资源声明，或通过 `{{libs}}` 在清理后加载站内脚本
- **THEN** 两种页面的脚本均可直接调用存储方法，未使用时不访问 IndexedDB

### Requirement: 根目录共享与隔离

系统 SHALL 只按当前完整页面标题的第一段选择数据库，命名空间属于该段，不允许通过存储键指定其他分区。

#### Scenario: 同根共享

- **WHEN** 在 `/a/b` 写入数据，随后访问 `/a`、`/a/c` 或 `/a/c/d`
- **THEN** 均能读取同一数据，任一页面的修改或删除对其他页面可见

#### Scenario: 不同根使用相同键

- **WHEN** `/a`、`/ab` 和 `/b` 分别操作同名键
- **THEN** 读、写、枚举、删除、清空都不影响其他根目录

#### Scenario: Wiki 地址和标题

- **WHEN** 同一页面通过不同的 Wiki 入口、查询参数或片段访问
- **THEN** 优先采用规范完整标题，不能将路由前缀作为共享根，也不能混用不同命名空间的同名根

### Requirement: 异步键值操作

接口 SHALL 提供 `get`、`set`、`has`、`delete`、`keys` 和 `clear`，使用非空字符串键和 IndexedDB 可克隆的非 undefined 值，以 Promise 报告事务结果。

#### Scenario: 读写与缺省值

- **WHEN** 写入对象、零、空字符串、false 或 null，并读取存在及缺失的键
- **THEN** 已提交的值保留原类型，只有缺失的键才返回调用方的默认值，未指定默认值时返回 undefined

#### Scenario: 打开或提交失败

- **WHEN** 存储不可用、打开受阻、输入无效或事务中止
- **THEN** 对应 Promise 拒绝，页面仍可加载，失败不阻止之后再次尝试
