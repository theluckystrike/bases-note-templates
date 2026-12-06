# Bases Note Templates

<a href="https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565&frequency=one-time&metadata_source=bases-note-templates"><img alt="Pro is 29 dollars once or 9 dollars a month on GitHub Sponsors" src="https://img.shields.io/badge/Pro-%2429%20once%20or%20%249%2Fmonth-ea4aaa?logo=githubsponsors&logoColor=white"></a>

Bases Note Templates makes the New button of a base start new notes from a template. You pick a template note for the base. When you press New, the new note gets the properties and the text of that template, plus the values of the base filters, in the right folder, with a file name from a pattern.

A base filtered by `status == "todo"` and `project == "[[Apollo]]"` then gives notes like `2026-10-10 Apollo.md`, with `status: todo`, `project: "[[Apollo]]"` and the headings of your task template already in place. You no longer make a note, delete it, and insert a template by hand.

One template for each base, the filter values, the folder and the name pattern are free. Pro adds more templates with a list to pick from, a template for each view, Templater, and Duplicate as new note. Pro costs $9 a month, or $29 once, through GitHub Sponsors. A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply.

## Quick start

1. Make a note `Templates/Task.md` and paste this text into it.

```markdown
---
status: todo
---
## Steps

## Notes
```

2. Open a base file. Run the command "Set up templates for this base".
3. Type `Templates/Task.md` in the Template field, then select Save.
4. Press New in the base. The new note has `status: todo` and the two headings.

## Features

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/bases-note-templates.gif" alt="Pressing New in a base: the new note gets the template and a name from the pattern" width="720">

### A template for the New button

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/new-button.png" alt="The New button made a note named 2026-10-10 Apollo with the headings of the Task template" width="720">

Press New in a base as usual. The app makes the note and writes the filter values. Then the plugin adds the template: its properties go in first, and its text becomes the body of the note. The app's popover shows the result, so you can type right away.

The plugin waits for the app to finish its own step, then rewrites the note in one edit and renames it if a name pattern or a folder is set. If the base has no setup, the plugin does not touch the note.

### Filter values as properties

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/filter-values.png" alt="A new note with status and project from the view filters and priority and the headings from the template" width="720">

A value from the filters wins over the same property in the template. The template above says `status: draft`, but the view shows only `status == "todo"`, so the new note gets `todo` and shows up in the view. An empty value does not hide a template value: the app adds an empty property for each column, and the template's `priority: normal` stays.

The plugin reads the same filter rules as the app: `==`, `>=` and `<=`, `contains`, `containsAll` and `containsAny`, `file.hasTag`, `file.inFolder`, `file.folder ==`, `file.hasProperty`, and `!prop.isEmpty()`. Values can be text, numbers, true or false, lists, `link()`, `date()` and `today()`. A test in the app compares the result with what the New button of Obsidian writes for the same base.

### Extra properties

In the setup of the base, add name and value pairs under "Extra properties". A note that you make with the command, the header button or the New button of that base gets each pair as a property. Use it for a `source`, a default `status`, or a date stamp like `{{date:YYYY-MM-DD}}`. The plugin renders `{{date}}`, `{{time}}`, `{{base}}`, `{{view}}` and `{{template}}` in an extra value.

A filter value or a template value with the same name wins over an extra property, so extras are defaults, not overrides.

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/setup-extra-props.png" alt="The setup dialog of a base with extra properties source and status" width="720">

### Folder and name pattern

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/setup.png" alt="The setup dialog of a base with the template, the folder, the name pattern and the New button switch" width="720">

Run "Set up templates for this base" from an open base. Choose the template, a folder and a name pattern. With no folder, notes go to the folder in the filters, such as `file.inFolder("Tasks")`, else to your default location for new notes.

