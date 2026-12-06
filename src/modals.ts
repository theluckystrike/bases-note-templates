import { AbstractInputSuggest, Modal, Notice, Setting, SuggestModal, TFile, TFolder, type App } from 'obsidian';
import { MAX_TEMPLATES, extraFromRows, type BaseConfig } from './config';
import type { BaseContext } from './main';
import { previewNotePath } from './template';

/** Suggests Markdown notes (templates) or folders while the user types a path. */
class PathSuggest extends AbstractInputSuggest<string> {
	constructor(
		app: App,
		private readonly input: HTMLInputElement,
		private readonly kind: 'note' | 'folder',
	) {
		super(app, input);
	}

	getSuggestions(query: string): string[] {
		const q = query.toLowerCase();
		const all = this.app.vault.getAllLoadedFiles();
		const paths = this.kind === 'note' ? all.filter((f): f is TFile => f instanceof TFile && f.extension === 'md').map((f) => f.path) : all.filter((f): f is TFolder => f instanceof TFolder && !f.isRoot()).map((f) => f.path);
		return paths.filter((p) => p.toLowerCase().includes(q)).slice(0, 50);
	}

	renderSuggestion(value: string, el: HTMLElement): void {
		el.setText(value);
	}

	selectSuggestion(value: string): void {
		this.setValue(value);
		this.input.dispatchEvent(new Event('input'));
		this.close();
	}
}

/** Pro: pick one of the base's templates for the new note. */
export class TemplatePickModal extends SuggestModal<string> {
	private chosen = false;

	constructor(
		app: App,
		private readonly templates: string[],
		private readonly done: (path: string | null) => void,
	) {
		super(app);
		this.setPlaceholder('Template for the new note');
	}

	getSuggestions(query: string): string[] {
		const q = query.toLowerCase();
		return this.templates.filter((t) => t.toLowerCase().includes(q));
	}

	renderSuggestion(path: string, el: HTMLElement): void {
		const name = path.replace(/^.*\//, '').replace(/\.md$/, '');
		el.createDiv({ text: name });
		el.createEl('small', { text: path, cls: 'bnt-muted' });
	}

	onChooseSuggestion(path: string): void {
		this.chosen = true;
		this.done(path);
	}

	onClose(): void {
		super.onClose();
		// onChooseSuggestion runs after onClose; wait one tick before reporting "nothing chosen".
		window.setTimeout(() => {
			if (!this.chosen) this.done(null);
		}, 0);
	}
}

export interface SetupOptions {
	ctx: BaseContext;
	cfg: BaseConfig;
	views: string[];
	pro: boolean;
	dateFormat?: string;
	timeFormat?: string;
	now?: Date;
	onSave: (cfg: BaseConfig | null) => void;
}

/** Template, folder, name pattern and New button choice for one base. Pro adds more templates and view templates. */
export class SetupModal extends Modal {
	private cfg: BaseConfig;
	/** Extra properties as editable rows: a name can change, and two new rows never share a key. */
	private extraRows: { name: string; value: string }[];
	private statusEl: HTMLElement | null = null;
	private previewEl: HTMLElement | null = null;
	private templateInputs: { getValue: () => string; inputEl: HTMLInputElement }[] = [];
	private extraNameInputs: HTMLInputElement[] = [];

	constructor(
		app: App,
		private readonly opts: SetupOptions,
	) {
		super(app);
		this.cfg = { ...opts.cfg, templates: [...opts.cfg.templates], views: { ...opts.cfg.views } };
		this.extraRows = Object.entries(opts.cfg.extraProps).map(([name, value]) => ({ name, value }));
	}

	onOpen(): void {
		this.modalEl.addClass('bnt-setup');
		this.setTitle(`Templates for ${this.opts.ctx.file.basename}`);
		this.scope.register(['Mod'], 'Enter', (evt) => {
			evt.preventDefault();
			this.save();
			return false;
		});
		this.render();
	}

