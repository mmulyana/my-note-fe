import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

const TITLE_LEVEL = 1;

function isTitle(node: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined) {
  return node?.type.name === "heading" && node.attrs.level === TITLE_LEVEL;
}

function defaultTitle(state: EditorState): Transaction | null {
  const { doc, schema, tr } = state;
  const heading = schema.nodes.heading;
  if (!heading || doc.childCount > 1) return null;

  const first = doc.firstChild;
  if (!first) {
    tr.insert(0, heading.create({ level: TITLE_LEVEL }));
  } else if (first.type.name === "paragraph" && first.content.size === 0) {
    tr.setNodeMarkup(0, heading, { ...first.attrs, level: TITLE_LEVEL });
  } else {
    return null;
  }
  return tr.setMeta("addToHistory", false);
}

function inTitle(state: EditorState) {
  const { $from, $to } = state.selection;
  return (
    isTitle(state.doc.firstChild) &&
    $from.depth >= 1 &&
    $from.index(0) === 0 &&
    $to.index(0) === 0
  );
}

export const NoteTitle = Extension.create<{ placeholder: string }>({
  name: "noteTitle",

  addOptions() {
    return { placeholder: "Untitled" };
  },

  // note: only applied on open, reapplying on every change would undo the user's choice of a plain paragraph
  onCreate() {
    const tr = defaultTitle(this.editor.state);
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
