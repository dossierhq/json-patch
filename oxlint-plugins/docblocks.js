/**
 * json-patch's own oxlint rules, loaded by path from the root oxlint.config.ts.
 *
 * `no-stacked-docblocks`: a `/** … *\/` block directly above another, with no blank line between,
 * almost always means a declaration was inserted between a docblock and the declaration it
 * describes: the inserted one brought its own docblock, and the old one now sits above it,
 * describing nothing (or the wrong thing).
 */

const noStackedDocblocks = {
  meta: {
    type: "problem",
    docs: { description: "Disallow a docblock directly above another docblock" },
    messages: {
      stacked:
        "This docblock sits directly above another one, so it describes nothing. A declaration was likely inserted between a docblock and its declaration: move the new code above the docblock, or merge the two comments.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        const { sourceCode } = context;
        const comments = sourceCode.getAllComments();
        for (let i = 1; i < comments.length; i++) {
          if (isStacked(comments[i - 1], comments[i], sourceCode.text)) {
            context.report({ loc: comments[i - 1].loc, messageId: "stacked" });
          }
        }
      },
    };
  },
};

/** Whether `current` is a docblock on the line right after the docblock `previous` ends. */
function isStacked(previous, current, text) {
  if (!isDocblock(previous) || !isDocblock(current)) return false;
  if (current.loc.start.line !== previous.loc.end.line + 1) return false;
  return text.slice(previous.range[1], current.range[0]).trim() === "";
}

function isDocblock(comment) {
  return comment.type === "Block" && comment.value.startsWith("*");
}

export default {
  meta: { name: "json-patch" },
  rules: { "no-stacked-docblocks": noStackedDocblocks },
};