	private pathSetting(
		el: HTMLElement,
		name: string,
		desc: string,
		value: string,
		kind: 'note' | 'folder',
		set: (v: string) => void,
		onInput?: (inputEl: HTMLInputElement) => void,
	): Setting {
		return new Setting(el)
			.setName(name)
			.setDesc(desc)
			.addText((text) => {
				text.setPlaceholder(kind === 'note' ? 'Templates/Task.md' : 'Projects/Tasks').setValue(value).onChange((v) => set(v.trim()));
				new PathSuggest(this.app, text.inputEl, kind);
				onInput?.(text.inputEl);
			});
	}

	private clearStatus(): void {
		if (this.statusEl) {
			this.statusEl.setText('');
			this.statusEl.removeClass('is-error');
		}
		for (const { inputEl } of this.templateInputs) inputEl.removeAttribute('aria-invalid');
	}

	private updatePreview(): void {
		if (!this.previewEl) return;
		const firstTemplate = (this.cfg.templates[0] ?? '').replace(/^.*\//, '').replace(/\.md$/, '');
		const example = previewNotePath(this.cfg.folder, this.cfg.pattern, {
			title: 'Untitled',
			now: this.opts.now ?? new Date(),
			dateFormat: this.opts.dateFormat || 'YYYY-MM-DD',
			timeFormat: this.opts.timeFormat || 'HH:mm',
			base: this.opts.ctx.file.basename,
			view: this.opts.ctx.view || this.opts.views[0] || '',
			template: firstTemplate,
			props: {},
		});
		this.previewEl.setText(`Preview path: ${example}`);
	}

	private render(focusTarget?: 'template' | 'extra'): void {
		const el = this.contentEl;
		el.empty();
		this.templateInputs = [];
		this.extraNameInputs = [];
		const { pro } = this.opts;
		const templates = this.cfg.templates.length ? this.cfg.templates : [''];
		templates.forEach((t, i) => {
			const s = this.pathSetting(
				el,
				i === 0 ? 'Template' : `Template ${i + 1}`,
				i === 0 ? 'Note whose properties and text start each new note. Empty = only the filter values.' : 'Pro. Offered in a list when you create a note.',
				t,
				'note',
				(v) => {
					this.cfg.templates[i] = v;
					this.clearStatus();
					this.updatePreview();
				},
				(inputEl) => {
					this.templateInputs.push({ getValue: () => this.cfg.templates[i] ?? '', inputEl });
				},
			);
			if (i > 0)
				s.addExtraButton((b) => {
					b.setIcon('trash')
						.setTooltip('Remove')
						.onClick(() => this.removeTemplate(i));
					b.extraSettingsEl.setAttribute('aria-label', `Remove template ${i + 1}`);
				});
		});
		new Setting(el).setDesc(pro ? 'More templates give a list to pick from.' : 'Pro: more than one template, with a list to pick from.').addButton((b) =>
			b
				.setButtonText('Add template')
				.setDisabled(!pro || templates.length >= MAX_TEMPLATES)
				.onClick(() => {
					this.cfg.templates = [...templates, ''];
					this.render('template');
				}),
		);
		this.renderViews(el);
		this.renderExtraProps(el);
		this.pathSetting(
			el,
			'Folder',
			'Where new notes go. Supports {{date}}, {{date:YYYY/MM}}, {{base}}, {{view}} and filter properties such as {{project}}. Empty = the folder in the filters (file.inFolder), else your default location for new notes.',
			this.cfg.folder,
			'folder',
			(v) => {
				this.cfg.folder = v;
				this.updatePreview();
			},
		);
		new Setting(el)
			.setName('Name pattern')
			.setDesc('File name for new notes. Use {{date}}, {{date:YYYY-MM-DD}}, {{time}}, {{base}}, {{view}}, {{template}} and any filter property, for example {{project}}. Empty = Untitled.')
			.addText((text) =>
				text
					.setPlaceholder('{{date}} {{project}}')
					.setValue(this.cfg.pattern)
					.onChange((v) => {
						this.cfg.pattern = v.trim();
						this.updatePreview();
					}),
			);
		this.previewEl = el.createDiv({ cls: 'bnt-setup-preview' });
		this.updatePreview();
		new Setting(el)
			.setName('Apply when you press new')
			.setDesc('When on, a note you make with the new button of this base gets the template and the name pattern too.')
			.addToggle((t) => t.setValue(this.cfg.onNew).onChange((v) => (this.cfg.onNew = v)));
		this.statusEl = el.createDiv({
			cls: 'bnt-setup-status',
			attr: { role: 'status', 'aria-live': 'polite' },
		});
		this.renderButtons(el);
		if (focusTarget === 'template') {
			const idx = Math.max(0, templates.length - 1);
			this.templateInputs[idx]?.inputEl.focus();
		} else if (focusTarget === 'extra') {
			this.extraNameInputs[this.extraNameInputs.length - 1]?.focus();
		}
	}

	private renderViews(el: HTMLElement): void {
		const { pro, views } = this.opts;
		if (views.length < 2) return;
		new Setting(el).setName('Templates for single views').setHeading().setDesc(pro ? 'A view template comes first in the list for that view.' : 'Pro: a template for each view.');
		for (const view of views) {
			this.pathSetting(
				el,
				view,
				'',
				this.cfg.views[view] ?? '',
				'note',
				(v) => {
					if (v) this.cfg.views[view] = v;
					else delete this.cfg.views[view];
					this.clearStatus();
				},
				(inputEl) => {
					this.templateInputs.push({ getValue: () => this.cfg.views[view] ?? '', inputEl });
				},
			).setDisabled(!pro);
		}
	}

	private renderExtraProps(el: HTMLElement): void {
		new Setting(el).setName('Extra properties').setHeading().setDesc('A property every new note of this base gets. A filter value or a template value with the same name wins over it.');
		this.extraRows.forEach((row, i) => {
			const s = new Setting(el);
			s.settingEl.addClass('bnt-extra');
			s.addText((text) => {
				text.setPlaceholder('Name')
					.setValue(row.name)
					.onChange((v) => (row.name = v));
				text.inputEl.setAttribute('aria-label', `Extra property ${i + 1} name`);
				this.extraNameInputs.push(text.inputEl);
			})
				.addText((text) => {
					text.setPlaceholder('Value')
						.setValue(row.value)
						.onChange((v) => (row.value = v));
					text.inputEl.setAttribute('aria-label', `Extra property ${i + 1} value`);
				})
				.addExtraButton((b) => {
					b.setIcon('trash')
						.setTooltip('Remove')
						.onClick(() => {
							this.extraRows.splice(i, 1);
							this.render();
						});
					b.extraSettingsEl.setAttribute('aria-label', `Remove extra property ${i + 1}`);
				});
		});
		new Setting(el).addButton((b) =>
			b
				.setButtonText('Add property')
				.setDisabled(this.extraRows.length >= MAX_TEMPLATES)
				.onClick(() => {
					this.extraRows.push({ name: '', value: '' });
					this.render('extra');
				}),
		);
	}

	private renderButtons(el: HTMLElement): void {
		new Setting(el)
			.addButton((b) =>
				b.setButtonText('Remove setup').onClick(() => {
					this.opts.onSave(null);
					this.close();
				}),
			)
			.addButton((b) =>
				b
					.setButtonText('Save')
					.setCta()
					.onClick(() => this.save()),
			);
	}

	private removeTemplate(i: number): void {
		this.cfg.templates.splice(i, 1);
		this.render();
	}

	private save(): void {
		const missing = [...new Set([...this.cfg.templates, ...Object.values(this.cfg.views)].filter((p) => p && !this.app.vault.getFileByPath(p)))];
		if (missing.length) {
			const missingSet = new Set(missing);
			let firstInvalid: HTMLInputElement | null = null;
			for (const { getValue, inputEl } of this.templateInputs) {
				const value = getValue().trim();
				if (value && missingSet.has(value)) {
					inputEl.setAttribute('aria-invalid', 'true');
					if (!firstInvalid) firstInvalid = inputEl;
				} else {
					inputEl.removeAttribute('aria-invalid');
				}
			}
			const message = `Not found: ${missing.join(', ')}`;
			if (this.statusEl) {
				this.statusEl.setText(message);
				this.statusEl.addClass('is-error');
			}
			firstInvalid?.focus();
			new Notice(message);
			return;
		}
		this.clearStatus();
		this.opts.onSave({ ...this.cfg, templates: this.cfg.templates.filter(Boolean), extraProps: extraFromRows(this.extraRows) });
		this.close();
	}
}
