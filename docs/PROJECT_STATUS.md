# Entropic 当前状态

更新时间 2026-12-18。仓库默认分支为 `master`，最近一次代码改动提交为 `e04a7da`；此后的文档规则改动见 Git 历史。本页作为继续开发的入口，详细经过见 [开发日志](DEVELOPMENT_LOG.md)，任务顺序见 [重启计划](RESTART_PLAN_2026-12.md)。

## 当前可用结果

- 前端类型检查和应用构建通过。macOS Apple Silicon 上执行 `npm run build` 会从本机 Processing.app 4.5.8 准备 JDK/JAR，生成约 687 MB 的 `release/mac-arm64/Entropic.app`。
- Monaco、Java 语法文件和编辑器 worker 已在应用包内。尚未在 Electron 桌面窗口中做断网输入与保存验收。
- `npm run test:bin` 的 5 项测试通过，覆盖重复删除、恢复、旧回收站记录和损坏元数据。测试使用临时目录，未操作真实 Sketchbook。
- `npm run test:runtime` 在 macOS Apple Silicon 上通过系统 Processing 与包内 Processing 两种模式，覆盖默认示例、README 示例、持续运行后的 Stop。测试使用临时 Sketchbook 路径。

## 尚未完成的验证

- 当前产物是未签名的 macOS 应用目录。尚未在干净用户账户或另一台电脑完成 Electron 窗口启动、离线编辑、保存与运行的完整流程。
- Windows 资源准备、打包和运行尚未实现。Linux 未确定支持范围。
- Electron 主进程尚未纳入可通过的严格 TypeScript 检查。PDE 转换器仍只验证了基础样例，复杂 Sketch、动态尺寸和第三方库需要补充测试。
- 用户作品路径的统一校验、旧数据迁移和写入失败恢复仍待处理。当前包体约 687 MB，签名、公证、许可证清单与可安装目标尚未完成。

## 下一项具体任务

在隔离的 Sketchbook 目录中启动打包后的 Electron 应用，完成断网编辑、保存、运行和停止的桌面验收。先确认应用窗口不会触碰真实 `~/Documents/Entropic/`，再做 UI 操作。记录每一步结果到开发日志。随后处理原生串口模块与打包资源的干净机器验证。

## 文档修订记录

| 日期 | 修改 | 依据 |
| --- | --- | --- |
| 2026-12-18 | 创建状态页，汇总已验证能力、限制和下一项任务 | `911dbb7`、`e04a7da` 及当日构建和测试输出 |