Both the folder and the name pattern can use `{{date}}`, `{{date:YYYY-MM-DD}}`, `{{date:YYYY/MM}}`, `{{time}}`, `{{base}}`, `{{view}}`, `{{template}}` and any filter property, such as `{{project}}`. A dynamic folder like `Projects/{{project}}/{{date:YYYY/MM}}` creates nested folders as needed, and the setup dialog shows a live path preview while you edit. A link loses its brackets, so `[[Apollo]]` gives `Apollo`. Characters that a file name cannot hold become spaces. If the name is taken, the plugin adds a number, like the app does.

Templates can use the variables of the core Templates plugin: `{{title}}`, `{{date}}` and `{{time}}`, with or without a format. They work in the text and in string values inside YAML lists and nested mappings. For example, `aliases: ["{{title}}"]` gets the note title. A nested value such as `details: {name: "{{title}}"}` gets the title too. Template names, note names and filter property names can use Unicode text, such as `日本語` and `Café`.

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/nested-properties.png" alt="A new note with a title in a list and a nested mapping" width="720">

### Embedded bases

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/embedded-new.png" alt="A project note with an embedded Tasks base, and the note that New in the embed made from the Task template" width="720">

Press New in a base that you embed in a note, such as `![[Tasks.base]]` or `![[Tasks.base#Bugs]]`. The new note gets the setup of that base file: the template, the filter values, the extra properties, the folder and the name pattern. The plugin uses the view that the embed shows. In a filter such as `project == this.file`, `this` is the note that holds the embed, as in the app.

A `base` code block has no base file, so the plugin does not change the notes that its New button makes.

### Command and header button

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/header-button.png" alt="A base with a setup has a New note from template button in its tab header" width="720">

"New note from template in this base" makes the same note without the New button and opens it in a new tab. A base with a setup also gets a button in its tab header that does the same. Both use only the public view interface of Obsidian.

### More templates with a list to pick from (Pro)

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/picker.png" alt="A list asks which template to use: Task, Bug or Meeting" width="720">

Add up to 10 templates to a base. When you press New, run the command or select the header button, a list asks which template to use. Press Escape and the note stays as the app made it.

### A template for each view (Pro)

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/view-templates.png" alt="The setup dialog with three templates and a Bug template for the Bugs view" width="720">

Give a view its own template, for example a Bug template for the Bugs view of a Tasks base. In that view, the view template comes first in the list.

### Duplicate as new note (Pro)

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/duplicate.png" alt="The command palette with Duplicate the current note as a new note" width="720">

Right-click a row of a base and select "Duplicate as new note", or run "Duplicate the current note as a new note". The plugin copies the text of the note, properties included, to a new note in the same folder and opens it. The copy has the same properties as the original, so it shows up in a base that filters on folder or properties.

With Pro, the plugin can also hand a new note to Templater. If the note still has Templater tags after Templater had its own chance, the plugin asks Templater to fill them in.

## Install

In Obsidian, open Settings, then Community plugins, then Browse, and search for "Bases Note Templates". Select Install, then Enable.

To install by hand, download `main.js`, `manifest.json` and `styles.css` from the latest release. Put the three files in `<vault>/.obsidian/plugins/bases-note-templates/`. Reload the list of community plugins, then turn on Bases Note Templates.

Bases Note Templates needs Obsidian 1.13.4 or newer and the Bases core plugin. It was tested on desktop with Obsidian 1.13.4 and 1.14.4.

## Usage

1. Make a template note, for example `Templates/Task.md`, with the properties and headings that each new note needs.
2. Open a base file and run "Set up templates for this base".
3. Choose the template. Add a folder and a name pattern if you want them. Select Save.
4. Press New in the base, or run "New note from template in this base".
5. For Pro, sponsor on GitHub, then open the settings and select "Sign in with GitHub".

The plugin sets no default hotkeys. You can give any command a hotkey in Settings, then Hotkeys.

## Pro

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/pro-settings.png" alt="The Pro section of the settings after sign in, with the GitHub account and the Pro status" width="720">

