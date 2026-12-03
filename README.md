# Omnis AI

Private API. Three AIs are preloaded: Builder, Broadcast, and Editor. They are roles shipped in the image, not model weights. No key is stored in the repo.

Set `OMNIS_API_TOKEN` when you start the container. Only that token can call the API. `GET /health` stays open so the container can be checked.

```bash
docker run --rm -p 8080:8080 -e OMNIS_API_TOKEN=your-token ghcr.io/omnisorbit-source/omnis-ai:latest
```

```bash
curl -H "authorization: Bearer your-token" http://127.0.0.1:8080/agents

curl -H "authorization: Bearer your-token" -H "content-type: application/json" \
  -d '{"agent":"builder","instruction":"add a route"}' \
  http://127.0.0.1:8080/task
```

Agents: `builder`, `broadcast`, `editor`. If `agent` is omitted, Builder is used.

The image publishes on every push to `main`.

```text
ghcr.io/omnisorbit-source/omnis-ai:latest
ghcr.io/omnisorbit-source/omnis-ai:<commit>
```

A git tag `v1.0.0` also publishes `ghcr.io/omnisorbit-source/omnis-ai:1.0.0`. The package stays private until you change it.
