/**
 * json-patch's own oxlint rules, loaded by path from the root oxlint.config.ts.
 *
 * `no-stacked-docblocks`: a `/** … *\/` block directly above another, with no blank line between,
 * almost always means a declaration was inserted between a docblock and the declaration it
 * describes: the inserted one brought its own docblock, and the old one now sits above it,
 * describing nothing (or the wrong thing).
 */

/** The parts of oxlint's ESLint-compatible plugin API this rule uses. */
interface Comment {
  type: "Line" | "Block" | "Shebang";
  value: string;
  range: [number, number];
  loc: { start: { line: number; column: number }; end: { line: number; column: number } };
}

interface RuleContext {
  sourceCode: { text: string; getAllComments(): Comment[] };
  report(descriptor: { loc: Comment["loc"]; messageId: string }): void;
}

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
  create(context: RuleContext) {
    return {
      Program() {
        const { sourceCode } = context;
        const comments = sourceCode.getAllComments();
        comments.forEach((current, i) => {
          const previous = comments.at(i - 1);
          if (i > 0 && previous && isStacked(previous, current, sourceCode.text)) {
            context.report({ loc: previous.loc, messageId: "stacked" });
          }
        });
      },
    };
  },
};

/** Whether `current` is a docblock on the line right after the docblock `previous` ends. */
function isStacked(previous: Comment, current: Comment, text: string): boolean {
  if (!isDocblock(previous) || !isDocblock(current)) return false;
  if (current.loc.start.line !== previous.loc.end.line + 1) return false;
  return text.slice(previous.range[1], current.range[0]).trim() === "";
}

function isDocblock(comment: Comment): boolean {
  return comment.type === "Block" && comment.value.startsWith("*");
}

export default {
  meta: { name: "json-patch" },
  rules: { "no-stacked-docblocks": noStackedDocblocks },
};
