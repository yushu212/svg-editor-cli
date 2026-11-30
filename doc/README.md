# Lab 1 Phase 1 · SVG 编辑器

## 运行与验收

进入项目根目录，使用 Node.js 20 或更新版本。

```sh
npm ci
npm run cli
npm test
```

在 `svg>` 提示符下输入 `help` 可查看命令。按 Ctrl+D 退出。下面的脚本创建两个流程节点，演示容器移动及撤销，并生成可在浏览器中打开的 `flowchart.svg`。

```sh
npm run --silent cli < examples/flowchart.cli
```

## 架构方案

### 模块划分

| 目录 | 职责 |
| --- | --- |
| `src/cli/` | 用 Node.js readline 逐行读取命令，识别引号和注释，分发命令并输出结果。入口负责装配各模块。 |
| `src/commands/` | 将编辑、文件和查询操作封装为命令对象，管理当前文档、默认保存路径与撤销历史，格式化 `tree` 和 `show`。 |
| `src/model/` | 封装画布、图形几何、样式与容器层级。负责 ID 唯一性、分组约束和同级绘制顺序。 |
| `src/io/` | 用 Saxes 解析 SVG XML，补全缺失 ID，输出标准 SVG，并负责本地文件读写。 |

![SVG 编辑器 PlantUML 包图](architecture.png)

<details>
<summary>PlantUML 源码</summary>

```plantuml
@startuml
!pragma layout smetana
left to right direction
skinparam backgroundColor white
skinparam shadowing false
skinparam defaultFontSize 14
package "cli" as cli
package "commands" as commands
package "io" as io
package "model" as model
cli --> commands : dispatch
cli ..> io : wire
cli ..> model : wire
commands --> model : edit / query
commands --> io : read / save
io --> model : import / export
@enduml
```

</details>

### 设计模式的选择

- **Command**。每个命令实现 `Command.execute()`，`CommandLine` 根据名称找到命令对象并调用统一入口。编辑命令继承 `EditCommand`，由 `EditorSession` 在深拷贝上执行。执行成功后才替换当前文档、写入一条历史记录并清空 redo。历史条目保存操作前后两份状态的引用，相邻条目共享同一个已提交版本，所以一次撤销可以还原原父级、层级和同级顺序。
- **Composite**。`Group` 和其他图形都继承 `Shape`。组以 `ShapeList` 持有子图形，递归应用几何操作。编辑命令调用同一个 `Shape` 接口，文档通过相同的 ID 查找和删除叶子或整棵子树。
- **工厂**。`ShapeFactory` 集中管理六种类型的构造器和创建参数。CLI 的 `create` 与 XML 导入共用此工厂。两个待重构的名称分派点是 `CommandLine` 的命令表和 `ShapeFactory` 的内置类型表。插件化阶段可将静态配置改为显式注册。

### 依赖方向规则

| 允许方向 | 理由 |
| --- | --- |
| `cli → commands` | 输入适配器调用命令接口。 |
| `cli/main.ts → io, model` | 入口构造文件适配器和类型工厂，注入命令对象。 |
| `commands → model` | 命令读取或修改当前文档，编辑会话持有历史版本。 |
| `commands → io` | `ReadCommand` 和 `SaveCommand` 委托文件适配器完成读写。 |
| `io → model` | 编解码器在 XML 和图形对象间转换。 |
| `model` 只引用同模块 | 图形和层级规则可独立于终端、命令与文件系统演进。 |

### 变化点假设

| 可能变化 | 当前做法 |
| --- | --- |
| 加入 `box` 等复合图形 | 保留统一的图形与子树操作，构造集中在工厂。插件注册、复合图形专属 `ungroup` 规则和 `data-kind` 类型还原留到插件阶段。 |
| 接入 GUI 或 Agent | 交互解析与编辑历史分开。新入口可组合现有命令和会话，直接从结构化参数调用。 |
| 支持更完整的 SVG | XML 解析、属性映射和输出集中在 `SvgCodec`，文件系统访问集中在 `SvgFiles`。当前阶段支持题目列出的元素、数值或 px 几何，以及常用的展示属性。 |
| 大图或长编辑会话 | 当前每次成功编辑保留一个新文档版本。若实际使用中出现内存压力，可在 `EditorSession` 内改为有界历史或差量记录。 |

