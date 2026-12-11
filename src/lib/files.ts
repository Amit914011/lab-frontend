// Open or download a PDF/image that comes from an authenticated API call (blob)
export async function openBlob(fetcher: () => Promise<Blob>, opts: { download?: boolean; filename?: string } = {}) {
  // Open the tab first (inside the click), otherwise popup blockers stop it
  const tab = opts.download ? null : window.open('', '_blank');
  try {
    const blob = await fetcher();
    const url = URL.createObjectURL(blob);
    if (opts.download) {
      const a = document.createElement('a');
      a.href = url;
      a.download = opts.filename || 'report.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else if (tab) {
      tab.location.href = url;
    } else {
      window.location.href = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}
