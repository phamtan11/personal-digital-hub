# Social cards

`public/og/default-en.png` and `public/og/default-vi.png` are the default Open Graph images
(1200 × 630). They are rendered from `en.html` and `vi.html` in this folder, which use the
site's own fonts (from `node_modules`) and colour tokens.

To regenerate them after changing the templates (macOS, Google Chrome installed, after
`npm ci`), run from the repository root:

```sh
for locale in en vi; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless \
    --allow-file-access-from-files --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,630 --virtual-time-budget=5000 \
    --screenshot="public/og/default-$locale.png" "file://$PWD/scripts/og/$locale.html"
done
```

Check both images before committing: the fonts must have loaded (Bricolage Grotesque, not Arial).
