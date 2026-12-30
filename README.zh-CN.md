# Codex 项目树

[English](README.md) · **简体中文** · [下载 Windows 版](https://github.com/prophet-asd/codex-project-tree/releases/latest) · [反馈问题](https://github.com/prophet-asd/codex-project-tree/issues)

把 Codex 本地项目和 ChatGPT 项目放进同一棵目录树。输入一次 `设计/界面/组件` 就能建立三级文件夹。把项目拖进去，再让 Codex 按「设计」整理原生左栏。磁盘上的文件始终留在原处。

![项目树中文界面，展示四个顶层分组、嵌套文件夹和虚构的本地与 ChatGPT 项目](docs/preview-zh.png)

这是为 **Windows 版 Codex 桌面应用** 制作的社区插件。插件视图显示完整的多级目录。按需同步后，原生左栏显示顶层分区。

## 安装

准备好 Windows 版 Codex、支持 `codex plugin` 的新版 Codex CLI 和 Git。插件使用 Codex 自带运行环境或 Node.js 22 及以上版本。桌面界面和运行依赖已包含在插件中。

在 PowerShell 中运行以下命令。

```powershell
codex plugin marketplace add prophet-asd/codex-project-tree
codex plugin add project-tree@project-tree-local
```

等正在运行的任务结束后，完全退出并重开 Codex。在**本地对话**里说 **「刷新项目树并打开」**。以后可以直接点左栏的「项目树」，也可以说「打开项目树」。

<details>
<summary>从压缩包安装，或直接打开浏览器版</summary>

从 [Releases](https://github.com/prophet-asd/codex-project-tree/releases/latest) 下载 Windows 压缩包，完整解压到一个固定目录。保留隐藏的 `.agents` 文件夹。选择压缩包安装时，在包含 `.agents` 和 `plugins` 的目录中运行下面两条命令即可。

```powershell
codex plugin marketplace add .
codex plugin add project-tree@project-tree-local
```

双击「打开项目树.cmd」可以打开浏览器版。两个入口共用同一份本机数据。停止访问约 30 分钟后，本地服务会自动退出。请勿分享临时网址，下次双击启动器即可。

</details>

## 常用操作

| 目标 | 做法 |
| --- | --- |
| 一次创建多层文件夹 | 点「新建文件夹」，输入 `工作室/设计/图标`，再点「创建」。 |
| 整组或批量移动 | 拖动整个文件夹，勾选多个项目，或用「⋯ → 移动到」。 |
| 查找项目 | 按 **Ctrl+K** 搜索项目名、别名、文件夹和路径。常用项目可以加星标。 |
| 继续工作 | 「继续」打开上次刷新时记录的本地对话。「新对话」使用项目目录。ChatGPT 项目在浏览器中打开。 |
| 撤销和重做 | 使用 **Ctrl+Z** 和 **Ctrl+Y**。本机索引保留最近 40 次编辑。 |
| 切换语言 | 在目录面板底部选择「语言」。默认跟随 Codex 或浏览器，手动设为「简体中文」或「English」后会记住选择，项目名始终保留原文。 |

## 刷新项目和同步左栏

**「刷新项目树」** 通过 Codex 桌面工具读取现有项目。新增项目先放入「未分类」。已有分组、星标和别名保留。同名的本地项目和 ChatGPT 项目分别保存。

**「把项目树同步到左栏」** 会先在本机备份原有排列，再按顶层文件夹创建或复用分区，根据项目编号调整可见项目。更深的层级保留在插件中，手动添加的快捷方式不会同步。原生左栏隐藏的同名入口仍可在完整树中找到。

日常拖拽和刷新只改本机项目树。要恢复同步前的左栏，可让 Codex 根据上次保存的左栏快照恢复。插件内的「撤销」只影响本机目录树。

## 隐私与恢复

- 本机索引默认保存在 `%USERPROFILE%\Documents\Codex\ProjectTreeData`。备份可能含项目名、路径、项目编号和对话编号，请勿上传到仓库或公开反馈中。
- 刷新和同步左栏时，相关项目元数据会经过当前 Codex 会话。插件不保存聊天正文，也不发送使用统计。打开 ChatGPT 项目时会使用浏览器中的登录状态。
- 从「备份与使用说明 → 导出 JSON 备份」保存分组、别名、星标和项目入口。恢复时，备份以外的现有项目进入「未分类」。可以用 **Ctrl+Z** 撤销恢复。
- 列表为空时，在本地对话中让 Codex 刷新。缺少桌面工具时仍可点「添加目录」建立快捷方式。如果左栏没有入口，重开 Codex，或说「用浏览器打开项目树」。

## 更新与卸载

通过 GitHub 安装后，可运行以下命令并重开 Codex。使用本机压缩包时，在原位置更新程序文件，然后执行第二条命令。

```powershell
codex plugin marketplace upgrade project-tree-local
codex plugin add project-tree@project-tree-local
```

卸载时依次运行 `codex plugin remove project-tree@project-tree-local` 和 `codex plugin marketplace remove project-tree-local`。独立保存的项目树数据和已创建的原生分区会保留。

## 开发与测试

在仓库根目录中用 Node.js 22 或更高版本运行 `node --test tests/project-tree.test.mjs`。测试只使用临时数据和 Node 内置模块。桌面版通过本地标准输入输出运行 MCP 服务，备用浏览器版仅监听本机回环地址。

## 许可证

项目树的原创代码以 [MIT 许可证](LICENSE) 发布。随附的 MCP Apps SDK 保留[上游授权条款](THIRD_PARTY.md)。本插件由社区独立维护。
