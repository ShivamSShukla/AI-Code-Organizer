// popup.js - Controls for the extension popup

document.addEventListener('DOMContentLoaded', () => {
  const toggleSidebarBtn = document.getElementById('toggle-sidebar');
  const clearDataBtn = document.getElementById('clear-data');
  const statusEl = document.getElementById('status');
  const fileCountEl = document.getElementById('file-count');

  // Check if we're on a supported AI platform
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const currentTab = tabs[0];
    const aiPlatforms = [
      'chat.openai.com',
      'claude.ai',
      'gemini.google.com',
      'copilot.microsoft.com',
      'poe.com'
    ];

    const isAIPlatform = aiPlatforms.some(platform => 
      currentTab.url?.includes(platform)
    );

    if (isAIPlatform) {
      statusEl.textContent = 'Active';
      statusEl.className = 'status active';
    } else {
      statusEl.textContent = 'Inactive';
      statusEl.className = 'status inactive';
      toggleSidebarBtn.disabled = true;
      toggleSidebarBtn.style.opacity = '0.5';
      toggleSidebarBtn.title = 'Navigate to an AI chat platform to use this feature';
    }
  });

  // Get current project stats
  chrome.storage.local.get(['currentProject'], (result) => {
    if (result.currentProject && result.currentProject.files) {
      fileCountEl.textContent = result.currentProject.files.length;
    }
  });

  // Toggle sidebar
  toggleSidebarBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'openSidebar' });
    window.close();
  });

  // Clear all data
  clearDataBtn.addEventListener('click', () => {
    if (confirm('Clear all extracted code and local files? This cannot be undone.')) {
      chrome.storage.local.clear(() => {
        fileCountEl.textContent = '0';
        showMessage('All data cleared');
      });
    }
  });

  function showMessage(text) {
    const msg = document.createElement('div');
    msg.textContent = text;
    msg.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #0e639c;
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      font-size: 13px;
      z-index: 1000;
    `;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 2000);
  }
});
