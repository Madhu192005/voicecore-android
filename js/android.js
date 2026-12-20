import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { AGENT_ID } from './config.js';

export function installAndroidControls(pauseAudio, mayConfigure) {
  const settings = document.createElement('details');
  settings.className = 'surface';
  settings.innerHTML = '<summary>Agent settings</summary><form><label>Public ElevenLabs agent ID <input maxlength="126" pattern="agent_[A-Za-z0-9]{1,120}" autocomplete="off" placeholder="agent_…"></label> <button class="button button-outline">Save</button><p class="microcopy" role="status">Leave blank for Local Demo. Use a public ID only.</p></form>';
  document.querySelector('.mode-switch').after(settings);
  const field = settings.querySelector('input');
  field.value = AGENT_ID;
  settings.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const status = settings.querySelector('[role=status]');
    if (!mayConfigure()) { status.textContent = 'End the session before changing settings.'; return; }
    try {
      localStorage.setItem('voicecore.android.agent', field.value.trim());
      location.reload();
    } catch { status.textContent = 'Unable to save the ID on this device.'; }
  });
  document.querySelector('#export-current').textContent = 'Share transcript';
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && new URL(link.href).origin === 'https://support.microsoft.com') {
      event.preventDefault();
      void Browser.open({ url: link.href }).catch(() => window.open(link.href, '_system'));
    }
  });
  void App.addListener('appStateChange', ({ isActive }) => { if (!isActive) pauseAudio(); });
}
