import { spawn } from "node:child_process";

const commands = [
  ["server", "node", ["server/index.js"]],
  ["client", "npm.cmd", ["run", "client"]]
];

const children = commands.map(([name, command, args]) => {
  const child = spawn(command, args, {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, NODE_ENV: "development" }
  });

  child.on("exit", (code) => {
    if (code !== 0) {
      console.error(`${name} exited with code ${code}`);
    }
  });

  return child;
});

const shutdown = () => {
  for (const child of children) child.kill();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
