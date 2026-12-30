# Project Tree for Codex

**English** · [简体中文](README.zh-CN.md) · [Download for Windows](https://github.com/prophet-asd/codex-project-tree/releases/latest) · [Report an issue](https://github.com/prophet-asd/codex-project-tree/issues)

Keep local Codex projects and ChatGPT projects in one tree. Create `Design/Interface/Components` in a single step, drag projects into it, then ask Codex to group them under **Design** in the native sidebar. Your files stay where they are.

![Project Tree in English with four top-level groups, nested folders, and fictional local and ChatGPT projects](docs/preview-en.png)

An independent community plugin for **Codex Desktop on Windows**. The full folder tree opens in the plugin view. The native sidebar shows top-level sections after you request a sync.

## Install

Use a current Codex CLI with `codex plugin` support, Git, and Codex Desktop for Windows. The plugin uses the Codex runtime or Node.js 22+. Its desktop UI and dependencies are included.

Run these commands in PowerShell.

```powershell
codex plugin marketplace add prophet-asd/codex-project-tree
codex plugin add project-tree@project-tree-local
```

Finish any running work, quit Codex completely, then reopen it. In a **local chat**, ask **“Refresh Project Tree and open it.”** Once set up, open **Project Tree** from the sidebar or ask **“Open Project Tree.”**

<details>
<summary>Install from a ZIP or use the browser view</summary>

Download the Windows ZIP from [Releases](https://github.com/prophet-asd/codex-project-tree/releases/latest). Extract the whole archive to a permanent folder. Keep the hidden `.agents` directory. From the folder containing `.agents` and `plugins`, run these commands instead of the GitHub install commands.

```powershell
codex plugin marketplace add .
codex plugin add project-tree@project-tree-local
```

For a separate browser window, double-click **Open Project Tree.cmd** in the extracted folder. This view shares your local index with the plugin. Its temporary loopback address expires after about 30 minutes of inactivity. Keep that address private and use the launcher to open a new session.

</details>

## What you can do

| Task | How |
| --- | --- |
| Create multiple levels | Click **New folder**, type `Studio/Design/Icons`, and choose **Create**. |
| Move a group | Drag a folder with its contents, select several projects, or choose **⋯ → Move to**. |
| Find a project | Press **Ctrl+K** to search names, aliases, folders and paths. Star frequent projects. |
| Resume work | **Resume** opens the local chat recorded at the last refresh. **New chat** uses a project directory. **Open** opens a ChatGPT project in your browser. |
| Undo an edit | Use **Ctrl+Z** or **Ctrl+Y**. The local index retains up to 40 edits. |
| Change language | Use **Language** at the bottom of the folder panel. **Automatic** follows the host or browser. Choose **English** or **简体中文** to override it. Project names stay unchanged. |

## Refresh and sidebar sync

**“Refresh Project Tree”** imports the current catalog using Codex desktop tools. New projects start in **Unfiled**. Existing groups, stars and aliases survive a refresh. Local and ChatGPT projects with the same name stay separate.

**“Sync Project Tree to the sidebar”** asks Codex to create or reuse matching top-level sections and move visible projects by ID. It saves a local snapshot of the previous arrangement first. Nested groups stay in the plugin. Manual shortcuts are skipped. A project hidden by the native sidebar remains available in Project Tree.

Dragging or refreshing changes the local tree only. To restore the previous sidebar arrangement, ask Codex to restore it from the saved sidebar snapshot. **Undo** inside the plugin is for the local tree.

## Privacy and recovery

- The plugin saves its index under `%USERPROFILE%\Documents\Codex\ProjectTreeData`. Backups may contain names, paths, and project or chat IDs. Keep these files out of shared repositories and issue reports.
- Desktop refresh and sidebar sync use Codex tools and pass relevant project metadata through your Codex session. The plugin does not store chat text or send analytics. Opening ChatGPT uses your signed-in browser.
- **Backups & help → Export JSON backup** saves folders, aliases, stars and project links. Restoring a backup sends projects missing from it to **Unfiled**. To undo a restore, press **Ctrl+Z**.
- If the list is empty, ask Codex to refresh it in a local chat. If the desktop tools are unavailable, **Add shortcut** can still link a local directory. If a sidebar entry is missing, restart Codex or ask **“Open Project Tree in my browser.”**

## Update or remove

For the GitHub installation, run the following commands and restart Codex. For a local installation, replace the extracted program files and run the second command.

```powershell
codex plugin marketplace upgrade project-tree-local
codex plugin add project-tree@project-tree-local
```

To uninstall, run `codex plugin remove project-tree@project-tree-local` followed by `codex plugin marketplace remove project-tree-local`. Your separate data directory and any sidebar groups you created remain available.

## Development

Run `node --test tests/project-tree.test.mjs` with Node.js 22+ from the repository root. The tests use temporary data and built-in Node modules. The desktop app runs a local stdio MCP server. The browser fallback binds to loopback only.

## License

Project Tree is released under the [MIT License](LICENSE). The bundled MCP Apps SDK retains its [upstream terms](THIRD_PARTY.md). Project Tree is maintained independently of OpenAI.
