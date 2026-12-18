# Entropic 开发重启计划（2026-12-18）

当前进度与下一项任务以[项目状态](PROJECT_STATUS.md)为准，执行记录见[开发日志](DEVELOPMENT_LOG.md)。本文件保留重启时的基线和阶段计划。

## 结论与目标

以当前的 **Processing 桌面 IDE** 为重启对象，先交付能在新机器上安装、离线编辑并稳定运行基础 Sketch 的公开测试版。2026-01-31 后仓库没有新提交；现有代码有可复用的 Sketchbook、变体、回收站、串口界面，但还不到可以按 README 所述“下载即用”的发布状态。`Entropic Flow`（无限画布/WebGPU）与官网设计文档是另一个更大的产品方向，本轮不作为桌面 IDE 的验收范围。

建议暂用 **0.6.0-alpha** 作为重启里程碑名称。旧发布产物和版本号核实后再定正式版号。`CHANGELOG.md` 的标题不能单独证明已发布 0.6.0。

## 历史环境与当前环境

原项目在另一台电脑上发布。原机器的系统、架构、Node/npm、JDK、Processing 版本与打包步骤尚未核实。下文的本机数据仅代表本次测试环境，不能作为原发布环境的证据。

仓库没有 Git 标签，当前权限下 GitHub Releases 列表为空。`setup-resources.ps1` 写有 Processing 4.3 的 Windows/macOS 下载路径，说明当时考虑过这些平台。脚本内容无法证明实际使用的版本或发布成功。`package-lock.json` 可帮助还原 npm 依赖，原构建产物、日志或旧机器记录可用于核实其他信息。若旧资料暂时拿不到，先以当前可复现环境推进并记录未知项。

## 2026-12-18 现状证据

重启前基线为 `master` 的 `289b133`。本机为 macOS 27.2 Apple Silicon，Node `v24.12.0`、npm `11.6.2`。锁文件中的 Electron 为 `28.3.3`、Vite 为 `5.4.21`、TypeScript 为 `5.9.3`、electron-builder 为 `24.13.3`、serialport 为 `13.0.0`。`npm ci` 成功（439 个包）。修改前 `./node_modules/.bin/vite build` 成功生成前端和 Electron 主进程/预加载脚本，`./node_modules/.bin/tsc --noEmit` 报 8 个缺失的 `Window.processingAPI` 类型成员（星标和回收站），使 `npm run build` 无法通过首步类型检查。单独运行 `tsc -p tsconfig.electron.json --noEmit` 仍有大量声明和隐式 `any` 错误，现有构建脚本未覆盖主进程类型检查。本机有 Processing.app 4.5.8，内含 JDK 17；用现有 PDE 转换函数生成默认示例的 Java 文件，并用该 JDK 与应用内 JAR 编译，结果通过。系统 PATH 中没有 Java，仓库 `resources/` 只有说明文件。

| 优先级 | 发现 | 依据与影响 |
| --- | --- | --- |
| P0 | 发布链条未完成 | `package.json` 仍为 `0.5.1`，日志称 `0.6.0`。macOS `dir` 打包已通过并带入运行资源，但产物尚未签名，也不是交接文档承诺的安装包。 |
| P0 | 跨平台运行时未完成 | macOS Apple Silicon 包已带入 JDK 和 Processing JAR，隔离运行测试通过。Windows 资源准备、真实桌面界面和干净机器测试尚未完成。 |
| P0 | PDE 执行兼容性仍需扩展 | `convertPdeToJava()` 用正则修改源码，并无 Processing 官方预处理器。已修复常见的 `setup()` 中 `size()` 问题，默认与 README 示例可运行。动态尺寸、其他导入和复杂 Sketch 仍需覆盖。 |
| P0 | 作品数据有可复现的设计风险 | 新变体 ID 为 `meta.variants.length + 1`，删除后再创建可能撞名；删除 Sketch 时回收站同名目录先被永久删掉；启动清理过期变体时按 `item.id` 找路径，但变体实际文件名是 `${sketchId}_${variantId}.pde`。多处 IPC 将客户端传入的 ID 直接拼进文件路径，缺少统一校验。修复前先备份已有 Sketchbook。 |
| P1 | 串口和进程生命周期需要收紧 | “扫描所有端口”逐个以 9600 波特率打开设备，不适合作为无提示的默认动作。`serialport` 是原生模块，需要在目标 Electron 版本与平台上验证重建和打包。运行中的 Java 进程、编译进程及串口关闭后的状态需要实测。 |
| P1 | 依赖管理和桌面安全不足 | `check-library` 只做文件名猜测，Install 实际打开资源目录；打包后该目录通常不应作为用户写入位置。已有 `contextIsolation` 与 `nodeIntegration: false`，但没有统一校验 IPC sender/参数、限制导航/新窗口及明确 CSP。 |
| P2 | 文档和产品承诺漂移 | README 写 `npm run dev`。现有 Vite 插件配置可在开发服务启动时构建并启动 Electron，`electron:dev` 又单独启动 Electron，可能重复启动或缺少开发服务地址，需在隔离环境验证。`setup-resources.ps1` 写死 Processing 4.3 的资源地址；项目计划、交接文档、README、官网文案对已实现功能和产品路线并不一致。 |

