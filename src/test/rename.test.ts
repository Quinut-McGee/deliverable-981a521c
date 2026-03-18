import * as test from 'vscode-languageserver-types';
import * as server from '../src/server';

// Mock the parseDocument function to return a known result
jest.mock('../src/parser', () => ({
  parseDocument: jest.fn()
}));

// Mock the TextDocument.create function
jest.mock('vscode-languageserver-textdocument', () => ({
  TextDocument: {
    create: jest.fn()
  }
}));

// Mock the connection object
const mockConnection = {
  onRenameRequest: jest.fn(),
  console: {
    error: jest.fn()
  }
};

// Mock the parseDocument function to return a known result
const mockParseDocument = jest.spyOn(require('../src/parser'), 'parseDocument');

// Mock the TextDocument.create function to return a known result
const mockTextDocumentCreate = jest.spyOn(require('vscode-languageserver-textdocument'), 'TextDocument');

// Mock the workspace edit
const mockWorkspaceEdit = {
  changes: {}
};

// Mock the TextEdit
const mockTextEdit = {
  range: {
    start: { line: 1, character: 5 },
    end: { line: 1, character: 8 }
  },
  newText: 'value'
};

// Mock the isValidIdentifier function
jest.mock('../src/server', () => ({
  isValidIdentifier: jest.fn()
}));

// Mock the isValidIdentifier function
const mockIsValidIdentifier = jest.spyOn(require('../src/server'), 'isValidIdentifier');

// Test suite for rename symbol functionality
describe('Rename Symbol Test', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  it('should return null if no symbol found at position', async () => {
    // Arrange
    mockParseDocument.mockReturnValue({
      ast: null,
      symbol: null
    });

    // Act
    const connection = test.createTestServerConnection();
    server.start(connection);
    const result = await connection.sendRequest('textDocument/rename', {
      textDocument: { uri: 'file:///test.rs' },
      position: { line: 1, character: 5 },
      newName: 'value'
    });

    // Assert
    expect(result).toBeNull();
    expect(mockParseDocument).toHaveBeenCalledWith('file:///test.rs', '');
  });

  it('should return null if new name is not a valid identifier', async () => {
    // Arrange
    mockParseDocument.mockReturnValue({
      ast: null,
      symbol: {
        name: 'x',
        range: {
          start: { line: 1, character: 5 },
          end: { line: 1, character: 8 }
        }
      }
    });

    mockIsValidIdentifier.mockReturnValue(false);

    // Act
    const connection = test.createTestServerConnection();
    server.start(connection);
    const result = await connection.sendRequest('textDocument/rename', {
      textDocument: { uri: 'file:///test.rs' },
      position: { line: 1, character: 5 },
      newName: 'fn'
    });

    // Assert
    expect(result).toBeNull();
    expect(mockIsValidIdentifier).toHaveBeenCalledWith('fn');
  });

  it('should return workspace edit with correct text edit for Rust', async () => {
    // Arrange
    mockParseDocument.mockReturnValue({
      ast: null,
      symbol: {
        name: 'x',
        range: {
          start: { line: 1, character: 5 },
          end: { line: 1, character: 8 }
        }
      }
    });

    mockIsValidIdentifier.mockReturnValue(true);

    // Act
    const connection = test.createTestServerConnection();
    server.start(connection);
    const result = await connection.sendRequest('textDocument/rename', {
      textDocument: { uri: 'file:///test.rs' },
      position: { line: 1, character: 5 },
      newName: 'value'
    });

    // Assert
    expect(result).toEqual({
      changes: {
        'file:///test.rs': [
          {
            range: {
              start: { line: 1, character: 5 },
              end: { line: 1, character: 8 }
            },
            newText: 'value'
          }
        ]
      }
    });
    expect(mockParseDocument).toHaveBeenCalledWith('file:///test.rs', '');
  });

  it('should return workspace edit with correct text edit for TypeScript', async () => {
    // Arrange
    mockParseDocument.mockReturnValue({
      ast: null,
      symbol: {
        name: 'a',
        range: {
          start: { line: 1, character: 5 },
          end: { line: 1, character: 8 }
        }
      }
    });

    mockIsValidIdentifier.mockReturnValue(true);

    // Act
    const connection = test.createTestServerConnection();
    server.start(connection);
    const result = await connection.sendRequest('textDocument/rename', {
      textDocument: { uri: 'file:///test.ts' },
      position: { line: 1, character: 5 },
      newName: 'input'
    });

    // Assert
    expect(result).toEqual({
      changes: {
        'file:///test.ts': [
          {
            range: {
              start: { line: 1, character: 5 },
              end: { line: 1, character: 8 }
            },
            newText: 'input'
          }
        ]
      }
    });
    expect(mockParseDocument).toHaveBeenCalledWith('file:///test.ts', '');
  });

  it('should handle error in rename request', async () => {
    // Arrange
    mockParseDocument.mockImplementation(() => {
      throw new Error('Parse error');
    });

    // Act
    const connection = test.createTestServerConnection();
    server.start(connection);
    const result = await connection.sendRequest('textDocument/rename', {
      textDocument: { uri: 'file:///test.rs' },
      position: { line: 1, character: 5 },
      newName: 'value'
    });

    // Assert
    expect(result).toBeNull();
    expect(mockConnection.console.error).toHaveBeenCalledWith('Error in rename request:', expect.any(Error));
  });
});