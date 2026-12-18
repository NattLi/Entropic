# Entropic 仓库工作约定

开始工作前，先读 `docs/PROJECT_STATUS.md`、`docs/DEVELOPMENT_LOG.md` 的最新记录和根目录的 `CHANGELOG.md`。较早的 `docs/NEXT_STEPS.md` 与 `docs/PROJECT_PLAN.md` 保留历史背景，当前状态以 `PROJECT_STATUS.md` 为准。

每次改动都要留下可追溯记录。

1. 在 `docs/DEVELOPMENT_LOG.md` 按时间追加工作记录。记录修改的文件、目的、关键实现、执行过的命令或操作、结果、生成物路径、失败和未验证项。失败后重试也要记录。对于只读检查，可把同一目的的连续命令写在同一条记录中。日志自身的更新记入对应工作记录即可。
2. 修改代码时，同步更新根目录 `CHANGELOG.md` 的 `Unreleased` 部分。发布版本时再把条目移入版本节。
3. 修改重要文档时，在 `docs/DOCUMENT_CHANGELOG.md` 登记文档、日期、修改内容和原因。`README.md`、`docs/RESTART_PLAN_2026-12.md`、`docs/PROJECT_STATUS.md` 与 `resources/README.md` 还应保留文档内的修订记录。
4. 每次工作结束前更新 `docs/PROJECT_STATUS.md`，写明当前提交或未提交改动、已验证结果、阻塞和下一项具体任务。只把实际运行过的检查写成“通过”，明确测试平台与范围。
5. 日志应能让接手者复现重要结果。记录版本、命令、退出状态和必要的错误摘要。不要写入密码、令牌、私人作品内容或完整的敏感路径。大型原始输出可放在忽略目录中，日志需注明位置与结论。

这些记录随相关代码一起提交到仓库默认分支 `master`。生成的 JDK、JAR、`dist/` 和 `release/` 保持在 Git 忽略目录，日志只记录其来源、体积与验证结果。
