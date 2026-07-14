# Orbis

Interactive mathematical string-art generator. Orbis places `n` points on a
circle, connects each point `i` to `(i × k) mod n`, then renders result in real
time.

## Development

```bash
bun install
bun dev
```

Quality checks:

```bash
bun run typecheck
bun run lint
bun run build
```
