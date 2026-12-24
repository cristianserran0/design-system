# Changelog

## Unreleased

- `STRUCTURE.md`: the names for the large parts of a screen, and the rules between them.
  The code follows in 0.2.0.

## 0.1.1

- The token check also reads the last declaration of a block when it has no `;`.
- The token check lists the tokens nothing reads. It is a report, not a failure.
  `/* kept: why */` on a token's line leaves it out.
- Removed 16 tokens nothing read: `--accent-h`, `--content-inner`, `--duration-slow`,
  `--font-size-12`, `--icon-filled-stroke`, `--leading-16`, `--scrim`, `--scrim-bottom`,
  `--swatch-hover`, `--swatch-idle`, `--text-on-media`, `--type-overline`,
  `--type-overline-case`, `--type-overline-tracking`, `--warning-soft`, and `--weight-bold`.

## 0.1.0

First version as its own repository. Before this it lived in the `ds/` folder of
[cristianserran0/cristianserrano.ar](https://github.com/cristianserran0/cristianserrano.ar),
where its history up to here is kept.

- `tokens/`: every value (colour, type, space, effects, component values).
- `core/`: base, prose, the general components, and the page shell with its navigation.
- `scoped/`: components built to the same rules, used by one app so far.
- `icons/`: the icon set as data.
- `behaviour/`: the scripts the components need.
- `scripts/`: the token check, the contrast check, and the render snapshot.
