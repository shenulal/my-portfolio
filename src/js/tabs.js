// Tabs (WAI-ARIA pattern, horizontal): left and right move between tabs, the selected tab's panel is the only one shown.
const KEY_STEPS = { ArrowRight: 1, ArrowLeft: -1 };

/** Index reached from `index` by a key, wrapping round; Home and End jump to the ends. */
export const nextTabIndex = (index, key, count, isRtl = false) => {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = KEY_STEPS[key];
  if (step === undefined) return index;
  return (index + (isRtl ? -step : step) + count) % count;
};

const initTabGroup = (group) => {
  const tabs = [...group.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  if (tabs.length === 0 || panels.some((panel) => !panel)) return;

  const select = (index, shouldFocus) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (shouldFocus) tabs[index].focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index, false));
    tab.addEventListener('keydown', (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return; // leave browser shortcuts such as Alt+Left alone
      const isRtl = getComputedStyle(tab).direction === 'rtl';
      const next = nextTabIndex(index, event.key, tabs.length, isRtl);
      if (next === index) return;
      event.preventDefault();
      select(next, true);
    });
  });
  group.classList.add('is-tabbed');
  select(0, false);
};

export const initTabs = () => {
  for (const group of document.querySelectorAll('[data-tabs]')) initTabGroup(group);
};
