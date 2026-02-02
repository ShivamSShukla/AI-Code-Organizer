// background.js - Service Worker for Chrome Extension

chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Code Organizer installed');
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'saveProject') {
    // Store project data
    chrome.storage.local.set({ 
      currentProject: request.project 
    }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'getProject') {
    chrome.storage.local.get(['currentProject'], (result) => {
      sendResponse({ project: result.currentProject });
    });
    return true;
  }

  if (request.action === 'clearProject') {
    chrome.storage.local.remove(['currentProject'], () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (request.action === 'openSidebar') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleSidebar' });
      }
    });
    return true;
  }
});

// Listen for tab updates to re-inject content script if needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const aiPlatforms = [
      'chat.openai.com',
      'claude.ai',
      'gemini.google.com',
      'copilot.microsoft.com',
      'poe.com'
    ];
    
    if (aiPlatforms.some(platform => tab.url.includes(platform))) {
      chrome.storage.local.get(['sidebarVisible'], (result) => {
        if (result.sidebarVisible) {
          chrome.tabs.sendMessage(tabId, { action: 'showSidebar' });
        }
      });
    }
  }
});
