// Diagnostic service worker - adding imports step by step
console.log('🚀 Diagnostic service worker starting...');

// Global error handlers for debugging
self.addEventListener('unhandledrejection', (event) => {
  console.error('🚨 Unhandled promise rejection:', event.reason);
  console.error('Stack:', event.reason?.stack);
});

self.addEventListener('error', (event) => {
  console.error('🚨 Service worker error:', event.error || event.message);
  console.error('Filename:', event.filename, 'Line:', event.lineno);
});

try {
  console.log('📦 Loading lib-utilities.js...');
  importScripts('../lib/lib-utilities.js');
  console.log('✅ lib-utilities.js loaded');
} catch (error) {
  console.error('❌ Failed to load lib-utilities.js:', error);
}

try {
  console.log('📦 Loading debug-config.js...');
  importScripts('../lib/debug-config.js');
  console.log('✅ debug-config.js loaded');
} catch (error) {
  console.error('❌ Failed to load debug-config.js:', error);
}

try {
  console.log('📦 Loading background-utilities.js...');
  importScripts('./background-utilities.js');
  console.log('✅ background-utilities.js loaded');
} catch (error) {
  console.error('❌ Failed to load background-utilities.js:', error);
}

try {
  console.log('📦 Loading download-queue.js...');
  importScripts('./download-queue.js');
  console.log('✅ download-queue.js loaded');
} catch (error) {
  console.error('❌ Failed to load download-queue.js:', error);
}

try {
  console.log('📦 Loading advanced-export-system.js...');
  importScripts('./advanced-export-system.js');
  console.log('✅ advanced-export-system.js loaded');
} catch (error) {
  console.error('❌ Failed to load advanced-export-system.js:', error);
}

try {
  console.log('📦 Loading batch-operations-manager.js...');
  importScripts('./batch-operations-manager.js');
  console.log('✅ batch-operations-manager.js loaded');
} catch (error) {
  console.error('❌ Failed to load batch-operations-manager.js:', error);
}

try {
  console.log('📦 Loading site-profile-manager.js...');
  importScripts('./site-profile-manager.js');
  console.log('✅ site-profile-manager.js loaded');
} catch (error) {
  console.error('❌ Failed to load site-profile-manager.js:', error);
}

// Basic installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('✅ Extension installed successfully');
});

console.log('✅ Diagnostic service worker initialized successfully');