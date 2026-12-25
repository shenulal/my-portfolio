// Language switch (English / Arabic). The choice is kept in the URL (?lang=ar) and in localStorage.
import strings from '../content/strings.json' with { type: 'json' };

const STORAGE_KEY = 'spb-lang';
const DEFAULT_LANG = 'en';
const RTL_LANGS = new Set(['ar']);

export const isSupported = (lang) => Object.hasOwn(strings, lang);

export const translate = (lang, key) => strings[lang]?.[key] ?? strings[DEFAULT_LANG][key] ?? '';

const readStored = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage can be blocked; the URL still carries the choice
  }
};

const store = (lang) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* same as above */
  }
};

export const resolveInitialLang = (search, stored) => {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (fromUrl && isSupported(fromUrl)) return fromUrl;
  if (stored && isSupported(stored)) return stored;
  return DEFAULT_LANG;
};

const syncUrl = (lang) => {
  const url = new URL(window.location.href);
  if (lang === DEFAULT_LANG) url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  window.history.replaceState(null, '', url);
};

const applyLang = (lang, toggle) => {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = RTL_LANGS.has(lang) ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = translate(lang, el.dataset.i18n);
    el.lang = lang; // translated text can sit inside a block of English-only content
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    el.setAttribute('aria-label', translate(lang, el.dataset.i18nAria));
  }
  if (toggle) {
    const next = lang === 'en' ? 'ar' : 'en';
    toggle.textContent = next === 'ar' ? 'عربي' : 'EN';
    toggle.lang = next;
    toggle.setAttribute('aria-label', next === 'ar' ? 'Switch language to Arabic' : 'Switch language to English');
  }
};

export const initI18n = () => {
  const toggle = document.querySelector('[data-lang-toggle]');
  let current = resolveInitialLang(window.location.search, readStored());
  if (current !== DEFAULT_LANG) applyLang(current, toggle);

  toggle?.addEventListener('click', () => {
    current = current === 'en' ? 'ar' : 'en';
    applyLang(current, toggle);
    store(current);
    syncUrl(current);
  });

  return { getLang: () => current };
};
