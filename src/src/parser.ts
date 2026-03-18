import * as treeSitter from 'tree-sitter';
import { Rust } from 'tree-sitter-rust';
import { TypeScript } from 'tree-sitter-typescript';

export interface ParseResult {
  ast: treeSitter.Tree;
  symbol: { name: string; range: treeSitter.Range } | null;
}

export function parseDocument(uri: string, content: string): ParseResult {
  try {
    // Determine language based on file extension
    let grammar: treeSitter.Grammar;
    if (uri.endsWith('.rs')) {
      grammar = Rust;
    } else if (uri.endsWith('.ts')) {
      grammar = TypeScript;
    } else {
      return { ast: null as any, symbol: null };
    }

    // Create parser and set language
    const parser = new treeSitter.Parser();
    parser.setLanguage(grammar);

    // Parse the content
    const tree = parser.parse(content);

    // Find the symbol at the position
    let symbol: { name: string; range: treeSitter.Range } | null = null;

    // Traverse the tree to find the node at the position
    const rootNode = tree.rootNode;
    const walker = rootNode.walk();

    // We'll need to implement a more sophisticated traversal to find the symbol
    // For now, let's implement a basic version that looks for identifiers
    // This is a simplified implementation that needs to be enhanced
    const findSymbolAtPosition = (node: treeSitter.Node, position: treeSitter.Position): boolean => {
      if (node.startIndex <= position.character && node.endIndex >= position.character) {
        // Check if this node is a symbol we care about
        if (['identifier', 'function_declaration', 'struct', 'enum', 'variable_declarator', 'parameter'].includes(node.type)) {
          symbol = {
            name: node.text,
            range: {
              start: { line: node.startPosition.row, character: node.startPosition.column },
              end: { line: node.endPosition.row, character: node.endPosition.column }
            }
          };
          return true;
        }
      }
      return false;
    };

    // Use the walker to traverse the tree
    let found = false;
    while (!found && walker.gotoFirstChild()) {
      found = findSymbolAtPosition(walker.node(), position);
      if (!found) {
        while (!found && walker.gotoNextSibling()) {
          found = findSymbolAtPosition(walker.node(), { line: 0, character: 0 });
        }
      }
      if (!found) {
        walker.gotoParent();
      }
    }

    return { ast: tree, symbol };
  } catch (error) {
    console.error('Error parsing document:', error);
    return { ast: null as any, symbol: null };
  }
}