以上是静态审阅加构建基线，未实测的风险不应当写成已发生的故障。

## 本轮开发进度

- 补齐星标和回收站的前端 API 类型声明。当前改动位于仓库默认的 `master` 分支，临时开发分支已删除。
- 新增 `npm run typecheck:renderer` 和 `npm run build:app`。前者只检查前端，后者检查前端并构建前端、主进程和预加载脚本。
- `electron:dev` 现在复用 Vite 插件的 Electron 启动流程，避免旧脚本同时启动两个实例。尚未做桌面启动实测。
- `npm run build:app` 通过。`npm run build` 在开放下载权限后通过，得到约 230 MB 的 `release/mac-arm64/Entropic.app`。该应用未签名。包内没有 JDK 和 Processing JAR，尚未在干净账户或另一台电脑运行。
- Monaco 已改为随应用打包，包含 Java 语言支持和本地编辑器 worker。锁文件已加入直接依赖，重新运行 `npm ci` 与 `npm run build` 均通过。构建文件中的 worker 地址为本地相对路径。`@monaco-editor/loader` 的默认 CDN 字符串仍存在于依赖代码中，应用启动时由 `loader.config({ monaco })` 覆盖。离线打开编辑器的桌面实测仍待完成。
- Sketch 和变体删除现在使用独立的回收站文件名，恢复时保留原始 ID。新变体 ID 不再因删除旧变体而复用。旧回收站记录仍按原文件名读取，过期清理使用相同的路径规则。损坏的回收站元数据会报错，元数据写入改为同目录临时文件替换。`npm run test:bin` 在临时目录验证了重复删除、恢复、旧文件清理和损坏元数据，`npm run build:app` 通过。尚未对真实旧 Sketchbook 执行迁移或桌面操作。
- Processing 4.5.8 的真实运行测试复现了 `size()` 在 `setup()` 中触发的异常，现已把常见的 `size()`/`fullScreen()` 调用移到生成的 `settings()`。默认示例、README 示例、持续运行后的 Stop 均在隔离目录通过。macOS 构建已复制本机 Processing.app 的 JDK 和 129 个 JAR 到应用资源目录，并用包内资源重新跑过相同测试。当前应用约 687 MB，尚未签名或在干净机器上安装。

## 工作顺序与完成标准

### 第 0 阶段：冻结基线与保护数据（约 1 天）

1. 记录本次测试环境、锁定依赖和基线结果。检查旧安装包、构建日志或原机器记录，尽量补齐系统架构、Node/npm、JDK、Processing 版本和发布步骤。
2. 在仓库默认的 `master` 分支开发。对比历史证据与当前环境，记录已确认项和未知项。
3. 找到 `~/Documents/Entropic/` 里的实际用户数据，**先做只读盘点与备份**，再运行会修改数据的开发版。用复制的数据建测试夹具。
4. 根据实际用户和旧发布记录确定首版平台。当前机器是 macOS Apple Silicon，可先用于验证；Windows x64 需在对应环境验证。Linux 是否支持待定。
5. 把 `Entropic Flow` 作为独立探索项，保留文档。首版范围暂按 Processing 桌面 IDE 规划。

**通过条件：** 一份可复现的环境说明、数据备份/恢复步骤、明确的首版平台与功能边界。

### 第 1 阶段：让桌面应用稳定构建（约 2–3 天）

1. 合并重复的 `Window` 类型声明，使 preload 的每个接口有准确参数/返回类型；移除 UI 中相应的 `any` 绕过。把 Electron 主进程/预加载脚本纳入类型检查，并逐步补齐显式类型，保证新的 `npm run typecheck` 覆盖全部代码。
2. 核实 Vite 插件与 `electron:dev` 的启动关系，统一桌面开发入口，避免重复启动；若保留 `dev:web`，明确网页预览没有文件/运行 IPC。校正版本与作者，拆分 `typecheck`、`build:app`、`package`。
3. 将 Monaco 及 worker 打包为本地资源，离线打开编辑器；清理默认 `/vite.svg` 图标。
4. 固定可复现的 Node 版本和 lockfile，逐项升级 Electron、Vite、构建器与插件；每升级一组即跑类型检查和桌面启动，不做一次性大版本迁移。`npm audit` 结果分类处理，不依靠自动强制升级。

**通过条件：** 全新克隆后 `npm ci`、类型检查、前端/主进程构建通过；断网启动桌面端，编辑器可输入和保存；README 命令可复现。

### 第 2 阶段：验证 Processing 执行链（约 4–6 天）

