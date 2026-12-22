import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { BLOCK_ID_ATTR } from "@/lib/blocks";
import { newId } from "@/lib/utils";

const BLOCK_TYPES = [
  "paragraph",
  "heading",
  "blockquote",
  "codeBlock",
  "bulletList",
  "orderedList",
  "taskList",
  "horizontalRule",
  "table",
  "image",
  "linkCard",
  "reminder",
];

function ensureIds(state: EditorState): Transaction | null {
  const seen = new Set<string>();
  let tr: Transaction | null = null;

  state.doc.forEach((node, offset) => {
    if (!(BLOCK_ID_ATTR in (node.type.spec.attrs ?? {}))) return;
    const id: string | null = node.attrs[BLOCK_ID_ATTR];
    if (id && !seen.has(id)) {
      seen.add(id);
      return;
    }
    const fresh = newId();
    seen.add(fresh);
    tr ??= state.tr;
    tr.setNodeMarkup(offset, undefined, { ...node.attrs, [BLOCK_ID_ATTR]: fresh });
  });

  return tr;
}

export const BlockId = Extension.create({
  name: "blockId",

  addGlobalAttributes() {
    return [
      {
        types: BLOCK_TYPES,
        attributes: {
          [BLOCK_ID_ATTR]: {
            default: null,
            // note: id hanya hidup di JSON dan tabel blocks, tidak ikut ke HTML
            rendered: false,
            keepOnSplit: false,
          },
        },
      },
    ];
  },

  onCreate() {
    const tr = ensureIds(this.editor.state);
    if (tr) {
      this.editor.view.dispatch(
        tr.setMeta("addToHistory", false).setMeta("preventUpdate", true),
      );
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("blockId"),
        appendTransaction: (transactions, _old, state) =>
          transactions.some((tr) => tr.docChanged) ? ensureIds(state) : null,
      }),
    ];
  },
});
