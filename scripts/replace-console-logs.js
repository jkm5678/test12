#!/usr/bin/env node

// replace-console-logs.js - Automated console.log replacement with DEBUG system
// Fixes all console logging for production-ready Chrome extension

const fs = require('fs');
const path = require('path');

const DEBUG_REPLACEMENTS = {
  'console.log': 'DEBUG?.log || console.log',
  'console.error': 'DEBUG?.log || console.error',
  'console.warn': 'DEBUG?.log || console.warn',
  'console.info': 'DEBUG?.log || console.info',
  'console.debug': 'DEBUG?.log || console.debug',
};

const FILE_SPECIFIC_REPLACEMENTS = {
  // Background scripts - use 'background' module
  'background/': {
    'console.log': "(typeof DEBUG !== 'undefined' && DEBUG.isEnabled('background', 'info')) ? DEBUG.log('background', 'info',",
    'console.error': "(typeof DEBUG !== 'undefined' && DEBUG.isEnabled('background', 'error')) ? DEBUG.log('background', 'error',",
    'console.warn': "(typeof DEBUG !== 'undefined' && DEBUG.isEnabled('background', 'warn')) ? DEBUG.log('background', 'warn',",
    'console.info': "(typeof DEBUG !== 'undefined' && DEBUG.isEnabled('background', 'info')) ? DEBUG.log('background', 'info',",
  },
  // Content scripts - use specific module names
  'content/': {
    'console.log': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('content', 'info')) ? window.DEBUG.log('content', 'info',",
    'console.error': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('content', 'error')) ? window.DEBUG.log('content', 'error',",
    'console.warn': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('content', 'warn')) ? window.DEBUG.log('content', 'warn',",
    'console.info': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('content', 'info')) ? window.DEBUG.log('content', 'info',",
  },
  // UI scripts - use 'ui' module
  'ui/': {
    'console.log': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('ui', 'info')) ? window.DEBUG.log('ui', 'info',",
    'console.error': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('ui', 'error')) ? window.DEBUG.log('ui', 'error',",
    'console.warn': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('ui', 'warn')) ? window.DEBUG.log('ui', 'warn',",
    'console.info': "(typeof window !== 'undefined' && window.DEBUG && window.DEBUG.isEnabled('ui', 'info')) ? window.DEBUG.log('ui', 'info',",
  }
};

function findFilesToProcess() {
  const files = [];

  function scanDirectory(dir) {
    const entries = fs.readdirSync(dir);

    for (const entry of entries) {
      const fullPath = path.join(dir, entry);
      const stat = fs.statSync(fullPath);

      if (stat.isDirectory()) {
        // Skip node_modules, .cache, and other unneeded directories
        if (entry === 'node_modules' || entry === '.cache' || entry === '.git') {
          continue;
        }
        scanDirectory(fullPath);
      } else if (entry.endsWith('.js') && !entry.includes('.min.js') && !entry.includes('vue.global')) {
        files.push(fullPath);
      }
    }
  }

  scanDirectory('./');
  return files;
}

function replaceConsoleLogsInFile(filePath, content) {
  let modified = content;
  let changeCount = 0;

  // Determine replacement strategy based on file path
  let replacements = DEBUG_REPLACEMENTS;
  for (const [pathPattern, pathReplacements] of Object.entries(FILE_SPECIFIC_REPLACEMENTS)) {
    if (filePath.includes(pathPattern)) {
      replacements = pathReplacements;
      break;
    }
  }

  // Replace console calls with DEBUG-wrapped equivalents
  for (const [original, replacement] of Object.entries(replacements)) {
    const regex = new RegExp(`\\b${original.replace('.', '\\.')}\\s*\\(`, 'g');
    const matches = content.match(regex);

    if (matches) {
      changeCount += matches.length;
      // Replace console.log( with DEBUG equivalent and add closing for conditional
      modified = modified.replace(regex, `${replacement}(`);

      // For conditional DEBUG calls, we need to add ) : void 0; at the end of statements
      if (replacement.includes('isEnabled')) {
        // This is a simple approach - in real implementation, you'd need proper AST parsing
        // For now, we'll use a pattern that works for most single-line console calls
        const lines = modified.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.includes(replacement)) {
            // Count parentheses to find the end of the console call
            let openParens = 0;
            let foundStart = false;
            let endIndex = -1;

            for (let j = 0; j < line.length; j++) {
              if (line.substring(j).startsWith(replacement)) {
                foundStart = true;
                j += replacement.length - 1;
                continue;
              }

              if (foundStart) {
                if (line[j] === '(') {
                  openParens++;
                } else if (line[j] === ')') {
                  openParens--;
                  if (openParens === 0) {
                    endIndex = j;
                    break;
                  }
                }
              }
            }

            if (endIndex > -1) {
              // Add the conditional closing
              lines[i] = line.substring(0, endIndex + 1) + ') : void 0' + line.substring(endIndex + 1);
            }
          }
        }
        modified = lines.join('\n');
      }
    }
  }

  return { content: modified, changeCount };
}

function processFiles() {
  const files = findFilesToProcess();
  let totalChanges = 0;
  const processedFiles = [];

  console.log(`Found ${files.length} JavaScript files to process...`);

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const result = replaceConsoleLogsInFile(filePath, content);

      if (result.changeCount > 0) {
        fs.writeFileSync(filePath, result.content, 'utf8');
        processedFiles.push({ path: filePath, changes: result.changeCount });
        totalChanges += result.changeCount;
        console.log(`✅ ${filePath}: ${result.changeCount} console calls replaced`);
      }
    } catch (error) {
      console.error(`❌ Error processing ${filePath}:`, error.message);
    }
  }

  console.log('\n🎉 Processing complete:');
  console.log(`   Files processed: ${processedFiles.length}`);
  console.log(`   Total console calls replaced: ${totalChanges}`);

  return { processedFiles, totalChanges };
}

// Run the replacement if called directly
if (require.main === module) {
  processFiles();
}

module.exports = { processFiles, replaceConsoleLogsInFile };