## 过程记录

1. 启动时先建 Git 仓库、记录架构草案。Codex 比较了逐条维护逆操作和文档快照。跨父容器分组需要同时恢复多个插入位置，因此采用快照，并用树的完整输出校验分组前后的还原。
2. 加入 CLI 后回放了移动、撤销和重做。初版为生成撤销反馈额外复制了一棵子树。后续把坐标摘要移到图形对象，移动命令直接读取修改前后的摘要，历史仍由会话维护。
3. 接入 Saxes 时，TypeScript 严格编译发现第三方声明文件的泛型约束不匹配。开启 `skipLibCheck` 跳过依赖的声明文件检查，项目源码继续采用严格检查。用「前面缺 ID、后面显式命名为 `rect1`」的样本验证了导入先预留显式 ID，再按遍历顺序分配 `rect2`。
4. 验收时复现了容器缩放到第二个子图形才溢出的情况，用测试确认第一个子图形的坐标也会回滚。另加导入变换的回归测试，确认带 `transform` 的容器解组时，变换会随子图形提升。
5. 用户确认已登录 GitHub。Codex 使用该账号创建课程仓库，并将架构草案、模型、CLI、SVG 读写和验收分别提交。

### 实现约定

- `group` 将新容器放在画布根的末尾，组员按编辑前的文档顺序排列。`ungroup` 将子图形提升到原容器位置，顶层容器按题目要求拒绝解组。`addto` 保留被移入图形的局部属性。
- `init`、`read`、`save` 与修改尺寸的 `canvas` 在成功后清空历史，下一次成功编辑开始新历史。无参数的 `save` 使用上一次 `read` 的路径。无参数的 `canvas` 只查询尺寸。
- 导入保留自定义 `viewBox`，与画布尺寸一致且以 `0 0` 开头的默认 `viewBox` 随画布缩放。SVG 导入限于六种图形与常用展示属性，遇到其他元素或属性会报告错误。容器移动的是当前子树。导入元素已有 `transform` 时，移动在原变换之前添加平移。

## 一致性自查

### 模块划分

四个源码目录与架构草案一致。测试和回放脚本分别放在 `test/` 和 `examples/`。实现期间在 `commands/` 增加了 `ShapeDisplay`，将树状输出和属性输出共用的格式规则从两个查询命令中提取出来。

### 依赖方向

逐项检查了 `src/` 下跨模块的静态导入。实际方向为 `cli → commands / io / model`、`commands → io / model`、`io → model`。初始包图只画了 `cli → commands`，解耦后类型工厂和文件适配器需要在 `cli/main.ts` 装配，已将这两条依赖补入图和规则。模型模块无跨模块静态导入，检查结果与修订后的规则一致。

## 质量保证手段

| 检查 | 覆盖 |
| --- | --- |
| `npm run build` | 编译全部 TypeScript 源码，启用严格类型检查和数组索引检查。 |
| `npm test` | 13 项测试从真实 CLI 入口发送命令，核对六种图形、层级及绘制顺序、ID 和参数校验、编辑历史、失败回滚、SVG 往返及 XML 字符转义。 |
| 交互终端 | 核对 `svg>` 提示符、命令回显和 Ctrl+D 正常退出。 |
| 回放 `examples/flowchart.cli` | 生成含 8 个图形元素的流程图。用 `xmllint` 校验 XML，并用 macOS 图像工具将输出渲染为 PNG。 |
| 检查 `git diff --check` 与模块导入 | 确认提交的文本格式和单向模块依赖。 |

SVG 坐标及变换语义参考了 W3C。XML 解析接口参考了 Saxes 的文档。 [SVG 坐标与变换规范](https://www.w3.org/TR/SVG2/coords.html) · [Saxes 文档](https://www.npmjs.com/package/saxes)
