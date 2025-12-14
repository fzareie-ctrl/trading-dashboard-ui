#!/usr/bin/env node
/**
 * Start Vite dev server directly using child_process
 */
const { spawn } = require("child_process");
const path = require("path");

const projectDir = path.join(__dirname);
const viteCmd = path.join(projectDir, "node_modules", ".bin", "vite");

console.log("Starting Vite dev server...");
console.log(`Working directory: ${projectDir}`);
console.log(`Vite executable: ${viteCmd}`);

const proc = spawn(viteCmd, [], {
  cwd: projectDir,
  stdio: "inherit",
  shell: true,
});

proc.on("error", (err) => {
  console.error("Failed to start Vite:", err);
  process.exit(1);
});

proc.on("exit", (code) => {
  console.log(`Vite exited with code ${code}`);
  process.exit(code);
});
