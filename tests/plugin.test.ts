import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import BasesNoteTemplatesPlugin, { composeNote, readBaseData } from '../src/main';
import { SetupModal } from '../src/modals';
import { DEFAULT_SETTINGS, describeBase, effectiveFor, extraFromRows, normalizeSettings, renamePath, renameTouches, usesNew, type Settings } from '../src/config';
import { newButtonProps, planNewNote, type VarContext } from '../src/template';
import { PRO_UI, SPONSORS, bindPro, isPro, onProChange, resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => resetPro());

/** A stand-in for the SponsorsManager: only isPro and onChange, which the facade uses. */
function fakeManager(start: boolean) {
	let pro = start;
	const fns = new Set<() => void>();
	return {
		isPro: () => pro,
		onChange: (fn: () => void) => {
			fns.add(fn);
			return () => fns.delete(fn);
		},
		set(v: boolean) {
			pro = v;
			for (const fn of fns) fn();
		},
	};
}

const setup = (extra: Partial<Settings['bases'][string]> = {}): Settings =>
	normalizeSettings({ bases: { 'Tasks.base': { templates: ['T/a.md', 'T/b.md'], views: { Apollo: 'T/apollo.md' }, folder: 'Tasks', pattern: '{{date}}', ...extra } } });

describe('settings', () => {
	it('loads with default settings against an in-memory vault', async () => {
		const app = App.createConfigured__({ files: { 'notes/a.md': '# Hello world' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		await plugin.loadSettings();
		expect(plugin.settings).toEqual(DEFAULT_SETTINGS);
		expect(isPro()).toBe(false);
	});

	it('repairs bad saved data', () => {
		expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(normalizeSettings({ hookNew: 'x', dateFormat: 5, bases: { 'a.md': {}, 'b.base': { templates: ['x.md', 'x.md', 3, ' '], folder: '/F/', onNew: 'no' } } })).toEqual({
			...DEFAULT_SETTINGS,
			bases: { 'b.base': { templates: ['x.md'], folder: 'F', pattern: '', onNew: true, extraProps: {}, views: {} } },
		});
	});

	it('free uses only the first base template and reports the Pro parts as locked', () => {
		const eff = effectiveFor(setup(), 'Tasks.base', 'Apollo', false);
		expect(eff).toEqual({ templates: ['T/a.md'], folder: 'Tasks', pattern: '{{date}}', onNew: true, extraProps: {}, locked: ['view template', 'more than one template'] });
	});

	it('Pro puts the view template first, then every base template', () => {
		expect(effectiveFor(setup(), 'Tasks.base', 'Apollo', true)?.templates).toEqual(['T/apollo.md', 'T/a.md', 'T/b.md']);
		expect(effectiveFor(setup(), 'Tasks.base', 'Other', true)?.templates).toEqual(['T/a.md', 'T/b.md']);
	});

	it('has no setup for other bases, and the main switch turns the New button off', () => {
		expect(effectiveFor(setup(), 'Other.base', '', true)).toBeNull();
		expect(effectiveFor({ ...setup(), hookNew: false }, 'Tasks.base', '', true)?.onNew).toBe(false);
	});

	it('follows renames of the base and of templates', () => {
		const s = renamePath(renamePath(setup(), 'Tasks.base', 'Work/Tasks.base'), 'T/apollo.md', 'T/moon.md');
		expect(Object.keys(s.bases)).toEqual(['Work/Tasks.base']);
		expect(s.bases['Work/Tasks.base']?.views).toEqual({ Apollo: 'T/moon.md' });
	});

	it('moves the folder setting with a renamed folder', () => {
		const s = renamePath(normalizeSettings({ bases: { 'A.base': { folder: 'Tasks' }, 'B.base': { folder: 'Tasks/Open' }, 'C.base': { folder: 'Tasks2' } } }), 'Tasks', 'Work/Tasks');
		expect([s.bases['A.base']?.folder, s.bases['B.base']?.folder, s.bases['C.base']?.folder]).toEqual(['Work/Tasks', 'Work/Tasks/Open', 'Tasks2']);
		expect(renameTouches(setup(), 'Tasks')).toBe(true);
		expect(renameTouches(setup(), 'Other')).toBe(false);
	});

	it('keeps a pending New note when the user renames it before the plugin applies the template', async () => {
		const app = App.createConfigured__({ files: { 'Tasks/My task.md': '' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		const file = app.vault.getFileByPath('Tasks/My task.md');
		const inner = plugin as unknown as { pending: Map<string, unknown>; onRename: (f: unknown, old: string) => Promise<void> };
		inner.pending.set('Tasks/Untitled.md', { timer: 0 });
		await inner.onRename(file, 'Tasks/Untitled.md');
		expect([...inner.pending.keys()]).toEqual(['Tasks/My task.md']);
	});

	it('describes a setup in one line', () => {
		expect(describeBase(setup().bases['Tasks.base']!)).toBe('Template: T/a.md, T/b.md. View templates: Apollo -> T/apollo.md. Folder: Tasks. Name: {{date}}.');
	});
});

describe('base file and note text', () => {
	it('reads filters, view names, view filters and columns', () => {
		const data = readBaseData('filters:\n  and:\n    - status == "todo"\nviews:\n  - type: table\n    name: Open\n    order:\n      - file.name\n      - due\n  - type: cards\n');
		expect(data.filters).toEqual({ and: ['status == "todo"'] });
		expect(data.views).toEqual([
			{ name: 'Open', filters: undefined, order: ['file.name', 'due'] },
			{ name: 'View 2', filters: undefined, order: [] },
		]);
	});

	it('survives broken YAML', () => {
		expect(readBaseData('views: [').views).toEqual([]);
		expect(readBaseData('just text').views).toEqual([]);
	});

	it('writes no frontmatter block when there are no properties', () => {
		expect(composeNote({}, 'Body')).toBe('Body');
		expect(composeNote({ status: 'todo' }, 'Body')).toMatch(/^---\nstatus: todo\n---\nBody$/);
	});

	it('names extra properties in the setup line', () => {
		expect(describeBase(setup({ extraProps: { source: 'inbox' } }).bases['Tasks.base']!)).toBe('Template: T/a.md, T/b.md. View templates: Apollo -> T/apollo.md. Extra properties: source. Folder: Tasks. Name: {{date}}.');
	});
});

describe('extra properties', () => {
	const vars: VarContext = { title: 'Note', now: new Date('2026-10-12T09:30:00'), dateFormat: 'YYYY-MM-DD', timeFormat: 'HH:mm', base: 'Tasks', view: 'All', template: 'Task', props: {} };

	it('the New button renders extras, keeps template values over them and fills blank columns', () => {
		const out = newButtonProps({ status: '', project: '[[Apollo]]' }, { status: 'draft' }, { status: 'from-extra', created: '{{date}}', where: '{{base}}', project: 'x' }, vars);
		expect(out).toEqual({ status: 'draft', created: '2026-10-12', where: 'Tasks', project: '[[Apollo]]' });
	});

	it('the command keeps a filter value over an extra with the same name', () => {
		const plan = planNewNote({ baseFilters: { and: ['status == "todo"'] }, now: '2026-10-12T09:30:00', extraProps: { status: 'from-extra', source: 'inbox' } });
		expect(plan.properties).toEqual({ status: 'todo', source: 'inbox' });
	});

	it('the New button adds extras when there is no template', () => {
		expect(newButtonProps({}, {}, { source: 'inbox' }, vars)).toEqual({ source: 'inbox' });
		expect(newButtonProps({}, {}, { stamp: '{{time}} {{view}} {{template}}' }, vars)).toEqual({ stamp: '09:30 All Task' });
	});

	it('the New button is used for a setup with only extra properties', () => {
		const eff = effectiveFor(normalizeSettings({ bases: { 'Tasks.base': { extraProps: { source: 'inbox' } } } }), 'Tasks.base', 'All', false);
		expect(eff && usesNew(eff)).toBe(true);
		const none = effectiveFor(normalizeSettings({ bases: { 'Tasks.base': {} } }), 'Tasks.base', 'All', false);
		expect(none && usesNew(none)).toBe(false);
	});

	it('setup rows give trimmed names, skip empty names and keep the last of two equal names', () => {
		expect(extraFromRows([{ name: ' source ', value: 'inbox' }, { name: '', value: 'lost' }, { name: 'status', value: 'a' }, { name: 'status', value: 'b' }])).toEqual({ source: 'inbox', status: 'b' });
	});
});

describe('pro facade', () => {
	it('is off with no manager', () => {
		expect(isPro()).toBe(false);
	});

	it('follows the GitHub Sponsors manager and tells listeners on each change', () => {
		const m = fakeManager(false);
		bindPro(m as never);
		const cb = vi.fn();
		const off = onProChange(cb);
		m.set(true);
		expect(isPro()).toBe(true);
		expect(cb).toHaveBeenCalledTimes(1);
		off();
		m.set(false);
		expect(isPro()).toBe(false);
		expect(cb).toHaveBeenCalledTimes(1);
	});

	it('uses the shared sponsor values and names every Pro feature', () => {
		expect(SPONSORS).toMatchObject({ clientId: 'Ov23lic5UPGPZqhBlBGg', sponsorLogin: 'theluckystrike', minMonthlyUsd: 5, oneTimeUsd: 15, scope: 'read:user' });
		for (const w of ['more than one template', 'picker', 'each view', 'Templater', 'Duplicate']) expect(PRO_UI.proSummary).toContain(w);
	});
});

describe('setup modal accessibility and keyboard save', () => {
	it('labels extra property inputs and saves with Mod+Enter', () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': '', 'Templates/Task.md': '# Task' } });
		const file = app.vault.getFileByPath('Tasks.base')!;
		const onSave = vi.fn();
		const modal = new SetupModal(app as never, {
			ctx: { file: file as never, view: 'All' },
			cfg: { templates: ['Templates/Task.md'], views: {}, folder: '', pattern: '', onNew: true, extraProps: { source: 'inbox' } },
			views: ['All'],
			pro: true,
			onSave,
		});
		const registerSpy = vi.spyOn(modal.scope, 'register');
		modal.onOpen();
		expect(modal.contentEl.querySelector('input[aria-label="Extra property 1 name"]')).not.toBeNull();
		expect(modal.contentEl.querySelector('input[aria-label="Extra property 1 value"]')).not.toBeNull();
		expect(modal.contentEl.querySelector('[aria-label="Remove extra property 1"]')).not.toBeNull();
		const modEnter = registerSpy.mock.calls.find(([mods, key]) => Array.isArray(mods) && mods.includes('Mod') && key === 'Enter');
		expect(modEnter).toBeDefined();
		const handler = modEnter?.[2] as (evt: KeyboardEvent) => unknown;
		const preventDefault = vi.fn();
		handler({ preventDefault } as unknown as KeyboardEvent);
		expect(preventDefault).toHaveBeenCalledTimes(1);
		expect(onSave).toHaveBeenCalledTimes(1);
	});

	it('blocks saving when a template path is missing, announces status inline, and marks invalid inputs', () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': '' } });
		const file = app.vault.getFileByPath('Tasks.base')!;
		const onSave = vi.fn();
		const modal = new SetupModal(app as never, {
			ctx: { file: file as never, view: 'All' },
			cfg: { templates: ['Missing.md'], views: { All: 'Missing.md' }, folder: '', pattern: '', onNew: true, extraProps: {} },
			views: ['All', 'Done'],
			pro: true,
			onSave,
		});
		const registerSpy = vi.spyOn(modal.scope, 'register');
		modal.onOpen();
		const statusEl = modal.contentEl.querySelector('.bnt-setup-status');
		expect(statusEl?.getAttribute('role')).toBe('status');
		expect(statusEl?.getAttribute('aria-live')).toBe('polite');

		const modEnter = registerSpy.mock.calls.find(([mods, key]) => Array.isArray(mods) && mods.includes('Mod') && key === 'Enter');
		const handler = modEnter?.[2] as (evt: KeyboardEvent) => unknown;
		handler({ preventDefault: vi.fn() } as unknown as KeyboardEvent);
		expect(onSave).not.toHaveBeenCalled();
		expect(statusEl?.textContent).toBe('Not found: Missing.md');
		expect(statusEl?.classList.contains('is-error')).toBe(true);
		const invalidInputs = modal.contentEl.querySelectorAll('input[aria-invalid="true"]');
		expect(invalidInputs.length).toBe(2);

		// Editing the input clears inline validation state.
		const firstInput = invalidInputs[0] as HTMLInputElement;
		firstInput.value = '';
		firstInput.dispatchEvent(new Event('input'));
		expect(statusEl?.textContent).toBe('');
		expect(statusEl?.classList.contains('is-error')).toBe(false);
		expect(modal.contentEl.querySelectorAll('input[aria-invalid="true"]').length).toBe(0);
	});

	it('focuses newly added template and extra property inputs when adding rows', () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': '', 'Templates/Task.md': '# Task' } });
		const file = app.vault.getFileByPath('Tasks.base')!;
		const modal = new SetupModal(app as never, {
			ctx: { file: file as never, view: 'All' },
			cfg: { templates: ['Templates/Task.md'], views: {}, folder: '', pattern: '', onNew: true, extraProps: {} },
			views: ['All'],
			pro: true,
			onSave: vi.fn(),
		});
		document.body.appendChild(modal.contentEl);
		try {
			modal.onOpen();
			const addTemplateBtn = [...modal.contentEl.querySelectorAll('button')].find((b) => b.textContent === 'Add template');
			expect(addTemplateBtn).toBeDefined();
			addTemplateBtn?.click();
			const templateInputs = modal.contentEl.querySelectorAll<HTMLInputElement>('input[placeholder="Templates/Task.md"]');
			expect(templateInputs.length).toBe(2);
			expect(document.activeElement).toBe(templateInputs[1]);

			const addPropBtn = [...modal.contentEl.querySelectorAll('button')].find((b) => b.textContent === 'Add property');
			expect(addPropBtn).toBeDefined();
			addPropBtn?.click();
			const propNameInput = modal.contentEl.querySelector<HTMLInputElement>('input[aria-label="Extra property 1 name"]');
			expect(propNameInput).not.toBeNull();
			expect(document.activeElement).toBe(propNameInput);
		} finally {
			modal.contentEl.remove();
		}
	});
});

describe('defensive file-read guards', () => {
	it('returns null cleanly when reading a template fails', async () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': 'views:\n  - name: All\n', 'Templates/Task.md': '# Task' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		plugin.settings = normalizeSettings({ bases: { 'Tasks.base': { templates: ['Templates/Task.md'] } } });
		const baseFile = app.vault.getFileByPath('Tasks.base')!;
		vi.spyOn(app.vault, 'cachedRead').mockRejectedValueOnce(new Error('disk read failed'));
		const created = await plugin.newFromCommand({ file: baseFile as never, view: 'All' });
		expect(created).toBeNull();
	});

	it('falls back cleanly when reading the base file fails in newFromCommand', async () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': 'views:\n  - name: All\n' } });
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		const baseFile = app.vault.getFileByPath('Tasks.base')!;
		vi.spyOn(app.vault, 'cachedRead').mockRejectedValueOnce(new Error('base read failed'));
		const created = await plugin.newFromCommand({ file: baseFile as never, view: 'All' });
		expect(created).not.toBeNull();
		expect(created?.extension).toBe('md');
	});
});
