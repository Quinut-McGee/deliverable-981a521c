import * as vscode from 'vscode-languageserver';
import { TextDocument } from 'vscode-languageserver-textdocument';
import { parseDocument } from './parser';

export function start(connection: vscode.Connection) {
  // Register rename request handler
  connection.onRenameRequest((params: vscode.RenameParams): vscode.WorkspaceEdit | null => {
    try {
      const { textDocument, position, newName } = params;

      // Create a TextDocument from the URI and content
      const document = TextDocument.create(
        textDocument.uri,
        textDocument.uri.split('.').pop() || 'unknown',
        0,
        '' // We'll need to get the actual content from somewhere
      );

      // Parse the document to find the symbol at the position
      const result = parseDocument(textDocument.uri, document.getText());

      // If no symbol found, return null
      if (!result.symbol) {
        return null;
      }

      // Validate the new name is a valid identifier
      if (!isValidIdentifier(newName)) {
        return null;
      }

      // Create workspace edit to store all text edits
      const workspaceEdit: vscode.WorkspaceEdit = {
        changes: {}
      };

      // Add the current document to the changes
      if (!workspaceEdit.changes[textDocument.uri]) {
        workspaceEdit.changes[textDocument.uri] = [];
      }

      // Create a text edit for the symbol at the position
      const edit: vscode.TextEdit = {
        range: result.symbol.range,
        newText: newName
      };

      workspaceEdit.changes[textDocument.uri].push(edit);

      // Return the workspace edit
      return workspaceEdit;
    } catch (error) {
      connection.console.error('Error in rename request:', error);
      return null;
    }
  });

  // Start the connection
  connection.listen();
}

// Helper function to validate if a string is a valid identifier
function isValidIdentifier(name: string): boolean {
  // Check if name is empty
  if (!name || name.length === 0) {
    return false;
  }

  // Check if name starts with a letter or underscore
  if (!/^[a-zA-Z_]/.test(name)) {
    return false;
  }

  // Check if name contains only valid identifier characters
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    return false;
  }

  // Check if name is a reserved keyword
  const reservedKeywords = [
    'abstract', 'arguments', 'await', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class',
    'const', 'continue', 'debugger', 'default', 'delete', 'do', 'double', 'else', 'enum', 'eval',
    'export', 'extends', 'false', 'final', 'finally', 'float', 'for', 'function', 'goto', 'if',
    'implements', 'import', 'in', 'instanceof', 'int', 'interface', 'let', 'long', 'native', 'new',
    'null', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'super', 'switch',
    'synchronized', 'this', 'throw', 'throws', 'transient', 'true', 'try', 'typeof', 'var', 'void',
    'volatile', 'while', 'with', 'yield'
  ];

  return !reservedKeywords.includes(name);
}