# Project Tree for Codex

**English** · [简体中文](README.zh-CN.md) · [Download for macOS and Windows](https://github.com/prophet-asd/codex-project-tree/releases/latest) · [MIT](LICENSE) · [Report an issue](https://github.com/prophet-asd/codex-project-tree/issues)

Keep local Codex projects and ChatGPT projects in one tree. Create `Design/Interface/Components` in a single step, drag projects into it, then ask Codex to group them under **Design** in the native sidebar. Your files stay where they are.

![Project Tree in English with four top-level groups, nested folders, and fictional local and ChatGPT projects](docs/preview-en.png)

An independent community plugin for **Codex Desktop on macOS and Windows**. The plugin shows projects in an expandable folder tree. On request, Codex can also organize its own sidebar into sections by group or folder path.

## Install

Use a recent Codex desktop app, a Codex CLI with `codex plugin` support, and Git. The launcher looks for the Codex Node runtime and common local installations. If it can’t find a compatible runtime, install [Node.js 22 or newer](https://nodejs.org/) and reopen Codex. No npm install is required.

Run the same two commands in **Terminal on Mac** or **PowerShell on Windows**.

```sh
codex plugin marketplace add prophet-asd/codex-project-tree
codex plugin add project-tree@project-tree-local
```

Finish any running work, quit Codex completely, then reopen it. In a **local chat**, ask **“Refresh Project Tree and open it.”** Once set up, open **Project Tree** from the sidebar or ask **“Open Project Tree.”**

<details>
<summary>Install from a ZIP or use the browser view</summary>

Download the **macOS and Windows ZIP** from [Releases](https://github.com/prophet-asd/codex-project-tree/releases/latest). Extract the whole archive to a permanent folder. Keep the hidden `.agents` directory. From the folder containing `.agents` and `plugins`, run these two commands for a local installation.

```sh
codex plugin marketplace add .
codex plugin add project-tree@project-tree-local
```

For the browser view, open **Open Project Tree.command** on macOS or **Open Project Tree.cmd** on Windows. It shares the desktop plugin’s local data. Keep the temporary loopback URL private. After about 30 minutes of inactivity, use the launcher to start a new session.

On macOS, run `./Open\ Project\ Tree.command --check` from this folder to check the launcher without opening a window. If an archive utility dropped the executable bits, restore them before local installation with `chmod +x plugins/project-tree/server/start ./*.command`. The GitHub installation uses the recorded permissions.

</details>

## What you can do

| Task | How |
| --- | --- |
| Browse the tree | Expand folders in the left panel to see their projects. Click a project name to open it or drag it into a different folder. The monitor icon toggles project names. |
| Resize the tree | Drag the divider or focus it and use the arrow keys. Double-click or press Enter to reset. On a small screen use **Tree** in the toolbar. |
| Create folders | Click **New folder**, type a name and press Enter. Click **+** on a folder to make a subfolder. Enter `Studio/Design/Icons` to create three levels at once. |
| Move a project | Click **Move** on its row, then search for and select the destination. You can also drag a project or a whole folder into the tree. |
| Sort several projects | Select projects and click **New folder & move**. One undo restores the previous grouping. Or open the destination and click **Move projects here**. Search by name, folder or path. Selections survive changes to the search. |
| Create a local project | Click **New project**, type a name and press Enter. You can change the save location or group and ask Codex to start a new chat. |
| Add an existing project | Choose **New project → Existing folder**, then browse or paste the path. |
| Find a project | Press **⌘K** on Mac or **Ctrl+K** on Windows to search names, aliases, folders and paths. Star frequent projects. |
| Resume work | **Resume** opens the local chat recorded at the last refresh. **New chat** uses a project directory. **Open** opens a ChatGPT project in your browser. |
| Undo or redo | Use **⌘Z** and **⇧⌘Z** on Mac, or **Ctrl+Z** and **Ctrl+Y** on Windows. The local index retains up to 40 edits. |
| Change language | Use **Language** at the bottom of the folder panel. **Automatic** follows the host or browser. Choose **English** or **简体中文** to override it. Project names stay unchanged. |

**New folder** creates a virtual group. Only **Blank project** creates an empty directory on disk. The default parent is `%USERPROFILE%\Documents\Codex\Projects` on Windows or `~/Projects` on Mac. Existing directories stay intact. Undo removes the shortcut and leaves the directory and files on disk.

## Refresh and sidebar sync

**“Refresh Project Tree”** imports the current catalog using Codex desktop tools. New projects start in **Unfiled**. Existing groups, stars and aliases survive a refresh. Local and ChatGPT projects with the same name stay separate. New and manually linked directories start as shortcuts. When Codex recognizes the same path as a local project, refresh to merge the entries and keep the existing group.

**“Show subgroups under each main group in the sidebar”** places sections in tree order. For example, **Studio** comes first, followed by **├─ Design** and **└─ Research**. Branch marks show how separate native sections relate. Expand and collapse a whole group in the plugin.

You can also ask for full paths like **Studio / Design**, or for top-level sections only. **“Sync Project Tree to the sidebar”** preserves your existing layout on later syncs. Codex saves a local copy of the previous arrangement first. It leaves pins and unfiled items in place. Shortcuts and projects without a separate native entry stay in the plugin.

Dragging or refreshing changes the local tree only. To restore the previous sidebar arrangement, ask Codex to restore it from the saved sidebar snapshot. **Undo** inside the plugin is for the local tree.

## Privacy and recovery

- The default data directory is `~/Library/Application Support/Codex Project Tree` on macOS and `%USERPROFILE%\Documents\Codex\ProjectTreeData` on Windows. Backups may contain names, paths and project or chat IDs. Keep them out of shared repositories and issue reports.
- Mac shortcuts accept paths like `~/Projects/Studio` and `/Volumes/Work/Design`. A backup preserves the original paths. After moving to a different computer, refresh your projects and add shortcuts for any relocated folders.
- Desktop refresh and sidebar sync use Codex tools and pass relevant project metadata through your Codex session. The plugin does not store chat text or send analytics. Opening ChatGPT uses your signed-in browser.
- **Backups & help → Export JSON backup** saves folders, aliases, stars and project links. Restoring a backup sends projects missing from it to **Unfiled**. Use **Undo** to reverse a restore.
- If the list is empty, ask Codex to refresh it in a local chat. If the desktop tools are unavailable, **New project → Existing folder** can still link a local directory. If a sidebar entry is missing, restart Codex or ask **“Open Project Tree in my browser.”**

- If the sidebar page stays blank or displays **Unknown resource** after an update, close the old view and open **Project Tree** from the sidebar. If a connection warning appears, select **Retry**. An older Codex session may still need a full quit and relaunch after other work finishes. The local browser launcher uses the same data in the meantime. Keep your data directory intact.

## Update or remove

For the GitHub installation, run the following commands and restart Codex. For a local installation, replace the extracted program files and run the second command.

```sh
codex plugin marketplace upgrade project-tree-local
codex plugin add project-tree@project-tree-local
```

To uninstall, run `codex plugin remove project-tree@project-tree-local` followed by `codex plugin marketplace remove project-tree-local`. Your separate data directory and any sidebar groups you created remain available.

## Development

Run `node --test tests/project-tree.test.mjs` with Node.js 22+ from the repository root. The tests use temporary data and built-in Node modules. The desktop app runs a local stdio MCP server. The browser fallback binds to loopback only.

With Playwright and Chromium installed, run `node --test tests/ui.test.mjs` to check label visibility at several viewport widths, multi-selection, moving and creating projects. Windows uses Edge by default. Set `PROJECT_TREE_BROWSER` to select another browser channel.

## License

Project Tree is released under the [MIT License](LICENSE). The bundled MCP Apps SDK retains its [upstream terms](THIRD_PARTY.md). Project Tree is maintained independently of OpenAI.
