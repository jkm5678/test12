// Minimal service worker for debugging
console.log('🚀 Service worker starting...');

// Basic installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('✅ Extension installed successfully');
});

// Basic message handler
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('📩 Message received:', request);
  sendResponse({ success: true, message: 'Service worker is working' });
  return true;
});

// Extension icon click handler
chrome.action.onClicked.addListener((tab) => {
  console.log('🖱️ Extension icon clicked on tab:', tab.url);
});

console.log('✅ Service worker initialized successfully');