1. 先选一种明确的运行方案并做小型技术验证：优先验证当前 Processing 4 官方 CLI/预处理器能否覆盖运行需求；若继续自写转换器，明确支持的 PDE 子集并建立金样本。避免把未经验证的正则转换称为“完整 Processing 兼容”。
2. 用全新机器场景验证 JDK/JAR 的来源、版本、校验值和许可证；按操作系统与架构准备运行时，不把某一平台 JAR/原生库直接套给所有平台。
3. 运行至少 5 个样本：默认 Sketch、README 示例、`settings()`/动态 `size()`、第三方 import、编译错误；验证运行、停止、二次运行、窗口关闭后子进程退出与错误定位。
4. 分开“依赖检测”和“安装”：首版先支持清晰的缺失库提示与用户库目录，暂不承诺一键安装；打包内资源只读，用户安装的库放在用户可写目录。

**通过条件：** 每个支持平台都能在干净环境中完成样本运行；失败能显示可操作的错误；无遗留 Java 进程。

### 第 3 阶段：保护 Sketchbook 数据（约 3–5 天）

1. 给所有 Sketch/Variant ID 做统一格式校验、路径边界检查和 IPC 调用来源校验。文件写入采用临时文件加原子替换；变体 ID 用不会因删除而复用的值。
2. 重新设计 Bin 的唯一 ID、原路径与文件名；删除旧的同名项不得静默覆盖。修复 30 天清理对变体的路径，增加恢复冲突处理；启动时先不自动清理，直到迁移与测试完成。
3. 用复制的旧格式数据做新建、改名、暂存、恢复、删除、重启、断电/写入失败模拟和回收站过期清理。建立旧数据迁移与回滚步骤。
4. 处理未保存编辑内容：切换、运行、退出前的保存状态应一致，失败时不覆盖磁盘或丢弃缓冲区。

**通过条件：** 数据操作测试覆盖冲突与失败路径；旧 Sketchbook 可读取/恢复；没有静默覆盖和越界写入。

### 第 4 阶段：桌面打包与公开测试版（约 4–7 天）

1. 为支持的平台配置可安装的目标（macOS dmg/zip，Windows 安装包或便携包），把 JDK/JAR 和本地 Monaco 作为实际资源带入包，并检查包内路径；为 `serialport` 验证目标平台 ABI/原生模块重建。
2. 采用 GitHub Actions 在对应系统构建、运行基本检查并上传未发布工件；签名/公证及发布凭证在发布前配置，不能把本地 `dir` 产物当成用户安装包。
3. 设置 CSP、导航/新窗口策略、IPC 参数与来源校验；对串口改为用户选择端口后再读取，并明确可能影响连接中的设备。
4. 在每个确定支持的平台上用干净用户账户验收离线安装、启动、Sketch 保存/运行/停止、串口列表和卸载后数据保留。补齐开源组件声明与打包许可证审核。
5. 更新 README、下载入口与变更日志，只陈述已验收的功能；建立 bug 模板和首批反馈渠道，再发布 alpha。

**通过条件：** 安装包在支持平台新机器上通过冒烟测试，无需开发环境；下载、校验、安装和已知限制写清楚。

## 首版暂缓

内置示例库、8 种语言、云同步、AI 助手、官网、无限画布/WebGPU、一键安装任意 Processing 库。它们可以进入后续路线图；当前主要风险是构建、运行和用户作品安全。若第 2 阶段发现运行方案需要重写，先调整工期，再定公开测试版日期。单人开发粗估 **3–5 周**，跨平台签名/公证和硬件测试可能额外增加时间。

## 参考依据

- 仓库：`README.md`、`CHANGELOG.md`、`docs/NEXT_STEPS.md`、`docs/PROJECT_PLAN.md`、`docs/Entropic_Flow_Project_Proposal_CN.md`、`docs/Entropic_Website_Design_Doc.md`、`package.json`、`electron/main.ts`、`electron/preload.ts`、`src/App.tsx`、`src/types/electron.d.ts`、`resources/README.md`。
- [Processing 4 稳定版本记录](https://processing.org/releases/)：截至 2026-12-18 为 4.5.8；资源脚本中的 4.3 应重新核验。
- [Processing `size()` 参考](https://processing.org/reference/size_)：需要验证 `settings()` 与旧式 `setup()` 写法的实际兼容。
- [Electron 安全清单](https://www.electronjs.org/docs/latest/tutorial/security/) 与 [原生 Node 模块说明](https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules/)。
- [electron-builder 应用内容说明](https://www.electron.build/docs/contents/)：`extraResources` 与 `process.resourcesPath` 的关系。该网页当前默认展示下一版文档，实施时应以采用的稳定版配置文档为准。

## 文档修订记录

| 日期 | 修改 |
| --- | --- |
| 2026-12-18 | 建立重启基线、阶段任务和验证条件，随后补入当前开发结果。 |
| 2026-12-18 | 增加项目状态入口，明确本文件包含历史基线。详细改动见 [重要文档修订记录](DOCUMENT_CHANGELOG.md)。 |
