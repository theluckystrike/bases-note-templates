import { afterEach, describe, expect, it } from 'vitest';
import { Setting } from 'obsidian';
import { App } from 'obsidian-test-mocks/obsidian';
import {
	PRO_BRAT_CTA_TEXT,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_VALUE_ACTIVATE_NOTE,
	PRO_VALUE_COMPARE_CTA_TEXT,
	PRO_VALUE_CTA_TEXT,
	PRO_VALUE_HEADLINE,
} from '../src/license/github-obsidian';
import BasesNoteTemplatesPlugin from '../src/main';
import { BasesNoteTemplatesSettingTab } from '../src/settings';
import { bindPro, proGoUrl, resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => resetPro());

function fakePro(active: boolean) {
	return {
		isPro: () => active,
		hasToken: () => active,
		isChecking: () => false,
		getState: () => ({ status: active ? 'pro' : 'signed-out', lastAttemptAt: 0 }),
		onChange: () => () => undefined,
	};
}

describe('ProValueCard and Rank 11 Pro upgrades', () => {
	it('renders the Pro value card in settings when free and hides it when Pro', () => {
		const app = App.createConfigured__({ files: { 'a.md': '' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		const tab = new BasesNoteTemplatesSettingTab(app as never, plugin);
		const row = tab.getSettingDefinitions().find((item) => 'name' in item && item.name === 'Pro catalog value');
		expect(row).toBeDefined();
		if (!row || !('render' in row) || !row.render || !('visible' in row) || !row.visible) throw new Error('Missing Pro value card row');
		expect(row.visible()).toBe(true);
		const setting = new Setting(document.createElement('div'));
		row.render(setting, {} as never);
		expect(setting.settingEl.textContent).toContain(PRO_VALUE_HEADLINE);
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		const primary = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta-primary');
		expect(primary?.getAttribute('href')).toBe(PRO_SPONSOR_CHECKOUT_URL);
		expect(primary?.getAttribute('href')).toContain('tier_id=690565');
		expect(primary?.textContent).toBe(PRO_VALUE_CTA_TEXT);
		const link = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-cta');
		expect(link?.getAttribute('href')).toBe('https://notemods.com/pro/go?p=bases-note-templates&s=settings');
		expect(link?.textContent).toBe(PRO_VALUE_COMPARE_CTA_TEXT);
		expect(PRO_VALUE_COMPARE_CTA_TEXT).toContain('278+');
		const brat = setting.settingEl.querySelector<HTMLAnchorElement>('a.pf-pro-value-card-brat');
		expect(brat?.textContent).toBe(PRO_BRAT_CTA_TEXT);
		expect(PRO_BRAT_CTA_TEXT).toContain('141+');
		expect(setting.settingEl.querySelectorAll('ul.pf-pro-value-card-features li').length).toBe(3);
		expect(setting.settingEl.querySelector('p.pf-pro-value-card-activate')?.textContent).toBe(PRO_VALUE_ACTIVATE_NOTE);

		plugin.pro = fakePro(true) as never;
		expect(row.visible()).toBe(false);
	});

	it('gates setViewTemplate and runTemplaterOnNote when free and runs them when Pro', async () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': 'views:\n  - name: Board\n', 'Templates/Task.md': '# Task', 'Note.md': 'Hello' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		const baseFile = app.vault.getFileByPath('Tasks.base')!;
		const noteFile = app.vault.getFileByPath('Note.md')!;

		expect(proGoUrl('view-template')).toBe('https://notemods.com/pro/go?p=bases-note-templates&s=view-template');
		expect(await plugin.setViewTemplate({ file: baseFile as never, view: 'Board' }, 'Templates/Task.md')).toBe(false);
		expect(await plugin.runTemplaterOnNote(noteFile as never)).toBe(false);

		bindPro(fakePro(true) as never);
		expect(await plugin.setViewTemplate({ file: baseFile as never, view: 'Board' }, 'Templates/Task.md')).toBe(true);
		expect(plugin.settings.bases['Tasks.base']?.views.Board).toBe('Templates/Task.md');
		// Note has no Templater tags, so runTemplaterOnNote runs and reports skipped cleanly.
		expect(await plugin.runTemplaterOnNote(noteFile as never)).toBe(false);
	});
});