Pro unlocks more templates for each base with a list, view templates, Templater, and Duplicate as new note. Follow these steps to activate Pro.

1. Sponsor theluckystrike on GitHub Sponsors for [$29 once](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690565&frequency=one-time&metadata_source=bases-note-templates) for lifetime Pro, or [$9/mo monthly](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690564&frequency=recurring&metadata_source=bases-note-templates) (cancel anytime). A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply.
2. In Obsidian, open the settings of Bases Note Templates and select "Sign in with GitHub".
3. The plugin copies a code and opens github.com/login/device. Paste the code there and approve.

Without Pro, a base with more templates uses its first template, and view templates wait. Your setup stays saved and comes back when Pro is on.

## Settings

After a minor or major update, this plugin opens one What's new tab in the background. The tab and settings card suggest other NoteMods plugins and Zovo Chat and link to notemods.com for feedback ([privacy](https://notemods.com/privacy/)). The tab sends no data. Turn the tab off in Settings.

<img src="https://raw.githubusercontent.com/theluckystrike/bases-note-templates/HEAD/docs/settings.png" alt="Settings with the Pro section, the New button switch, the date and time formats and Templater" width="720">

| Setting | Default | Allowed values |
| --- | --- | --- |
| Use templates with the New button | On | On or off, for bases in tabs and embedded bases |
| Date format | YYYY-MM-DD | moment.js tokens |
| Time format | HH:mm | moment.js tokens |
| Run Templater on new notes | On | On or off (Pro) |

"Bases with templates" lists each base that has a setup. Delete an entry to remove its setup. The plugin keeps the setup when you rename or move the base, a template or the folder for new notes.

## FAQ

### Does the app not do this already?

Partly. The New button writes the filter values, and it puts the note in the folder of `file.inFolder()`. Obsidian 1.13.4 and 1.14.4 also read a hidden `newItemTemplate` key in a base file, but it copies only the template's properties, not its text, and then the filter values are lost. There is no view template, no name pattern and no setting for it.

### Does it change my base files?

No. The setup lives in the plugin's `data.json`. Base files stay as they are.

### Can new notes get a property that is not in the filters or the template?

Yes. Open the setup of the base and add the name and the value under "Extra properties". A new note from the command, the header button or the New button gets the pair, and `{{date}}`, `{{time}}`, `{{base}}`, `{{view}}` and `{{template}}` work in the value. A filter value or a template value with the same name wins.

### Does New work in an embedded base?

Yes. When you press New in an embed of a base file, the plugin uses the setup of that base file, with the same free and Pro rules. A `base` code block is not supported, because it has no base file. Its New button works as it does without the plugin.

## NoteMods Pro

One sponsorship activates Pro in this plugin and across every NoteMods plugin. After 150 licenses sold, the founding tier is closed. Choose between [$29 once for lifetime Pro](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690565&frequency=one-time) (before the next tier moves to $49 and then $79) or [$9/mo monthly](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690564&frequency=recurring) with cancel anytime flexibility.

| Plan | Price | Included |
| --- | --- | --- |
| Free | $0 | Core features with no account required |
| NoteMods Pro lifetime | $29 once (next tier $49, then $79) | All Pro features in this plugin and every NoteMods plugin forever |
| NoteMods Pro monthly | $9/mo (cancel anytime) | All Pro features in this plugin and every NoteMods plugin while active |

