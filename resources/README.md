# Processing 运行资源

macOS 构建使用本机安装的 Processing.app 准备 Java 和 Processing JAR。运行 `npm run build` 时，`scripts/prepare-runtime.cjs` 会自动复制资源到 `resources/jdk/mac/` 和 `resources/processing/`，然后由 electron-builder 放入应用包。生成文件不提交到 Git。

默认源路径为 `/Applications/Processing.app`。如果安装在其他位置，可以设置 `ENTROPIC_PROCESSING_APP` 为应用路径，再运行 `npm run prepare:runtime`。

当前流程已在 macOS Apple Silicon 与 Processing 4.5.8 上验证，应用包包含 Java 编译器和 129 个 Processing 应用根目录中的 JAR。Windows 资源准备和跨平台安装包仍需实现。`setup-resources.ps1` 是旧的 Processing 4.3 脚本，尚未适配当前版本。

## 文档修订记录

| 日期 | 修改 |
| --- | --- |
| 2026-12-18 | 用已验证的 macOS 资源准备流程替换旧复制说明，随后增加修订记录。 |
