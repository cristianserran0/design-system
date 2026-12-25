# One session with the MCP server

Claude Code (Haiku) with this server and no other tool: it could not read the repository. Three separate runs, 25 December 2026, shortened to the calls, what the checks answered, and the final code. The text it wrote around the code is left out.

What the first runs changed in the server: quotations were missed because `prose` was not in the list; 14px text was moved to a 16px style because the advice named only that one; and a hover token was guessed in both runs, so the advice now names `--state-hovered`.

## A form, and an icon-only button

- `list_components`
- `get_component` field
- `get_component` checkbox
- `get_component` button
- `get_component` icon
- `get_component` tooltip
- `check_snippet`: passed

```html
<form>
  <div class="form-item">
    <label for="subscribe-email">Email</label>
    <input class="field" id="subscribe-email" type="email" name="email" autocomplete="email" aria-describedby="subscribe-email-hint">
    <p id="subscribe-email-hint">We'll send updates to this address only.</p>
  </div>

  <label class="checkbox">
    <input type="checkbox" name="monthly" checked>
    <span>Send me a monthly email</span>
  </label>

  <div>
    <button class="button" type="button" data-type="outlined"><span>Cancel</span></button>
    <button class="button" type="submit" data-type="primary"><span>Subscribe</span></button>
  </div>
</form>
```
```html
<button class="button" type="button" data-type="ghost" data-has-text="false" aria-label="Close"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
```

## A quote for an article

- `list_components`
- `get_component` prose
- `check_snippet`: passed
- `check_snippet`: passed
- `check_snippet`: passed

```html
<blockquote>
  <p>Design is not just what it looks like and feels like. Design is how it works.</p>
  <footer class="attribution">
    <cite>Steve Jobs</cite>, <span>co-founder of Apple</span>
  </footer>
</blockquote>
```
```css
@layer components {
  .attribution {
    font: var(--type-caption);
    letter-spacing: var(--type-caption-tracking);
    color: var(--text-subtle);
    margin-block-start: var(--space-2);
  }
}
```

## Fixing a card

- `list_components`
- `get_component` button
- `check_snippet`: raw-colour (background: #f5f5f5), raw-size (padding: 14px 16px), raw-size (border-radius: 8px), raw-colour (color: #333), raw-size (font-size: 14px), raw-type (font-size: 14px), raw-size (transition: background 200ms ease), raw-colour (background: #eee)
- `check_snippet`: style-attribute (<div class="promo-card" style="margin-top: 24px"><button cla), unknown-option (<button class="button" data-type="secondary">), button-label (<button class="button" data-type="secondary">)
- `check_snippet`: unknown-token (var(--fill-hover))
- `check_snippet`: passed
- `check_snippet`: passed

```css
@layer components {
  .promo-card {
    background: var(--fill-subtle);
    padding: var(--space-4);
    border-radius: var(--radius-md);
    color: var(--text-default);
    font: var(--type-ui);
    letter-spacing: var(--type-ui-tracking);
    transition: background var(--duration-fast) var(--ease-standard);
  }

  .promo-card:hover {
    background: linear-gradient(var(--state-hovered), var(--state-hovered)), var(--fill-subtle);
  }

  .promo-card--spaced {
    margin-top: var(--space-6);
  }
}
```
```html
<div class="promo-card promo-card--spaced">
  <button class="button" data-type="outlined"><span>Learn more</span></button>
</div>
```
