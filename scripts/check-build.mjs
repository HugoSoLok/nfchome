// Fails if the built site contains service-account or private-key material.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const FORBIDDEN = [/BEGIN [A-Z ]*PRIVATE KEY/, /"private_key"/, /"client_email"/, /service_account/];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const dist = process.argv[2] ?? "dist";
let bad = 0;
for (const file of walk(dist)) {
  const text = readFileSync(file, "utf8");
  for (const re of FORBIDDEN) {
    if (re.test(text)) {
      console.error(`${file}: matches ${re}`);
      bad++;
    }
  }
}
if (bad > 0) process.exit(1);
console.log(`No private credential markers found in ${dist}.`);
