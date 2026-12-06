import { describe, expect, it, vi } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import BasesNoteTemplatesPlugin from '../src/main';
import { SetupModal } from '../src/modals';
import { effectiveFor, normalizeSettings, usesNew } from '../src/config';
import { makeFolderPath, planNewNote, previewNotePath, type VarContext } from '../src/template';
import manifest from '../manifest.json';

const ctx: VarContext = {
	title: 'Sprint Review',
	now: new Date('2026-12-06T14:35:00'),
	dateFormat: 'YYYY-MM-DD',
	timeFormat: 'HH:mm',
	base: 'Tasks',
	view: 'Active',
	template: 'Task',
	props: {
		project: '[[Projects/Apollo|Apollo]]',
		area: 'Engineering',
		tags: ['work', 'q4'],
	},
};

describe('makeFolderPath', () => {
	it('keeps plain static folder paths intact and trims outer slashes', () => {
		expect(makeFolderPath('Tasks', ctx)).toBe('Tasks');
		expect(makeFolderPath('/Projects/Tasks/', ctx)).toBe('Projects/Tasks');
		expect(makeFolderPath('   ', ctx)).toBe('');
	});

	it('renders date, time, base, view, template, and property variables', () => {
		expect(makeFolderPath('Journal/{{date:YYYY/MM}}', ctx)).toBe('Journal/2026/12');
		expect(makeFolderPath('{{base}}/{{view}}/{{project}}', ctx)).toBe('Tasks/Active/Apollo');
		expect(makeFolderPath('{{area}}/{{template}}/{{date}}', ctx)).toBe('Engineering/Task/2026-12-06');
	});

	it('strips unresolved variables and drops empty segments', () => {
		expect(makeFolderPath('Projects/{{missing}}/Notes', ctx)).toBe('Projects/Notes');
		expect(makeFolderPath('{{missing}}', ctx)).toBe('');
	});

	it('sanitizes bad path characters and prevents dot traversal segments', () => {
		expect(makeFolderPath('../secret/./Tasks:2026?/*ok*', ctx)).toBe('secret/Tasks 2026/ok');
		expect(makeFolderPath('../../..', ctx)).toBe('');
	});

	it('preserves Unicode folder names', () => {
		expect(makeFolderPath('日本語/{{project}}/Café', ctx)).toBe('日本語/Apollo/Café');
	});
});

describe('previewNotePath', () => {
	it('combines rendered folder and file name into a preview path', () => {
		expect(previewNotePath('Tasks/{{date:YYYY/MM}}', '{{date}} {{base}}', ctx)).toBe('Tasks/2026/12/2026-12-06 Tasks.md');
		expect(previewNotePath('', '{{date}} {{template}}', ctx)).toBe('2026-12-06 Task.md');
		expect(previewNotePath('', '', ctx)).toBe('Untitled.md');
	});
});

describe('planNewNote with dynamic folder patterns', () => {
	it('renders variables in the configured folder using filter properties and date tokens', () => {
		const plan = planNewNote({
			baseFilters: { and: ['project == "[[Apollo]]"', 'file.inFolder("Fallback")'] },
			folder: 'Projects/{{project}}/{{date:YYYY/MM}}',
			pattern: '{{date}} {{project}}',
			now: '2026-12-06T09:15:00',
		});
		expect(plan.folder).toBe('Projects/Apollo/2026/12');
		expect(plan.name).toBe('2026-12-06 Apollo');
	});

	it('falls back to the filter folder when the dynamic folder resolves empty', () => {
		const plan = planNewNote({
			baseFilters: { and: ['file.inFolder("Inbox")'] },
			folder: '{{missing}}',
			now: '2026-12-06T09:15:00',
		});
		expect(plan.folder).toBe('Inbox');
	});
});

describe('usesNew with folder-only setups', () => {
	it('activates the New button hook when only a folder pattern is configured', () => {
		const eff = effectiveFor(normalizeSettings({ bases: { 'Tasks.base': { folder: 'Tasks/{{date:YYYY}}' } } }), 'Tasks.base', 'All', false);
		expect(eff && usesNew(eff)).toBe(true);
	});
});

