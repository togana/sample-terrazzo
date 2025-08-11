#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputFile = 'design.tokens.json';
const outputFile = 'design.tokens.fixed.json';

// Configuration for token type fixes
const TYPE_FIX_RULES = [
  {
    name: 'fontFamily',
    condition: (key, token) => {
      return (
        (key.includes('Font Family') || key.includes('Family Sans') || key.includes('Family Mono')) && 
        token.$type === 'string' && 
        token.scopes && 
        token.scopes.includes('FONT_FAMILY')
      );
    },
    targetType: 'fontFamily'
  },
  // Add more rules here as needed
];

function addNewRule(ruleName, keyPatterns, currentType, targetType, scopeFilter = null) {
  const newRule = {
    name: ruleName,
    condition: (key, token) => {
      const keyMatches = keyPatterns.some(pattern => key.includes(pattern));
      const typeMatches = token.$type === currentType;
      const scopeMatches = scopeFilter ? (token.scopes && token.scopes.includes(scopeFilter)) : true;
      
      return keyMatches && typeMatches && scopeMatches;
    },
    targetType: targetType
  };
  
  TYPE_FIX_RULES.push(newRule);
  console.log(`✓ Added new rule: ${ruleName} (${keyPatterns.join(', ')} -> ${targetType})`);
}

function fixTokenTypes() {
  try {
    const data = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
    let fixedCount = 0;
    
    function processObject(obj, path = '') {
      for (const key in obj) {
        if (typeof obj[key] === 'object' && obj[key] !== null) {
          const currentPath = path ? `${path}.${key}` : key;
          
          // Apply all type fix rules
          for (const rule of TYPE_FIX_RULES) {
            if (rule.condition(key, obj[key])) {
              console.log(`✓ Fixing ${currentPath}: ${obj[key].$type} -> ${rule.targetType}`);
              obj[key].$type = rule.targetType;
              fixedCount++;
              break; // Apply only the first matching rule
            }
          }
          
          processObject(obj[key], currentPath);
        }
      }
    }
    
    processObject(data);
    
    fs.writeFileSync(outputFile, JSON.stringify(data, null, 2));
    console.log(`✓ Fixed ${fixedCount} token types and saved to ${outputFile}`);
    
  } catch (error) {
    console.error('Error fixing token types:', error.message);
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fixTokenTypes();
}

export { fixTokenTypes, addNewRule };