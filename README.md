# Oc-theme

Claude Code–inspired theme and TUI layout for OpenCode v2.

## Isi

- `cli.json` — konfigurasi OpenCode yang mengaktifkan theme `claude-code` dan layout Claude-style.
- `themes/claude-code.json` — palette warna dark/light ala Claude Code.
- `plugins/guardian-illustrator/tui.tsx` — plugin TUI untuk header OpenCode 3 baris, prompt `❯`, garis horizontal full-width, dan footer status ala Claude Code.

## Cara pakai

Salin file ke direktori config OpenCode:

```bash
cp cli.json ~/.config/opencode/cli.json
mkdir -p ~/.config/opencode/themes ~/.config/opencode/plugins/guardian-illustrator
cp themes/claude-code.json ~/.config/opencode/themes/
cp plugins/guardian-illustrator/tui.tsx ~/.config/opencode/plugins/guardian-illustrator/
```

Lalu restart OpenCode.
