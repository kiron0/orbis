# Orbis

Interactive mathematical string-art generator. Orbis places `n` points on a
circle, connects each point `i` to `(i × k) mod n`, then renders result in real
time.

## Development

```bash
bun install
bun dev
```

Production sharing requires `ORBIS_SHARE_SECRET`,
`UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN`. Requests fail closed
when distributed rate-limit storage is unavailable. See `.env.example`.

Quality checks:

```bash
bun run typecheck
bun run lint
bun run build
```
