#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function parseErrorMessage(errorText) {
  // Parse Terrazzo error messages to extract useful information
  const errorPattern = /Invalid alias: expected \$type: (\w+), received \$type: (\w+)/;
  const pathPattern = /\/[^:]+:(\d+):(\d+)/;
  const tokenRefPattern = /\{([^}]+)\}/;
  const contextPattern = /fontFamily": "\{([^}]+)\}"/;
  
  const errorMatch = errorText.match(errorPattern);
  const pathMatch = errorText.match(pathPattern);
  const tokenRefMatch = errorText.match(tokenRefPattern) || errorText.match(contextPattern);
  
  if (!errorMatch) {
    throw new Error('Could not parse error message');
  }
  
  return {
    expectedType: errorMatch[1],
    receivedType: errorMatch[2],
    lineNumber: pathMatch ? parseInt(pathMatch[1]) : null,
    columnNumber: pathMatch ? parseInt(pathMatch[2]) : null,
    tokenReference: tokenRefMatch ? tokenRefMatch[1] : null
  };
}

function findTokenByReference(data, reference) {
  const parts = reference.split('.');
  let current = data;
  let foundPath = [];
  
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
      foundPath.push(part);
    } else {
      break;
    }
  }
  
  return { token: current, path: foundPath };
}

function suggestFixRule(errorInfo) {
  const { expectedType, receivedType, tokenReference } = errorInfo;
  
  if (!tokenReference) {
    return null;
  }
  
  try {
    const data = JSON.parse(fs.readFileSync('design.tokens.json', 'utf8'));
    const { token, path: tokenPath } = findTokenByReference(data, tokenReference);
    
    if (!token || typeof token !== 'object') {
      // Try to infer from the token reference itself
      const parts = tokenReference.split('.');
      const keyName = parts[parts.length - 1];
      
      return {
        ruleName: `fix_${expectedType}_from_${receivedType}`,
        keyPatterns: [keyName],
        currentType: receivedType,
        targetType: expectedType,
        scopeFilter: expectedType === 'fontFamily' ? 'FONT_FAMILY' : null,
        example: {
          tokenReference: tokenReference,
          inferredKeyName: keyName
        }
      };
    }
    
    // Analyze the token to suggest patterns
    const keyName = tokenPath[tokenPath.length - 1];
    const parentPath = tokenPath.slice(0, -1).join('.');
    
    const suggestion = {
      ruleName: `fix_${expectedType}_from_${receivedType}`,
      keyPatterns: [keyName],
      currentType: receivedType,
      targetType: expectedType,
      scopeFilter: token.scopes ? token.scopes[0] : null,
      example: {
        tokenPath: tokenPath.join('.'),
        parentPath: parentPath,
        keyName: keyName,
        token: token
      }
    };
    
    return suggestion;
  } catch (error) {
    console.error('Error reading tokens file:', error.message);
    return null;
  }
}

function generateFixCode(suggestion) {
  const { ruleName, keyPatterns, currentType, targetType, scopeFilter } = suggestion;
  
  return `
// Auto-generated rule for ${ruleName}
addNewRule(
  '${ruleName}',
  ${JSON.stringify(keyPatterns)},
  '${currentType}',
  '${targetType}'${scopeFilter ? `,\n  '${scopeFilter}'` : ''}
);`;
}

function main() {
  const errorText = process.argv[2];
  if (!errorText) {
    console.error('Usage: node analyze-token-error.js "error message"');
    process.exit(1);
  }
  
  try {
    console.log('🔍 Analyzing error message...');
    const errorInfo = parseErrorMessage(errorText);
    console.log('📋 Error details:', errorInfo);
    
    const suggestion = suggestFixRule(errorInfo);
    if (suggestion) {
      console.log('💡 Suggested fix:');
      console.log(generateFixCode(suggestion));
      console.log('\n📄 Example token:', JSON.stringify(suggestion.example, null, 2));
    } else {
      console.log('❌ Could not generate automatic fix suggestion');
      console.log('Manual intervention required');
    }
    
  } catch (error) {
    console.error('❌ Error analyzing token error:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { parseErrorMessage, suggestFixRule, generateFixCode };