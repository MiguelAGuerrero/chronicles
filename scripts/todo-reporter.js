// The unit tests' dot reporter for `npm run check:affected` and `test:affected` (scripts/affected.js), with a todo told
// apart: node's own dot reporter lists a todo whose body throws (a test committed first, /slice and check:test-first)
// under "Failed tests:", though the run passes. Here a todo is a dot like any pass, and the todos are counted and named
// after the run; a real failure is listed as before. Used as `--test-reporter=<this file>`.

const { dot } = require('node:test/reporters');

const isTodo = (data) => data?.todo !== undefined && data.todo !== false;

module.exports = async function* todoDot(source) {
  const todos = [];
  async function* told(events) {
    for await (const e of events) {
      if ((e.type === 'test:pass' || e.type === 'test:fail') && isTodo(e.data)) {
        todos.push(e.data.name);
        yield e.type === 'test:fail' ? { ...e, type: 'test:pass' } : e;
      } else yield e;
    }
  }
  yield* dot(told(source));
  if (todos.length) yield `\n${todos.length} todo (written first, not failed):\n${todos.map((n) => `  - ${n}\n`).join('')}`;
};
