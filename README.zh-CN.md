# Codex 项目树

[English](README.md) · **简体中文** · [下载 macOS 和 Windows 通用版](https://github.com/prophet-asd/codex-project-tree/releases/latest) · [MIT](LICENSE) · [反馈问题](https://github.com/prophet-asd/codex-project-tree/issues)

把 Codex 本地项目和 ChatGPT 项目放进同一棵目录树。输入一次 `设计/界面/组件` 就能建立三级文件夹。把项目拖进去，再让 Codex 按「设计」整理原生左栏。磁盘上的文件始终留在原处。

![项目树中文界面，展示四个顶层分组、嵌套文件夹和虚构的本地与 ChatGPT 项目](docs/preview-zh.png)

这是为 **macOS 和 Windows 版 Codex 桌面应用** 制作的社区插件。在插件左侧展开文件夹就能看到项目。按需同步后，Codex 原生左栏也会按分类或路径显示分区。

## 安装

准备好 Codex 桌面应用、支持 `codex plugin` 的新版 Codex CLI 和 Git。启动器会查找 Codex 自带的运行环境和常见安装目录。若找不到兼容版本，请安装 [Node.js 22 或更高版本](https://nodejs.org/) 后重开 Codex。无需另行安装 npm 依赖。

在 **Mac 终端** 或 **Windows PowerShell** 中运行同样的两条命令。

```sh
codex plugin marketplace add prophet-asd/codex-project-tree
codex plugin add project-tree@project-tree-local
```

等正在运行的任务结束后，完全退出并重开 Codex。在**本地对话**里说 **「刷新项目树并打开」**。以后可以直接点左栏的「项目树」，也可以说「打开项目树」。

<details>
<summary>从压缩包安装，或直接打开浏览器版</summary>

从 [Releases](https://github.com/prophet-asd/codex-project-tree/releases/latest) 下载 **macOS 和 Windows 通用压缩包**，完整解压到一个固定目录。保留隐藏的 `.agents` 文件夹。在包含 `.agents` 和 `plugins` 的目录中运行下面两条命令即可从本机安装。

```sh
codex plugin marketplace add .
codex plugin add project-tree@project-tree-local
```

需要浏览器版时，Mac 用户打开「打开项目树.command」，Windows 用户打开「打开项目树.cmd」。两个入口共用同一份本机数据。停止访问约 30 分钟后，本地服务会自动退出。请勿分享临时网址，下次双击启动器即可。

在 Mac 终端中运行 `./打开项目树.command --check` 可以检查启动器，不会弹出窗口。如果解压工具丢失了执行权限，请在本机安装前运行 `chmod +x plugins/project-tree/server/start ./*.command` 恢复。通过 GitHub 安装会使用仓库记录的权限。

</details>

## 常用操作

| 目标 | 做法 |
| --- | --- |
| 浏览项目树 | 在左侧点箭头逐级展开，点项目名直接打开。拖动项目名可调整分组。点小显示器图标可切换到只看文件夹。 |
| 调整宽度 | 左右拖动中间的分隔线，双击恢复。也可以聚焦分隔线后按方向键调整，按回车恢复。窄窗口点工具栏的「项目树」。 |
| 新建文件夹 | 在顶部点「新建文件夹」，输入名称后按回车。在文件夹上点「＋」可建子文件夹。输入 `工作室/设计/图标` 一次建三层。 |
| 移动项目 | 点项目旁的「移动」，搜索并点选目标文件夹。也可以将项目或整个文件夹拖到左侧树中。 |
| 批量归类 | 先勾选项目，再点「新建文件夹并移入」，一次撤销就能还原。也可打开目标文件夹，点「移入项目」，按名称、原分组或路径筛选。切换搜索词会保留已选项。 |
| 新建本地项目 | 点「新建项目」，输入名称后按回车。可修改保存位置和项目树分组，也可以勾选在 Codex 中打开新对话。 |
| 添加已有项目 | 点「新建项目」里的「添加已有目录」，使用系统目录选择窗口或粘贴路径。 |
| 查找项目 | Mac 按 **⌘K**，Windows 按 **Ctrl+K**，可搜索项目名、别名、文件夹和路径。常用项目可以加星标。 |
| 继续工作 | 「继续」打开上次刷新时记录的本地对话。「新对话」使用项目目录。ChatGPT 项目在浏览器中打开。 |
| 撤销和重做 | Mac 使用 **⌘Z** 和 **⇧⌘Z**，Windows 使用 **Ctrl+Z** 和 **Ctrl+Y**。本机索引保留最近 40 次编辑。 |
| 切换语言 | 在目录面板底部选择「语言」。默认跟随 Codex 或浏览器，手动设为「简体中文」或「English」后会记住选择，项目名始终保留原文。 |

「新建文件夹」创建的是虚拟分组。只有「新建空项目」会在磁盘上创建同名空目录，默认保存在 Windows 的 `%USERPROFILE%\Documents\Codex\Projects` 或 Mac 的 `~/Projects` 下。已有同名目录不会被覆盖。撤销仅移除入口，保留磁盘目录和文件。

## 刷新项目和同步左栏

**「刷新项目树」** 通过 Codex 桌面工具读取现有项目。新增项目先放入「未分类」。已有分组、星标和别名保留。同名的本地项目和 ChatGPT 项目分别保存。新建和手动添加的目录先作为项目树快捷方式存在。等 Codex 将同一路径识别为本地项目后，再刷新即可合并入口并保留原分组。

**「按大类在上、子类在下同步左栏」** 会让原生分区按树的顺序排列。比如先显示「工作室」，紧接着显示「├─ 设计」和「└─ 调研」。分支线仅表示从属关系。要一起折叠整组，请使用插件左侧的目录树。

还可以指定完整路径（如「工作室 / 设计」）或只显示顶层分类。后续说 **「把项目树同步到左栏」** 时会沿用现有排列方式。同步前会在本机备份原有排列。置顶和未分类的项目会保留在原处。手动添加的目录和没有独立原生条目的项目仍可在插件中打开。

日常拖拽和刷新只改本机项目树。要恢复同步前的左栏，可让 Codex 根据上次保存的左栏快照恢复。插件内的「撤销」只影响本机目录树。

## 隐私与恢复

- Mac 默认把本机索引保存在 `~/Library/Application Support/Codex Project Tree`，Windows 保存在 `%USERPROFILE%\Documents\Codex\ProjectTreeData`。备份可能含项目名、路径、项目编号和对话编号，请勿上传到仓库或公开反馈中。
- Mac 添加目录时可输入 `~/Projects/Studio` 或 `/Volumes/Work/Design`。备份保留原始路径，换机后请刷新项目树，并为位置有变的目录重新添加快捷方式。
- 刷新和同步左栏时，相关项目元数据会经过当前 Codex 会话。插件不保存聊天正文，也不发送使用统计。打开 ChatGPT 项目时会使用浏览器中的登录状态。
- 从「备份与使用说明 → 导出 JSON 备份」保存分组、别名、星标和项目入口。恢复时，备份以外的现有项目进入「未分类」。点「撤销」可恢复到导入前的状态。
- 列表为空时，在本地对话中让 Codex 刷新。缺少桌面工具时仍可在「新建项目」中点「添加已有目录」建立快捷方式。如果左栏没有入口，重开 Codex，或说「用浏览器打开项目树」。

- 升级后左栏一直空白或提示 **Unknown resource** 时，先关掉旧页面，再从左栏打开「项目树」。如果出现连接提示，点「重试」。若 Codex 仍在使用旧服务，等其他任务结束后再彻底退出并重开 Codex。期间可用「打开项目树」启动器访问同一份数据，保留原有数据目录即可。

## 更新与卸载

通过 GitHub 安装后，可运行以下命令并重开 Codex。使用本机压缩包时，在原位置更新程序文件，然后执行第二条命令。

```sh
codex plugin marketplace upgrade project-tree-local
codex plugin add project-tree@project-tree-local
```

卸载时依次运行 `codex plugin remove project-tree@project-tree-local` 和 `codex plugin marketplace remove project-tree-local`。独立保存的项目树数据和已创建的原生分区会保留。

## 开发与测试

在仓库根目录中用 Node.js 22 或更高版本运行 `node --test tests/project-tree.test.mjs`。测试只使用临时数据和 Node 内置模块。桌面版通过本地标准输入输出运行 MCP 服务，备用浏览器版仅监听本机回环地址。

安装了 Playwright 和 Chromium 的开发者还可以运行 `node --test tests/ui.test.mjs`，检查不同窗口宽度下的文字显示、批量移动和创建流程。Windows 默认使用 Edge，可通过环境变量 `PROJECT_TREE_BROWSER` 选择其他浏览器通道。

## 许可证

项目树的原创代码以 [MIT 许可证](LICENSE) 发布。随附的 MCP Apps SDK 保留[上游授权条款](THIRD_PARTY.md)。本插件由社区独立维护。