Explore the [NoteMods starter vault](https://notemods.com/starter-vault/), browse [NoteMods tools](https://notemods.com/tools/), or use the [quick install guide](https://notemods.com/install-now/) to get set up in minutes.

## Payment, account and network

The core features are free. Pro features need a GitHub Sponsors sponsorship of theluckystrike: $9 a month or more, or $29 once. A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply. Your notes stay readable and editable with or without Pro.

[One payment turns on Pro in every NoteMods plugin](https://notemods.com/pro/).

GitHub handles the payment. Sponsor at https://notemods.com/pro/go?p=bases-note-templates&s=readme. You need no account for the free features. Pro needs the GitHub account that sponsors.

Until you select "Sign in with GitHub" in the settings, Bases Note Templates makes no network requests. Sign in uses the GitHub device flow. Bases Note Templates sends its public client ID and the scope `read:user` to `https://github.com/login/device/code` and shows you a code. While you enter the code at https://github.com/login/device, it asks `https://github.com/login/oauth/access_token` every few seconds to check the sign-in status. The scope permits profile reads only. GitHub needs this access to show the sponsorship tier. It grants no repository scope and no write access.

After sign in, Bases Note Templates sends one query to `https://api.github.com/graphql`. It checks if the signed-in account sponsors theluckystrike. It asks for the tier and the total payment to theluckystrike. The plugin reuses a successful check for 7 days. Failed checks can retry after 6 hours. Select Refresh to request an earlier check. It sends no note content, file names or other vault data, and it has no telemetry.

After a successful check, Pro can work offline for up to 14 days. Sign out or a negative sponsorship answer turns Pro off. The plugin stores the GitHub token through the secret storage API of Obsidian. It does not put the token in its saved settings or its local sponsorship data. The local storage of this device keeps your GitHub login, the tier and the time of the last check. Sign out clears the token. You can also revoke the access in your GitHub settings, under Applications.

## Support

Report a bug or ask for a feature in the issue tracker of this repository. Please include your Obsidian version, the filters of the base and the template that shows the problem.

Run these commands to build from source.

```
npm ci
npm run build
npm test
```

The tests check golden cases for the filter rules, the merge and the name patterns. End-to-end tests press New in real Obsidian 1.13.4 and 1.14.4 and compare the result with the app's own filter values.

## License

MIT

## Community

Questions, bugs or plugin ideas? Talk to me and other Obsidian users in [Zovo Chat](https://t.me/+k2MM-BIc7SQ5OWM0) on Telegram. It has a topic for these plugins. You can also open an issue here.

## 30-second workflow quickstart

1. Create a template note such as `Templates/Task.md` with the YAML properties and headings you want on every new item.
2. Open a `.base` file, run "Set up templates for this base" from the command palette, choose your template note, and add an optional folder or file name pattern like `{{date:YYYY-MM-DD}} {{project}}`.
3. Press New inside the base (or run "New note from template in this base") to create a note prefilled with your template body, merged filter properties, and formatted file name.

## Free and Pro comparison

| Feature | Free | NoteMods Pro ($29 once or $9 monthly) |
| --- | --- | --- |
| Core plugin workflow | Included | Included |
| Saved presets and Pro options | Limited | Included across all 278+ NoteMods plugins |
| Activation method | None needed | Instant GitHub sign-in with no license keys |
| Obsidian Starter Vaults | [35 free Starter Vaults](https://notemods.com/starter-vault/) | [35 free Starter Vaults](https://notemods.com/starter-vault/) |

- [Get lifetime Pro ($29 once)](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690565&frequency=one-time)
- [Start monthly Pro ($9/mo, cancel anytime)](https://github.com/sponsors/theluckystrike/sponsorships?sponsor=theluckystrike&tier_id=690564&frequency=recurring)
- [Try 60 free Obsidian browser tools](https://notemods.com/tools/)
- [Download 35 Obsidian Starter Vaults](https://notemods.com/starter-vault/)

## Need a custom Obsidian plugin for work

Need a tailored template workflow, internal vault integration, or private team plugin? [NoteMods Custom](https://notemods.com/custom/) offers a $199 tweak for targeted fixes, a $999 sprint for a scoped build, and a $9,999 same-day dedicated build when your team can't wait. If you just want Pro across all 278+ existing plugins, [NoteMods Pro](https://notemods.com/pro/) is $9/mo monthly or $29 lifetime.
