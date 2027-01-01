import {
  NodeViewContent,
  NodeViewWrapper,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { CodeBlockToolbar } from "./code-block-toolbar";

export function CodeBlockView({
  node,
  updateAttributes,
  editor,
  getPos,
}: ReactNodeViewProps) {
  const language: string = node.attrs.language ?? "";
  const codeTheme: string = node.attrs.codeTheme ?? "light";

  const getCode = (): string => {
    if (typeof getPos === "function") {
      const pos = getPos();
      if (typeof pos === "number") {
        const current = editor.state.doc.nodeAt(pos);
        if (current) return current.textContent;
      }
    }
    return node.textContent;
  };

  return (
    <NodeViewWrapper as="div" className="code-block" data-code-theme={codeTheme}>
      <CodeBlockToolbar
        language={language}
        onLanguageChange={(lang) => updateAttributes({ language: lang })}
        codeTheme={codeTheme}
        onThemeChange={(theme) => updateAttributes({ codeTheme: theme })}
        getCode={getCode}
      />
      <pre className="code-hl">
        <NodeViewContent as="div" spellCheck={false} />
      </pre>
    </NodeViewWrapper>
  );
}
