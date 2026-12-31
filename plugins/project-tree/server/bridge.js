/* Runs in the MCP App iframe before app.js. No loopback server is needed. */
function installTreeBridge(App, version) {
  const host = new App({ name: 'project-tree', version }, {}, { autoResize: false });
  let first, resolveEntry;
  const incoming = new Promise((resolve) => {
    resolveEntry = resolve;
  });
  const unpack = (r) => r?._meta?.projectTree || r?.structuredContent?.projectTree;
  host.ontoolresult = (r) => {
    const result = unpack(r);
    if (result?.tree && !first) {
      first = result;
      resolveEntry(result);
    }
  };
  // The SDK closes its transport on a failed handshake. Let Retry create a
  // fresh one, sharing a single in-flight handshake across focus events.
  let connection;
  host.onclose = () => {
    connection = undefined;
  };
  const connect = () => {
    connection ??= host.connect(undefined, { timeout: 8000 }).catch((error) => {
      connection = undefined;
      throw error;
    });
    return connection;
  };
  const call = async (name, args = {}) => {
    await connect();
    const timeout = name === 'choose_project_folder' ? 125000 : name === 'get_tree' ? 8000 : 15000;
    const result = await host.callServerTool(
      { name, arguments: args },
      { timeout, resetTimeoutOnProgress: false }
    );
    const data = unpack(result);
    if (result.isError || data?.error) {
      throw Object.assign(new Error(data?.error || result.content?.[0]?.text || 'failed'), {
        code: data?.code,
        messageKey: data?.messageKey || 'failed',
      });
    }
    if (!data) throw problem('readTree');
    return data;
  };
  let started = false;
  window.treeHost = {
    locale: () => host.getHostContext?.()?.locale,
    async api(route, action, rev) {
      if (route === 'state') {
        if (!started) {
          await connect();
          started = true;
          const initial =
            first ||
            (await Promise.race([incoming, new Promise((resolve) => setTimeout(resolve, 350))]));
          if (initial?.tree) return initial;
        }
        return call('get_tree');
      }
      if (route === 'ping') return call('get_tree', { since: rev });
      if (route === 'view') return call('set_tree_view', action);
      if (route === 'choose') return call('choose_project_folder');
      if (route === 'project') return call('create_local_project', { ...action, rev });
      if (route === 'change') return call('edit_tree', { action, rev });
      throw problem('invalidAction');
    },
    async launch(projectId, mode, rootIndex, cloud) {
      await connect();
      if (cloud) {
        if (!/^g-p-[0-9a-f]{32}$/i.test(projectId)) throw problem('badCloudID');
        const result = await host.openLink({ url: 'https://chatgpt.com/g/' + projectId + '/project' });
        if (result?.isError) throw problem('browserFailed');
      } else return call('open_local_project', { projectId, mode, rootIndex });
    },
    async download(blob, filename) {
      if (!host.getHostCapabilities()?.downloadFile || typeof host.downloadFile !== 'function')
        return false;
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const result = await host.downloadFile({
        contents: [
          {
            type: 'resource',
            resource: {
              uri: 'file:///' + encodeURIComponent(filename),
              mimeType: 'application/json',
              blob: source.split(',')[1],
            },
          },
        ],
      });
      if (result?.isError) throw problem('downloadFailed');
      return true;
    },
  };
}
