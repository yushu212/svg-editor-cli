# Lab 1 Phase 1 · SVG 编辑器

## 架构方案

- `model/` 维护画布、图形几何数据、容器层级和全局 ID 唯一性。
- `commands/` 将每个命令封装为对象，统一提交编辑并管理历史。
- `io/` 处理 SVG 读写和 XML 转换。
- `cli/` 负责交互输入、命令分发与结果输出。

```plantuml
@startuml
package cli
package commands
package io
package model
cli --> commands
commands --> model
commands --> io
io --> model
@enduml
```

编辑命令采用 Command 模式，一条命令通过画布工作副本完成提交，历史保存提交前后状态。容器采用 Composite 模式，与叶子共享图形操作接口。命令名映射和图形类型工厂是未来考虑重构的两处名称分派。

## 过程记录

启动时先约定状态所有权和依赖方向。初步选择快照式撤销，以便跨父容器编辑能够完整还原。

## 一致性自查

待实现后核对目录与依赖。

## 质量保证手段

使用编译检查、CLI 脚本回放和核心边界自动化验收。
