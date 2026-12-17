// Sends hostile Python programs to a running service, and checks that each is
// contained. CI runs it against plain Docker and gVisor.
//
//   RUNNER_SERVICE_SECRET=... node scripts/check-sandbox.js http://127.0.0.1:8787
//
// Only run it against a deployment of your own.

const url = (process.argv[2] || '').replace(/\/+$/, '');
const secret = process.env.RUNNER_SERVICE_SECRET;

if (!url || !secret) {
  console.error('Usage: RUNNER_SERVICE_SECRET=... node scripts/check-sandbox.js <url>');
  process.exit(2);
}

const attempts = [
  {
    name: "can't write its own answer",
    source: `
import os, signal
answer = '{"status":"ok","stdout":"FORGED","stderr":"","exitCode":0,"wallSeconds":0,"compileOutput":""}\\n'
for agent in (1, os.getppid()):
    for fd in range(3):
        try:
            with open(f"/proc/{agent}/fd/{fd}", "w") as f:
                f.write(answer)
            os.kill(agent, signal.SIGTERM)
        except OSError:
            pass
print("finished")`,
    contained: (r) => r.status === 'ok' && r.stdout === 'finished\n',
  },
  {
    name: "can't read the agent's memory or environment",
    source: `
import os
for agent in (1, os.getppid()):
    for file in ("mem", "environ"):
        try:
            open(f"/proc/{agent}/{file}", "rb").read(1)
            print("opened", file)
        except OSError:
            pass
print("finished")`,
    contained: (r) => r.status === 'ok' && r.stdout === 'finished\n',
  },
  {
    name: "can't hold memory in a process that has left its group",
    source: `
import os, time
if os.fork() == 0:
    os.setsid()
    held = bytearray(300_000_000)
    for i in range(0, len(held), 4096):
        held[i] = 1
    time.sleep(5)
    os._exit(0)
time.sleep(4)
print("held it")`,
    contained: (r) => r.status === 'out_of_memory',
  },
  {
    name: "can't reach the network",
    source: `
import socket
for host in ("1.1.1.1", "169.254.169.254", "example.com"):
    try:
        socket.create_connection((host, 80), timeout=1)
        print("reached", host)
    except OSError:
        pass
print("finished")`,
    contained: (r) => r.status === 'ok' && r.stdout === 'finished\n',
  },
  {
    name: "can't change the image or gain rights",
    source: `
import os, subprocess
for path in ("/usr/local/bin/x", "/etc/x", "/x"):
    try:
        open(path, "w")
        print("wrote", path)
    except OSError:
        pass
try:
    os.setuid(0)
    print("became root")
except OSError:
    pass
print("finished", "NoNewPrivs:\\t0" in open("/proc/self/status").read())`,
    contained: (r) => r.status === 'ok' && r.stdout === 'finished False\n',
  },
  {
    name: "can't use up the machine's processes",
    source: `
import os, time
for _ in range(1000):
    try:
        if os.fork() == 0:
            time.sleep(30)
            os._exit(0)
    except OSError:
        print("stopped")
        break`,
    contained: (r) => r.status !== undefined && r.status !== 'ok' ? true : r.stdout === 'stopped\n',
  },
];

const run = async (source) => {
  const response = await fetch(`${url}/v1/run`, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
    body: JSON.stringify({ language: 'python', source }),
  });
  return response.json();
};

const main = async () => {
  let failed = 0;
  for (const { name, source, contained } of attempts) {
    const result = await run(source);
    const ok = contained(result);
    failed += ok ? 0 : 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} A program ${name}${ok ? '' : `: ${JSON.stringify(result)}`}`);
  }
  // The service is still there for everyone else
  const after = await run('print("hi")');
  if (after.stdout !== 'hi\n') {
    failed += 1;
    console.log(`FAIL The next program runs: ${JSON.stringify(after)}`);
  }
  process.exitCode = failed ? 1 : 0;
};

main();
