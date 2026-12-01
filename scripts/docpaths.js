// Which backticked paths the docs check (scripts/check-docs.js, rule 3) does not hold to this repository (check fix P5).
// A doc may name a file that is not here to be found:
//   `repo:path`              another repository's file, written with its repository and a colon (`chronicles-data:src/http.ts`);
//                            a line reference (`src/lib/rides.ts:42`) is this repository's and still checked
//   `path` (new)             a file the text promises to create: the marker is one space, then (new), straight after the
//                            closing backtick (`src/lib/newThing.ts` (new))
// Every other path that names a missing file fails the check.

const REPO_PATH = /^[A-Za-z][\w.-]*:(?!\d)\S/;
const NEW_MARKER = /^ \(new\)/;

/** Whether a backticked token is another repository's path or a file marked as not yet written (pure). `after` is the text after its closing backtick. */
function notThisRepo(token, after) {
  return REPO_PATH.test(token) || NEW_MARKER.test(after);
}

module.exports = { notThisRepo };
