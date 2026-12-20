// Account setup is owner-reported, never inferred from a tool call.
export const SOURCES = Object.freeze([
  {
    id: 'wifi', category: 'Wi-Fi', configured: true,
    title: 'Fix Wi-Fi connection issues in Windows',
    url: 'https://support.microsoft.com/en-us/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows',
    keywords: 'internet wireless network router नेटवर्क இணையம்',
  },
  {
    id: 'battery', category: 'Battery', configured: true,
    title: 'Battery saving tips for Windows',
    url: 'https://support.microsoft.com/en-us/windows/experience/power-battery/battery-saving-tips-for-windows',
    keywords: 'charging power drain चार्ज சார்ஜ்',
  },
  {
    id: 'performance', category: 'Performance', configured: true,
    title: 'Tips to improve PC performance in Windows',
    url: 'https://support.microsoft.com/en-us/windows/experience/performance-optimization/tips-to-improve-pc-performance-in-windows',
    keywords: 'slow speed lag memory धीमा மெதுவாக',
  },
  {
    id: 'bluetooth', category: 'Bluetooth', configured: false,
    title: 'Fix Bluetooth problems in Windows',
    url: 'https://support.microsoft.com/en-us/windows/hardware/bluetooth/fix-bluetooth-problems-in-windows',
    keywords: 'pairing earbuds headset',
  },
  {
    id: 'audio', category: 'Audio', configured: false,
    title: 'Fix sound or audio problems in Windows',
    url: 'https://support.microsoft.com/en-us/windows/hardware/audio/fix-sound-or-audio-problems-in-windows',
    keywords: 'volume speaker headphones mute आवाज़ சத்தம்',
  },
  {
    id: 'storage', category: 'Storage', configured: false,
    title: 'Free up drive space in Windows',
    url: 'https://support.microsoft.com/en-us/windows/experience/storage-filemanagement/free-up-drive-space-in-windows',
    keywords: 'disk full files cleanup जगह இடம்',
  },
  {
    id: 'windows-update', category: 'Windows Update', configured: false,
    title: 'Troubleshoot problems updating Windows',
    url: 'https://support.microsoft.com/en-us/windows/deployment/updates-lifecycle/troubleshoot-problems-updating-windows',
    keywords: 'patch install failed अपडेट புதுப்பிப்பு',
  },
].map(Object.freeze));

const byId = new Map(SOURCES.map(source => [source.id, source]));
export const getSource = id => byId.get(id);

// A tool call has no guaranteed response ID. Only accept suggestions between a
// user transcript and the next reply in that session, and consume them once.
export function createReferenceTurn() {
  let pending;
  function reset() { pending = null; }
  function begin() { pending = { ids: new Set(), rejected: false }; }
  function suggest(params) {
    if (!pending) return 'No open user turn. No reference added.';
    const valid = params && typeof params === 'object' && !Array.isArray(params)
      && Object.keys(params).length === 1 && Object.hasOwn(params, 'source_id')
      && getSource(params.source_id);
    if (!valid) {
      pending.rejected = true;
      return 'Unrecognized source. Use only an approved source_id.';
    }
    pending.ids.add(valid.id);
    return 'Suggestion accepted. This does not confirm retrieval.';
  }
  function take() {
    const result = { ids: [...(pending?.ids ?? [])], rejected: pending?.rejected ?? false };
    reset();
    return result;
  }
  return { begin, reset, suggest, take };
}
