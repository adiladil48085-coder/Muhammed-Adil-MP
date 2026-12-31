// Tech Rescue — Optional GitHub Repository Sync Metadata (Safe Architecture)
const TRGitHubSync = (() => {
  async function loadConfig() {
    return (await TRDB.getKV('githubSync', null)) || {
      owner: '',
      repo: '',
      branch: 'main',
      publishProfile: false,
      publishNotes: false
    };
  }

  async function saveConfig(cfg) {
    await TRDB.setKV('githubSync', cfg);
    await TRActivity.log('GitHub Sync Config Saved', `${cfg.owner}/${cfg.repo} (${cfg.branch})`, 'github', false);
    TRActivity.notify('GitHub repository settings saved locally.', 'success');
  }

  async function renderCard(container) {
    if (!container) return;
    const cfg = await loadConfig();
    container.innerHTML = `
      <div class="card-panel">
        <h2 style="font-size:15px;margin-bottom:6px">Method B — Optional GitHub Repository Sync (Metadata Only)</h2>
        <p class="page-sub" style="margin-bottom:12px">
          Direct browser-to-GitHub commits require a GitHub App or backend/serverless OAuth proxy. Personal Access Tokens are intentionally not supported in client storage.
        </p>
        <div class="form-grid">
          <div class="form-field">
            <label>GitHub Owner / Org</label>
            <input type="text" id="ghOwner" value="${cfg.owner || ''}" placeholder="e.g. tech-rescue-lab" />
          </div>
          <div class="form-field">
            <label>Repository Name</label>
            <input type="text" id="ghRepo" value="${cfg.repo || ''}" placeholder="e.g. tech-rescue-dashboard" />
          </div>
          <div class="form-field">
            <label>Branch</label>
            <input type="text" id="ghBranch" value="${cfg.branch || 'main'}" />
          </div>
          <div class="form-field" style="justify-content:flex-end">
            <button type="button" class="btn-pill btn-secondary" id="ghSaveBtn">Save Repo Target</button>
          </div>
        </div>
      </div>
    `;
    container.querySelector('#ghSaveBtn').onclick = () => saveConfig({
      owner: container.querySelector('#ghOwner').value.trim(),
      repo: container.querySelector('#ghRepo').value.trim(),
      branch: container.querySelector('#ghBranch').value.trim() || 'main',
      publishProfile: false,
      publishNotes: false
    });
  }

  return { loadConfig, saveConfig, renderCard };
})();
