import { visit } from 'unist-util-visit';

/**
 * 与后端 TOC 规则一致：按出现顺序为正文中的 h2 / h3 写入 id="h-1"、"h-2"…
 * （代码块内的 # 不是标题节点，天然不会被计入）
 */
export function rehypeHeadingIds() {
  return (tree: any) => {
    let n = 0;
    visit(tree, 'element', (node: any) => {
      if (node.tagName === 'h2' || node.tagName === 'h3') {
        n += 1;
        node.properties = node.properties || {};
        node.properties.id = `h-${n}`;
      }
    });
  };
}
