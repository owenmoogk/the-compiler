import { API_ORIGINS } from './config';

export type Tab = { url: string; title?: string };

/**
 * The tab the button was clicked in (activeTab grants its URL). The dev build
 * also takes ?url= so popup.html can be opened as a page for testing.
 */
export async function currentTab(): Promise<Tab | undefined> {
  if (import.meta.env.MODE === 'development') {
    const url = new URLSearchParams(window.location.search).get('url');
    if (url) return { url };
  }
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab.url ? { url: tab.url, title: tab.title } : undefined;
}

/** Firefox lets people turn off an MV3 extension's host access. */
export async function hasApiAccess() {
  return browser.permissions.contains({ origins: API_ORIGINS });
}

/** Must be called straight from a click. */
export async function requestApiAccess() {
  return browser.permissions.request({ origins: API_ORIGINS });
}

export async function openTab(url: string) {
  await browser.tabs.create({ url });
  window.close();
}