describe('plugin integration with dynamic folders', () => {
	it('creates notes in a rendered dynamic folder via newFromCommand', async () => {
		const app = App.createConfigured__({
			files: {
				'Tasks.base': 'filters:\n  and:\n    - project == "[[Apollo]]"\nviews:\n  - name: All\n',
				'Templates/Task.md': '---\nstatus: todo\n---\n# {{title}}\n',
			},
		});
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		plugin.settings = normalizeSettings({
			bases: {
				'Tasks.base': {
					templates: ['Templates/Task.md'],
					folder: 'Projects/{{project}}/{{base}}',
					pattern: '{{project}} Task',
				},
			},
		});
		const baseFile = app.vault.getFileByPath('Tasks.base')!;
		const created = await plugin.newFromCommand({ file: baseFile as never, view: 'All' });
		expect(created).not.toBeNull();
		expect(created?.path).toBe('Projects/Apollo/Tasks/Apollo Task.md');
	});

	it('moves a New-button note into a rendered dynamic folder via applyToNew', async () => {
		const app = App.createConfigured__({
			files: {
				'Tasks.base': 'views:\n  - name: Open\n',
				'Untitled.md': '---\nproject: "[[Apollo]]"\n---\n',
			},
		});
		const plugin = new BasesNoteTemplatesPlugin(app as never, manifest as never);
		plugin.settings = normalizeSettings({
			bases: {
				'Tasks.base': {
					folder: 'Work/{{project}}/{{view}}',
					pattern: '{{project}} Note',
				},
			},
		});
		const baseFile = app.vault.getFileByPath('Tasks.base')!;
		const noteFile = app.vault.getFileByPath('Untitled.md')!;
		const eff = effectiveFor(plugin.settings, 'Tasks.base', 'Open', false)!;
		await plugin.applyToNew(noteFile as never, { file: baseFile as never, view: 'Open' }, eff);
		expect(app.vault.getFileByPath('Work/Apollo/Open/Apollo Note.md')).not.toBeNull();
	});
});

describe('SetupModal live path preview', () => {
	it('displays and updates the preview path as Folder and Name pattern change', () => {
		const app = App.createConfigured__({ files: { 'Tasks.base': '', 'Templates/Task.md': '# Task' } });
		const file = app.vault.getFileByPath('Tasks.base')!;
		const modal = new SetupModal(app as never, {
			ctx: { file: file as never, view: 'Active' },
			cfg: { templates: ['Templates/Task.md'], views: {}, folder: 'Tasks/{{date:YYYY}}', pattern: '{{date}} {{base}}', onNew: true, extraProps: {} },
			views: ['Active'],
			pro: false,
			dateFormat: 'YYYY-MM-DD',
			timeFormat: 'HH:mm',
			now: new Date('2026-12-06T10:00:00'),
			onSave: vi.fn(),
		});
		modal.onOpen();
		const previewEl = modal.contentEl.querySelector('.bnt-setup-preview');
		expect(previewEl?.textContent).toBe('Preview path: Tasks/2026/2026-12-06 Tasks.md');

		const folderInput = modal.contentEl.querySelector<HTMLInputElement>('input[placeholder="Projects/Tasks"]');
		expect(folderInput).not.toBeNull();
		folderInput!.value = 'Archive/{{base}}/{{view}}';
		folderInput!.dispatchEvent(new Event('input'));
		expect(previewEl?.textContent).toBe('Preview path: Archive/Tasks/Active/2026-12-06 Tasks.md');

		const patternInput = modal.contentEl.querySelector<HTMLInputElement>('input[placeholder="{{date}} {{project}}"]');
		expect(patternInput).not.toBeNull();
		patternInput!.value = '{{template}} {{date:YYYY-MM}}';
		patternInput!.dispatchEvent(new Event('input'));
		expect(previewEl?.textContent).toBe('Preview path: Archive/Tasks/Active/Task 2026-12.md');
	});
});
