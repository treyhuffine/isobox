# Isobox

**Run code you don't trust, safely.**

When your users or AI agents write code, it has to run somewhere. Isobox runs each program in a container of its own, with no network and strict limits, gives you back the output, and throws the container away.

```bash
curl https://api.isobox.ai/v1/run \
  -H "Authorization: Bearer $ISOBOX_KEY" \
  -d '{"language": "python", "source": "print(f\"hello, {input()}\")", "stdin": "world"}'
```

```json
{
  "status": "ok",
  "stdout": "hello, world\n",
  "stderr": "",
  "exitCode": 0,
  "wallSeconds": 0.021,
  "compileOutput": ""
}
```

- **Fifteen languages, kept current:** JavaScript, TypeScript, Python, Java, C, C++, C#, Go, Kotlin, Swift, Rust, PHP, Ruby, Bash and SQL.
- **Python with the packages people use:** numpy, pandas, scipy, scikit-learn and [six more](docs/api.md#what-a-program-can-use).
- **One request, one answer.** No queue to poll. The `status` says in a word what became of the program: `ok`, `failed`, `compile_error`, `timed_out`, `out_of_memory` or `output_limit`.
- **Yours to host.** On Cloudflare, every run gets its own VM, for $5 a month plus about $0.08 per 1,000 runs. Or use any server with Docker.

Every lesson on [Skilled.dev](https://skilled.dev) runs on it.

## Try it on your computer

You need Docker and Node.js 24.

```bash
git clone https://github.com/treyhuffine/isobox && cd isobox
node scripts/images.js build python
RUNNER_SERVICE_SECRET=test node scripts/images.js dispatch
```

That's the whole API, on your machine:

```bash
curl http://127.0.0.1:8787/v1/run \
  -H "Authorization: Bearer test" \
  -d '{"language": "python", "source": "import pandas as pd\nprint(pd.Series([1, 2, 3]).mean())"}'
```

Add more languages to the `build` command, or leave them all out to build all fifteen (about 16 GB).

## Put it to work

- **Host it on Cloudflare,** with one command and nothing to keep running: [docs/hosting.md](docs/hosting.md#cloudflare-containers).
- **Host it on your own server,** with Docker: [docs/hosting.md](docs/hosting.md#a-docker-host-a-vps).
- **Use ours.** The same API at `api.isobox.ai`, with 1,000 free runs: [isobox.ai](https://www.isobox.ai). It works with Claude, ChatGPT and other agents too, through MCP.

The API is the same on all three, so you can move between them by changing a URL. [docs/api.md](docs/api.md) has all of it.

## Coming from Judge0 or Piston?

Piston closed its public API to general use on February 15, 2026, and Judge0's latest release still asks for a server switched back to cgroup v1. Both run as privileged containers. Isobox needs neither.

- [Moving from Judge0](https://www.isobox.ai/judge0-alternative), with every field, status and language ID
- [Moving from Piston](https://www.isobox.ai/piston-alternative), with a function that keeps Piston's request and response

## How it keeps you safe

- **A fresh container for every run,** so nothing a program leaves behind reaches the next one.
- **No network.** A program can't reach the internet, your servers or your cloud's metadata.
- **No rights.** Programs run as `nobody`, on a read-only filesystem, and can't gain more.
- **Limits** on CPU, time, memory, output and processes, which you can set for each run.

CI attacks it on every change, on plain Docker and on gVisor ([scripts/check-sandbox.js](scripts/check-sandbox.js)). If you find a way out, please [tell us privately](SECURITY.md).

## What it doesn't do yet

- A program is one source file.
- Python is the only language with packages, and you can't add your own to a run.
- Your own deployment has one secret, shared by every caller.
- On Cloudflare, starting a container adds 1 to 3 seconds.

## How it works

- `languages.json` lists every language: its image, and how a program compiles and runs. Everything else reads it.
- `agent/` is a small Go program inside every language's image. It compiles and runs the program under its limits, and reports what happened.
- `cloudflare/` is a Worker that gives each run a fresh container on Cloudflare, and destroys it afterwards.
- The agent's `dispatch` mode serves the same API on a Docker server.

## Working on it

```bash
docker run --rm -v "$PWD":/src -w /src golang:1.27.2 go test ./...   # the agent, on Linux like its images
cd cloudflare && npm ci && npm test && npm run typecheck              # the Worker
```

Pull requests are welcome: [CONTRIBUTING.md](CONTRIBUTING.md). To add a language, see [docs/adding-a-language.md](docs/adding-a-language.md).

## License

Copyright (C) 2026 Trey Huffine. [AGPL-3.0](LICENSE): you can run, change and host it. If you offer a changed version as a service, publish your changes under the same license.
