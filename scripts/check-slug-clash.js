// npm run verify runs this: content validation must reject a slug that is a
// reserved name (fixture exploration "privacy") and a slug used by both an
// exploration and a build (fixture "twin"). Exits 1 if it doesn't.
const path = require("path");
const { validateContent } = require("./validate-content");

const fixture = path.join(__dirname, "fixtures", "slug-clash");
let message = "";
try {
  validateContent({ contentDir: fixture });
} catch (err) {
  message = err instanceof Error ? err.message : String(err);
}
const expected = [
  'The exploration slug "privacy" is a reserved name',
  '"twin" is both an exploration and a build slug',
];
const missing = expected.filter((e) => !message.includes(e));
if (missing.length) {
  console.error(`Slug clash check: validation didn't report:\n${missing.map((m) => `  - ${m}`).join("\n")}`);
  process.exit(1);
}
console.log("Slug clash check: validation rejects a reserved slug and a shared slug.");
