# VRCX（a-gull 分支）

本仓库是 [vrcx-team/VRCX](https://github.com/vrcx-team/VRCX) 的个人维护分支，在上游基础上增加了个别功能并调整了发布与更新方式。除下文列出的区别外，其余功能与上游保持一致；上游的新版本会自动同步到本仓库。

## 与上游的功能区别

### 1. 关系网支持“外圈”：展示见过的非好友

上游关系网只展示好友及其共同好友。本分支在关系网上新增了外圈：

- **内圈**：保持上游行为，展示好友节点以及好友之间的共同好友连线。
- **外圈**：展示你的历史活动记录（`gamelog_join_leave`，即曾在房间中遇到过）中出现的**非好友**玩家，条件是 TA 与你有至少一个共同好友（即内圈中的好友）。
- 外圈节点会连线到对应的内圈共同好友，并继承其社区颜色；布局上按内圈邻居方向排布为环形，避免与内圈重叠。
- 外圈数据单独缓存（`*_mutual_graph_outer_nodes` / `*_mutual_graph_outer_links`），刷新逻辑与内圈一致，支持手动刷新单个节点及排除不需要展示的用户。
- 内圈好友及关系数据仍沿用上游的表结构与展示方式。

### 2. 版本号改为“日期 + 序号”

上游使用 `YYYY.MM.DD` 形式的版本号；本分支在同一天可能有多次构建，因此版本号追加序号：

- `Version` 文件与程序版本：`YYYY.MM.DD-序号`，例如 `2026.12.30-2`。
- Release 标签：`vYYYY.MM.DD-序号`，例如 `v2026.12.30-2`。
- Windows 安装包版本（NSIS 四位版本）：`YYYY.MM.DD.序号`，例如 `2026.12.30.2`。
- 应用内更新版本比较改为按“年、月、日、序号”逐项数值比较，避免 `-10` 与 `-2` 这类字符串比较错误。

### 3. 发布平台与流程调整

- **移除了 macOS 构建**：仅发布 Windows 安装包（`Setup_x64.exe`）、Windows 便携压缩包（`.zip`）以及 Linux AppImage（`x64`、`arm64`）。
- 打包发布由 GitHub Actions 自动完成：推送 `v*` 标签或手动触发即构建并发布 Release。
- 安装包与上游使用相同的安装标识（`VRCX`、安装目录 `%ProgramFiles%\VRCX`、卸载注册表项相同），因此可以直接在已安装上游版本的电脑上**覆盖升级**，不会被识别为两个应用。

### 4. 自动同步上游新版本

新增 `.github/workflows/sync-upstream.yml` 工作流，定时（每 6 小时）以及手动检查上游 `vrcx-team/VRCX` 的最新正式版本标签（`vX.Y.Z`）：

- 当上游发布新版本时，自动将其合并到 `master`，生成新的分支版本号（日期 + 递增序号），打标签并触发构建发布。
- 合并冲突仅 `Version` 文件可自动处理；若其他文件发生冲突，会中止合并并自动创建 Issue 提示手动处理。
- 同步状态记录在 `.github/upstream-sync-state`（已同步的上游版本与对应本仓库 Release 标签）；若 Release 缺失会自动重试构建。

### 5. 应用内更新指向本仓库

- 检查更新与更新列表请求均指向本仓库的 GitHub Releases API（`a-gull/VRCX`），不再检查上游发布。
- 更新下载按文件名称匹配资产（Windows 匹配 `*Setup_x64.exe` / `*Setup.exe`，Linux 匹配 `*<arch>.AppImage`）。
- 更新器请求补充了 GitHub API 要求的请求头（`User-Agent`、`Accept`）。

## 下载与安装

请从 [本仓库 Releases](https://github.com/a-gull/VRCX/releases/latest) 下载最新版本。

从上游版本切换到本分支：直接运行安装程序即可覆盖升级，历史数据（数据库、配置、日志等，位于 `%AppData%\VRCX`）会被保留。若此前使用的上游版本新于本分支当前同步的上游基准（见 `.github/upstream-sync-state`），覆盖前建议备份 `%AppData%\VRCX\VRCX.sqlite3`。

上游文档、Wiki 与社区资源：

- [上游仓库](https://github.com/vrcx-team/VRCX)
- [上游 Wiki（源码构建、Linux 运行等）](https://github.com/vrcx-team/VRCX/wiki)
