// Tech Rescue — User Profile Management
const TRProfile = (() => {
  const DEFAULTS = {
    fullName: '',
    displayName: 'Lead Instructor',
    title: 'Mobile Chip-Level Repair Trainer',
    phone: '',
    email: '',
    bio: 'Teaching mobile phone charging, PMIC boot sequences, RF switching, and serial protocols.',
    additionalInfo: '',
    photoDataUrl: '',
    publicConsent: false
  };

  let draft = null;
  let isEditing = false;

  async function load() {
    const saved = await TRDB.getKV('profile', null);
    return { ...DEFAULTS, ...(saved || {}) };
  }

  async function save(data) {
    const clean = { ...DEFAULTS, ...data };
    await TRDB.setKV('profile', clean);
    await TRActivity.log('Profile Updated', clean.displayName || clean.fullName || 'Profile saved', 'profile', true);
    TRActivity.notify('Changes Saved — Profile stored locally.', 'success');
    return clean;
  }

  async function reset() {
    await TRDB.setKV('profile', { ...DEFAULTS });
    await TRActivity.log('Profile Reset', 'Restored default profile fields', 'profile', true);
    TRActivity.notify('Settings Restored — Profile reset.', 'info');
    return { ...DEFAULTS };
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  async function renderView(container) {
    const profile = await load();
    if (!draft) draft = { ...profile };

    const avatarHtml = draft.photoDataUrl
      ? `<img src="${draft.photoDataUrl}" alt="Profile Photo" class="profile-avatar-img" />`
      : `<div class="profile-avatar-placeholder">${escapeHtml((draft.displayName || 'TR').slice(0, 2).toUpperCase())}</div>`;

    container.innerHTML = `
      <div class="page-head">
        <div>
          <h1>User Profile</h1>
          <p class="page-sub">Manage your instructor profile. Stored locally in IndexedDB — never published to GitHub automatically.</p>
        </div>
        <div class="btn-row">
          ${!isEditing
            ? `<button type="button" class="btn-pill btn-tv" id="profEditBtn">Edit Profile</button>`
            : `<button type="button" class="btn-pill btn-tv" id="profSaveBtn">Save Changes</button>
               <button type="button" class="btn-pill btn-secondary" id="profCancelBtn">Cancel</button>`
          }
          <button type="button" class="btn-pill btn-secondary" id="profResetBtn">Reset Profile</button>
        </div>
      </div>

      <div class="privacy-banner">
        <strong>Privacy Notice:</strong> Profile details and photos are stored <strong>locally in IndexedDB</strong> on this device. They are excluded from GitHub exports unless you explicitly opt in during Backup/Export.
      </div>

      <div class="card-panel profile-grid">
        <div class="profile-photo-col">
          ${avatarHtml}
          <div class="btn-row" style="justify-content:center;margin-top:10px">
            <label class="btn-pill btn-secondary" style="cursor:pointer">
              ${draft.photoDataUrl ? 'Change Photo' : 'Upload Photo'}
              <input type="file" id="profPhotoInput" accept="image/png,image/jpeg,image/webp,image/gif" hidden />
            </label>
            ${draft.photoDataUrl ? `<button type="button" class="btn-pill btn-secondary" id="profRemovePhotoBtn">Remove</button>` : ''}
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label>Full Name</label>
            <input type="text" id="pFullName" value="${escapeHtml(draft.fullName)}" ${!isEditing ? 'disabled' : ''} placeholder="e.g. Rajesh Kumar" />
          </div>
          <div class="form-field">
            <label>Display Name</label>
            <input type="text" id="pDisplayName" value="${escapeHtml(draft.displayName)}" ${!isEditing ? 'disabled' : ''} />
          </div>
          <div class="form-field">
            <label>Professional Title</label>
            <input type="text" id="pTitle" value="${escapeHtml(draft.title)}" ${!isEditing ? 'disabled' : ''} />
          </div>
          <div class="form-field">
            <label>Phone Number</label>
            <input type="tel" id="pPhone" value="${escapeHtml(draft.phone)}" ${!isEditing ? 'disabled' : ''} placeholder="+91 ..." />
          </div>
          <div class="form-field full">
            <label>Email Address</label>
            <input type="email" id="pEmail" value="${escapeHtml(draft.email)}" ${!isEditing ? 'disabled' : ''} placeholder="instructor@example.com" />
          </div>
          <div class="form-field full">
            <label>Personal Description / Bio</label>
            <textarea id="pBio" rows="3" ${!isEditing ? 'disabled' : ''}>${escapeHtml(draft.bio)}</textarea>
          </div>
          <div class="form-field full">
            <label>Additional Information (Lab, Certifications, Notes)</label>
            <textarea id="pExtra" rows="2" ${!isEditing ? 'disabled' : ''}>${escapeHtml(draft.additionalInfo)}</textarea>
          </div>
          <div class="form-field full">
            <label class="checkbox-label">
              <input type="checkbox" id="pConsent" ${draft.publicConsent ? 'checked' : ''} ${!isEditing ? 'disabled' : ''} />
              Allow including profile info in manual Backup / Export bundles (still never auto-pushed to GitHub)
            </label>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#profEditBtn')?.addEventListener('click', () => {
      isEditing = true;
      renderView(container);
    });

    container.querySelector('#profCancelBtn')?.addEventListener('click', async () => {
      draft = await load();
      isEditing = false;
      renderView(container);
    });

    container.querySelector('#profSaveBtn')?.addEventListener('click', async () => {
      draft.fullName = container.querySelector('#pFullName').value.trim();
      draft.displayName = container.querySelector('#pDisplayName').value.trim() || 'Instructor';
      draft.title = container.querySelector('#pTitle').value.trim();
      draft.phone = container.querySelector('#pPhone').value.trim();
      draft.email = container.querySelector('#pEmail').value.trim();
      draft.bio = container.querySelector('#pBio').value.trim();
      draft.additionalInfo = container.querySelector('#pExtra').value.trim();
      draft.publicConsent = container.querySelector('#pConsent').checked;
      await save(draft);
      isEditing = false;
      renderView(container);
    });

    container.querySelector('#profResetBtn')?.addEventListener('click', async () => {
      if (!confirm('Reset your profile information to defaults?')) return;
      draft = await reset();
      isEditing = false;
      renderView(container);
    });

    container.querySelector('#profPhotoInput')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        TRActivity.notify('Please select an image under 2 MB.', 'warn');
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        draft.photoDataUrl = reader.result;
        if (!isEditing) await save(draft);
        renderView(container);
      };
      reader.readAsDataURL(file);
    });

    container.querySelector('#profRemovePhotoBtn')?.addEventListener('click', async () => {
      draft.photoDataUrl = '';
      if (!isEditing) await save(draft);
      renderView(container);
    });
  }

  return { load, save, reset, renderView };
})();
