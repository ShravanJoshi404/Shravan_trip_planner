// Keep the parent environment untouched; run the required build with an empty key.
const { spawnSync } = require("node:child_process");
const result = spawnSync("npm run build", {
  shell: true, stdio: "inherit",
  env: { ...process.env, GOOGLE_GENERATIVE_AI_API_KEY: "" },
});
process.exit(result.status ?? 1);