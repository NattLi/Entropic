# Entropic 开发与执行日志

按时间倒序追加记录。每条记录包含改动、执行命令及结果、生成物、限制和下一步。接手时先看 [当前状态](PROJECT_STATUS.md)。此日志从 2026-12-18 建立，更早的操作依据 Git 提交和当日终端结果补录，无法视作完整原始命令记录。

## 2026-12-18 11:52–11:55 CST，建立日志与文档规则

工作前状态为 `master` 与 `origin/master` 一致，HEAD `e04a7da`，工作区干净。本次目标是让后续开发可追溯，用户要求记录所有修改和执行，并为重要文档维护修订记录。

| 执行或修改 | 结果 |
| --- | --- |
| `git status --short --branch`、`git log -4 --format='%h %cI %s'`、`rg --files` 和相关文档读取 | 确认 `e04a7da` 是最近已推送提交，仓库原先没有 `AGENTS.md`、当前状态页或开发执行日志。 |
| 新建 `AGENTS.md`、`docs/PROJECT_STATUS.md`、`docs/DEVELOPMENT_LOG.md`、`docs/DOCUMENT_CHANGELOG.md` | 确立记录格式、接手入口和重要文档修订索引。 |
| 更新 `README.md`、`CHANGELOG.md`、`docs/RESTART_PLAN_2026-12.md`、`resources/README.md`、`docs/NEXT_STEPS.md`、`docs/PROJECT_PLAN.md` | 增加当前状态入口、未发布变更记录、文档修订记录及历史文档提示。 |
| `git diff --check`、`git diff --stat`、`git diff -- ...`、`git status --short --branch` | 空白符检查通过；检查了现有文档的改动和新增文件清单。 |
| Python 检查上述 10 份新增或修改文档中的相对 Markdown 链接 | 命令退出码 0；缺失目标数为 0。外部链接和页内锚点未在此项验证。 |
| 复查新建文档、修正状态页的提交表述、补充本日志和文档索引 | 避免本次文档提交后把旧代码提交误写为最新提交；记录自检结果。 |
| `git add` 后接暂存区检查，首次尝试 | 退出码 128：沙箱禁止创建 `.git/index.lock`。文件改动仍在工作区；需通过已授权的 Git 写入权限重试。 |
| 使用 Git 写入权限重试 `git add`、`git diff --cached --check`、`git diff --cached --stat`、`git status --short --branch` | 退出码 0；暂存区空白符检查通过，10 个文档文件已暂存。本条日志补录后需再次暂存。 |
| 再次 `git add docs/DEVELOPMENT_LOG.md`、`git diff --cached --check`、`git commit -m "docs: establish development logging and project status"` | 退出码 0；暂存区空白符检查通过，生成提交 `3e8aee0`，共 10 个文档文件。 |
| `git push origin master` | 退出码 0；远端从 `e04a7da` 更新到 `3e8aee0`。 |

本次未运行应用，也未改动用户作品。当前状态页中的运行与打包结果来自前两次已完成的测试。文档变更详情见 [重要文档修订记录](DOCUMENT_CHANGELOG.md)。

本次仅修改文档，无应用产物。本条是对提交与推送结果的收尾补录。下一项开发任务见 [当前状态](PROJECT_STATUS.md)。

## 2026-12-18 11:31–11:41 CST，恢复 Processing 运行并打包 macOS 资源

依据提交 `e04a7da` 和当时的终端结果补录。修改文件为 `electron/main.ts`、`package.json`、`.gitignore`、`scripts/prepare-runtime.cjs`、`tests/runtime.test.cjs`、`resources/README.md` 和重启计划。

| 命令或操作 | 结果 |
| --- | --- |
| 真实运行默认 Sketch，初次 `node --test tests/runtime.test.cjs` | 编译通过，但 Processing 4.5.8 报 `size() cannot be used here`。确定当前 Java 转换器将尺寸调用留在 `setup()`。 |
| 修改 PDE→Java 转换，将常见的 `size()`/`fullScreen()` 移入生成的 `settings()` | 同一隔离测试复跑通过，之后加入 README 示例及 Stop 测试。 |
| `npm run prepare:runtime` | 从本机 Processing.app 复制 JDK 和 129 个 JAR 到 Git 忽略目录。 |
| `npm run build` | 通过，产物为 `release/mac-arm64/Entropic.app`，约 687 MB。包内有 `javac` 和 129 个 JAR。应用未签名。 |
| `npm run test:runtime` | 系统 Processing 与包内 Processing 两种模式均通过。实际运行默认示例、README 示例，并在持续运行后调用 Stop。测试使用临时目录。 |
| `npm run test:bin` | 5 项测试通过。 |
| `git push origin master` | `911dbb7..e04a7da` 已推送。 |

限制是尚未在真实 Electron 界面、干净机器或 Windows 上验收。macOS 包体积和签名仍需处理。原始 JDK/JAR 仅在本机忽略目录中，不在 Git 中。

## 2026-12-18 11:20–11:31 CST，恢复构建并保护 Sketchbook 数据

依据提交 `911dbb7` 和当时的终端结果补录。修改文件为 `package.json`、`package-lock.json`、`src/components/Editor.tsx`、`src/types/electron.d.ts`、`src/vite-env.d.ts`、`electron/main.ts`、`tests/bin.test.cjs` 和重启计划。

| 命令或操作 | 结果 |
| --- | --- |
| `npm ci` | 锁定依赖安装成功。 |
| `npm run build:app` | 前端类型检查、Vite 前端、主进程与预加载脚本编译通过。 |
| `npm run build` | macOS `dir` 打包通过。当时包内尚无 JDK/JAR，之后由 `e04a7da` 补齐。 |
| `npm run test:bin` | 5 项临时目录测试通过，覆盖同名重复删除、变体恢复、旧回收站文件、损坏元数据。 |
| `git push origin master` | `289b133..911dbb7` 已推送。 |

Monaco 改为本地加载。回收站条目改用唯一文件名，新变体 ID 不复用，元数据改为临时文件替换。Electron 窗口中的离线编辑尚未实测。

## 2026-12-18 10:57–11:20 CST，克隆、审阅和制定重启计划

依据工作记录补录。仓库克隆至当前工作区。审阅 README、变更日志、旧计划、运行和数据管理代码。基线提交是 `289b133`，最后一次旧提交为 2026-01-31。`npm ci` 成功，Vite 编译成功，原始 `tsc --noEmit` 报 8 个前端 API 类型错误。原仓库 `resources/` 仅有说明文件。当前机器有 Processing.app 4.5.8 与内含 JDK，旧发布机器的环境未知。由此创建 [重启计划](RESTART_PLAN_2026-12.md)。这段记录汇总了可核实的关键命令，早期只读检查没有逐条原始日志。
