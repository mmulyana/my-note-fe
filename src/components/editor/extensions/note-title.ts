import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const TITLE_LEVEL = 1;

function isTitle(node: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined) {
  return node?.type.name === "heading" && node.attrs.level === TITLE_LEVEL;
}

function ensureTitle(state: EditorState): Transaction | null {
  const heading = state.schema.nodes.heading;
  if (!heading) return null;
  const first = state.doc.firstChild;
  if (isTitle(first)) return null;

  const tr = state.tr;
  if (first?.type.name === "heading") {
    tr.setNodeMarkup(0, undefined, { ...first.attrs, level: TITLE_LEVEL });
  } else {
    tr.insert(0, heading.create({ level: TITLE_LEVEL }));
  }
  return tr.setMeta("addToHistory", false);
}

function inTitle(state: EditorState) {
  const { $from, $to } = state.selection;
  return $from.depth >= 1 && $from.index(0) === 0 && $to.index(0) === 0;
}

export const NoteTitle = Extension.create<{ placeholder: string }>({
  name: "noteTitle",

  addOptions() {
    return { placeholder: "Untitled" };
  },

  onCreate() {
    const tr = ensureTitle(this.editor.state);
    if (tr) this.editor.view.dispatch(tr.setMeta("preventUpdate", true));
  },

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (!inTitle(editor.state)) return false;
        const { $from, empty } = editor.state.selection;
        const next = editor.state.doc.maybeChild(1);
        // note: reuse the empty line below the title, inserting one looks like a skipped line
        if (
          empty &&
          $from.parentOffset === $from.parent.content.size &&
          next?.type.name === "paragraph" &&
          next.content.size === 0
        ) {
          return editor.commands.setTextSelection($from.after() + 1);
        }
        // note: not setParagraph(), it returns false here so the default Enter splits a second time
        return editor
          .chain()
          .splitBlock()
          .command(({ tr }) => {
            const { from, to } = tr.selection;
            tr.setBlockType(from, to, editor.schema.nodes.paragraph);
            return true;
          })
          .run();
      },
    };
  },

  addProseMirrorPlugins() {
    const { placeholder } = this.options;
    return [
      new Plugin({
        key: new PluginKey("noteTitle"),
        appendTransaction: (transactions, _old, state) =>
          transactions.some((tr) => tr.docChanged) ? ensureTitle(state) : null,
        props: {
          decorations: (state) => {
            const first = state.doc.firstChild;
            if (!isTitle(first) || !first || first.content.size > 0) return null;
            return DecorationSet.create(state.doc, [
              Decoration.node(0, first.nodeSize, {
                class: "note-title-empty",
                "data-title-placeholder": placeholder,
              }),
            ]);
          },
        },
      }),
    ];
  },
});
