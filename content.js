// content.js - Content script that runs on AI chat pages

// IMMEDIATE LOGGING - This should appear as soon as script loads
console.log('🚀 AI Code Organizer content script loaded!');
console.log('📍 Current URL:', window.location.href);
console.log('📄 Document ready state:', document.readyState);

let sidebarInjected = false;
let extractedFiles = [];
let observer = null;

// Initialize the extension
function init() {
  console.log('✅ AI Code Organizer: Initializing...');
  console.log('📊 Starting injection process...');
  
  try {
    injectSidebar();
    console.log('✅ Sidebar injection completed');
  } catch (e) {
    console.error('❌ Sidebar injection failed:', e);
  }
  
  try {
    startObserving();
    console.log('✅ MutationObserver started');
  } catch (e) {
    console.error('❌ Observer start failed:', e);
  }
  
  console.log('🎉 Initialization complete!');
}

// Inject the sidebar into the page
function injectSidebar() {
  console.log('🔧 injectSidebar called');
  
  if (sidebarInjected) {
    console.log('⚠️ Sidebar already injected, skipping');
    return;
  }
  
  console.log('📝 Creating sidebar element...');
  const sidebar = document.createElement('div');
  sidebar.id = 'ai-code-sidebar';
  sidebar.innerHTML = `
    <div class="sidebar-header">
      <h3>📁 AI Code Organizer</h3>
      <button id="sidebar-close" title="Close">×</button>
    </div>
    
    <div class="sidebar-tabs">
      <button class="tab-btn active" data-tab="extracted">AI Code</button>
      <button class="tab-btn" data-tab="local">Local Files</button>
    </div>
    
    <div class="sidebar-content">
      <!-- Extracted Code Tab -->
      <div class="tab-panel active" id="extracted-panel">
        <div class="controls">
          <button id="refresh-code">🔄 Scan Page</button>
          <button id="clear-code">🗑️ Clear</button>
        </div>
        <div id="file-tree"></div>
        <div class="actions">
          <button id="download-zip">📦 Download ZIP</button>
          <button id="copy-tree">📋 Copy Tree</button>
        </div>
      </div>
      
      <!-- Local Files Tab -->
      <div class="tab-panel" id="local-panel">
        <div class="drop-zone" id="drop-zone">
          <p>📂 Drop files or folders here</p>
          <p class="hint">or click to browse</p>
          <input type="file" id="file-input" multiple webkitdirectory directory hidden>
          <input type="file" id="file-input-single" multiple hidden>
        </div>
        <div id="local-file-tree"></div>
        <div class="actions">
          <button id="insert-context">📝 Insert to Chat</button>
          <button id="clear-local">🗑️ Clear</button>
        </div>
      </div>
    </div>
    
    <!-- File Editor Modal -->
    <div id="file-editor-modal" class="modal hidden">
      <div class="modal-content">
        <div class="modal-header">
          <h4 id="editor-filename"></h4>
          <button id="close-editor">×</button>
        </div>
        <textarea id="file-editor-textarea"></textarea>
        <div class="modal-actions">
          <button id="save-edit">💾 Save</button>
          <button id="download-file">⬇️ Download</button>
        </div>
      </div>
    </div>
  `;
  
  console.log('➕ Appending sidebar to document.body...');
  document.body.appendChild(sidebar);
  sidebarInjected = true;
  console.log('✅ Sidebar appended successfully, ID:', sidebar.id);
  
  console.log('🎯 Attaching event listeners...');
  attachSidebarListeners();
  console.log('✅ Event listeners attached');
}

// Attach event listeners to sidebar elements
function attachSidebarListeners() {
  // Close button
  document.getElementById('sidebar-close')?.addEventListener('click', () => {
    document.getElementById('ai-code-sidebar').classList.remove('visible');
    chrome.storage.local.set({ sidebarVisible: false });
  });
  
  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      
      e.target.classList.add('active');
      const tabId = e.target.dataset.tab;
      document.getElementById(`${tabId}-panel`).classList.add('active');
    });
  });
  
  // Refresh code button
  document.getElementById('refresh-code')?.addEventListener('click', scanPageForCode);
  
  // Clear code button
  document.getElementById('clear-code')?.addEventListener('click', () => {
    extractedFiles = [];
    renderFileTree();
  });
  
  // Download ZIP button
  document.getElementById('download-zip')?.addEventListener('click', downloadAsZip);
  
  // Copy tree button
  document.getElementById('copy-tree')?.addEventListener('click', copyTreeToClipboard);
  
  // Drop zone for local files
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const fileInputSingle = document.getElementById('file-input-single');
  
  dropZone?.addEventListener('click', (e) => {
    if (e.shiftKey) {
      fileInputSingle.click();
    } else {
      fileInput.click();
    }
  });
  
  dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  
  dropZone?.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });
  
  dropZone?.addEventListener('drop', handleFileDrop);
  
  fileInput?.addEventListener('change', handleFileSelect);
  fileInputSingle?.addEventListener('change', handleFileSelect);
  
  // Clear local files
  document.getElementById('clear-local')?.addEventListener('click', clearLocalFiles);
  
  // Insert to chat
  document.getElementById('insert-context')?.addEventListener('click', insertToChat);
  
  // Editor modal
  document.getElementById('close-editor')?.addEventListener('click', closeEditor);
  document.getElementById('save-edit')?.addEventListener('click', saveEdit);
  document.getElementById('download-file')?.addEventListener('click', downloadCurrentFile);
}

// Start observing the page for new code blocks
function startObserving() {
  if (observer) observer.disconnect();
  
  observer = new MutationObserver((mutations) => {
    // Auto-scan when new content appears
    const hasNewContent = mutations.some(m => 
      m.addedNodes.length > 0 && 
      Array.from(m.addedNodes).some(node => 
        node.nodeType === 1 && (
          node.querySelector?.('pre code') || 
          node.querySelector?.('pre') ||
          node.tagName === 'PRE'
        )
      )
    );
    
    if (hasNewContent) {
      setTimeout(scanPageForCode, 500);
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Scan the page for code blocks
function scanPageForCode() {
  console.log('Scanning page for code blocks...');
  const newFiles = extractCodeBlocks();
  
  if (newFiles.length > 0) {
    extractedFiles = mergeFiles(extractedFiles, newFiles);
    renderFileTree();
    showNotification(`Found ${newFiles.length} code block(s)`);
  }
}

// Extract code blocks from the page
function extractCodeBlocks() {
  const files = [];
  const codeBlocks = document.querySelectorAll('pre code, pre');
  
  codeBlocks.forEach((block, index) => {
    let code = block.textContent || '';
    if (!code.trim()) return;
    
    // Detect language
    const language = detectLanguage(block);
    
    // Try to infer filename from context
    const filename = inferFilename(block, language, index);
    
    // Detect if this is part of a file structure
    const path = inferPath(block, filename);
    
    files.push({
      path: path,
      filename: filename,
      content: code,
      language: language,
      size: new Blob([code]).size,
      timestamp: Date.now()
    });
  });
  
  return files;
}

// Detect programming language from code block
function detectLanguage(block) {
  // Check class names
  const classes = block.className || block.parentElement?.className || '';
  
  // Common patterns
  const langPatterns = {
    'javascript': /\b(js|javascript)\b/i,
    'typescript': /\b(ts|typescript)\b/i,
    'html': /\bhtml\b/i,
    'css': /\bcss\b/i,
    'json': /\bjson\b/i,
    'python': /\b(py|python)\b/i,
    'jsx': /\b(jsx|react)\b/i,
    'tsx': /\b(tsx)\b/i
  };
  
  for (const [lang, pattern] of Object.entries(langPatterns)) {
    if (pattern.test(classes)) return lang;
  }
  
  // Check content patterns
  const content = block.textContent || '';
  if (content.includes('<!DOCTYPE html') || content.includes('<html')) return 'html';
  if (content.trim().startsWith('{') && content.includes(':')) return 'json';
  if (content.includes('function ') || content.includes('const ') || content.includes('let ')) return 'javascript';
  if (content.includes('def ') && content.includes(':')) return 'python';
  
  return 'text';
}

// Infer filename from context
function inferFilename(block, language, index) {
  // Look for filename in surrounding text
  const contextText = getContextText(block);
  
  // Pattern 1: Explicit mentions like "manifest.json" or "Create file: index.html"
  const explicitMatch = contextText.match(/(?:file|create|save|name|called)?\s*:?\s*`?([a-zA-Z0-9_\-\.\/]+\.(js|html|css|json|py|jsx|tsx|ts))`?/i);
  if (explicitMatch) {
    return explicitMatch[1].split('/').pop();
  }
  
  // Pattern 2: Code comments with filenames
  const content = block.textContent || '';
  const commentMatch = content.match(/(?:\/\/|#|\/\*)\s*([a-zA-Z0-9_\-\.]+\.(js|html|css|json|py|jsx|tsx|ts))/);
  if (commentMatch) {
    return commentMatch[1];
  }
  
  // Pattern 3: Well-known defaults
  const defaults = {
    'json': () => {
      if (content.includes('"manifest_version"')) return 'manifest.json';
      if (content.includes('"name"') && content.includes('"version"')) return 'package.json';
      return 'config.json';
    },
    'html': () => {
      if (content.includes('<!DOCTYPE html')) return 'index.html';
      if (contextText.includes('popup')) return 'popup.html';
      return 'index.html';
    },
    'javascript': () => {
      if (contextText.includes('background')) return 'background.js';
      if (contextText.includes('content')) return 'content.js';
      if (contextText.includes('popup')) return 'popup.js';
      if (content.includes('chrome.runtime')) return 'background.js';
      return `script${index}.js`;
    },
    'css': () => {
      if (contextText.includes('sidebar')) return 'sidebar.css';
      if (contextText.includes('popup')) return 'popup.css';
      return 'style.css';
    }
  };
  
  if (defaults[language]) {
    return defaults[language]();
  }
  
  // Fallback
  const extensions = {
    'javascript': 'js',
    'typescript': 'ts',
    'jsx': 'jsx',
    'tsx': 'tsx',
    'python': 'py',
    'html': 'html',
    'css': 'css',
    'json': 'json'
  };
  
  return `file${index}.${extensions[language] || 'txt'}`;
}

// Get surrounding text context
function getContextText(element) {
  let context = '';
  
  // Check previous siblings
  let prev = element.parentElement?.previousElementSibling;
  for (let i = 0; i < 3 && prev; i++) {
    context = prev.textContent + ' ' + context;
    prev = prev.previousElementSibling;
  }
  
  // Check parent text
  const parent = element.parentElement;
  if (parent) {
    context += ' ' + parent.textContent;
  }
  
  return context.toLowerCase();
}

// Infer file path
function inferPath(block, filename) {
  const contextText = getContextText(block);
  
  // Look for path mentions
  const pathMatch = contextText.match(/([a-zA-Z0-9_\-]+\/)+[a-zA-Z0-9_\-\.]+/);
  if (pathMatch) {
    const fullPath = pathMatch[0];
    if (fullPath.endsWith(filename)) {
      return fullPath;
    }
  }
  
  // Infer from filename
  if (filename.includes('popup')) return `popup/${filename}`;
  if (filename.includes('content')) return `content/${filename}`;
  if (filename.includes('background')) return `background/${filename}`;
  
  return filename;
}

// Merge new files with existing ones
function mergeFiles(existing, newFiles) {
  const merged = [...existing];
  
  newFiles.forEach(newFile => {
    const existingIndex = merged.findIndex(f => f.path === newFile.path);
    if (existingIndex >= 0) {
      // Update if content changed
      if (merged[existingIndex].content !== newFile.content) {
        merged[existingIndex] = newFile;
      }
    } else {
      merged.push(newFile);
    }
  });
  
  return merged;
}

// Render file tree in the sidebar
function renderFileTree() {
  const container = document.getElementById('file-tree');
  if (!container) return;
  
  if (extractedFiles.length === 0) {
    container.innerHTML = '<p class="empty-state">No code blocks detected yet.<br>Click "Scan Page" or wait for AI responses.</p>';
    return;
  }
  
  // Build tree structure
  const tree = buildTree(extractedFiles);
  container.innerHTML = renderTree(tree);
  
  // Attach click handlers
  container.querySelectorAll('.file-item').forEach(item => {
    item.addEventListener('click', () => {
      const path = item.dataset.path;
      const file = extractedFiles.find(f => f.path === path);
      if (file) openEditor(file);
    });
  });
}

// Build tree structure from flat file list
function buildTree(files) {
  const root = {};
  
  files.forEach(file => {
    const parts = file.path.split('/');
    let current = root;
    
    parts.forEach((part, index) => {
      if (index === parts.length - 1) {
        // File
        if (!current.__files) current.__files = [];
        current.__files.push(file);
      } else {
        // Directory
        if (!current[part]) current[part] = {};
        current = current[part];
      }
    });
  });
  
  return root;
}

// Render tree structure as HTML
function renderTree(tree, level = 0) {
  let html = '';
  
  // Render directories
  Object.keys(tree).filter(k => k !== '__files').forEach(dir => {
    html += `
      <div class="folder-item" style="padding-left: ${level * 15}px">
        <span class="folder-icon">📁</span> ${dir}
      </div>
    `;
    html += renderTree(tree[dir], level + 1);
  });
  
  // Render files
  if (tree.__files) {
    tree.__files.forEach(file => {
      const icon = getFileIcon(file.language);
      const size = formatSize(file.size);
      html += `
        <div class="file-item" data-path="${file.path}" style="padding-left: ${level * 15}px">
          <span class="file-icon">${icon}</span>
          <span class="file-name">${file.filename}</span>
          <span class="file-size">${size}</span>
        </div>
      `;
    });
  }
  
  return html;
}

// Get icon for file type
function getFileIcon(language) {
  const icons = {
    'javascript': '📜',
    'typescript': '📘',
    'html': '🌐',
    'css': '🎨',
    'json': '⚙️',
    'python': '🐍',
    'jsx': '⚛️',
    'tsx': '⚛️'
  };
  return icons[language] || '📄';
}

// Format file size
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Open file editor
let currentEditingFile = null;

function openEditor(file) {
  currentEditingFile = file;
  const modal = document.getElementById('file-editor-modal');
  const textarea = document.getElementById('file-editor-textarea');
  const filename = document.getElementById('editor-filename');
  
  filename.textContent = file.path;
  textarea.value = file.content;
  modal.classList.remove('hidden');
}

function closeEditor() {
  document.getElementById('file-editor-modal').classList.add('hidden');
  currentEditingFile = null;
}

function saveEdit() {
  if (!currentEditingFile) return;
  
  const newContent = document.getElementById('file-editor-textarea').value;
  const file = extractedFiles.find(f => f.path === currentEditingFile.path);
  if (file) {
    file.content = newContent;
    file.size = new Blob([newContent]).size;
    renderFileTree();
    showNotification('File updated');
  }
  closeEditor();
}

function downloadCurrentFile() {
  if (!currentEditingFile) return;
  
  const blob = new Blob([currentEditingFile.content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = currentEditingFile.filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Download as ZIP
async function downloadAsZip() {
  if (extractedFiles.length === 0) {
    showNotification('No files to download', 'error');
    return;
  }
  
  try {
    const zip = await createZip(extractedFiles);
    const blob = new Blob([zip], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-project-${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('ZIP downloaded successfully');
  } catch (error) {
    console.error('ZIP creation failed:', error);
    showNotification('Failed to create ZIP', 'error');
  }
}

// Create ZIP file (client-side)
async function createZip(files) {
  // Simple ZIP implementation
  const encoder = new TextEncoder();
  const chunks = [];
  
  let offset = 0;
  const centralDirectory = [];
  
  for (const file of files) {
    const content = encoder.encode(file.content);
    const filename = encoder.encode(file.path);
    
    // Local file header
    const localHeader = new Uint8Array(30 + filename.length);
    const view = new DataView(localHeader.buffer);
    
    view.setUint32(0, 0x04034b50, true); // Signature
    view.setUint16(4, 20, true); // Version needed
    view.setUint16(6, 0, true); // Flags
    view.setUint16(8, 0, true); // Compression method (none)
    view.setUint16(10, 0, true); // Mod time
    view.setUint16(12, 0, true); // Mod date
    view.setUint32(14, crc32(content), true); // CRC32
    view.setUint32(18, content.length, true); // Compressed size
    view.setUint32(22, content.length, true); // Uncompressed size
    view.setUint16(26, filename.length, true); // Filename length
    view.setUint16(28, 0, true); // Extra field length
    
    localHeader.set(filename, 30);
    
    chunks.push(localHeader);
    chunks.push(content);
    
    // Store for central directory
    centralDirectory.push({
      filename,
      content,
      offset,
      crc: crc32(content)
    });
    
    offset += localHeader.length + content.length;
  }
  
  // Central directory
  const centralDirStart = offset;
  for (const entry of centralDirectory) {
    const header = new Uint8Array(46 + entry.filename.length);
    const view = new DataView(header.buffer);
    
    view.setUint32(0, 0x02014b50, true); // Signature
    view.setUint16(4, 20, true); // Version made by
    view.setUint16(6, 20, true); // Version needed
    view.setUint16(8, 0, true); // Flags
    view.setUint16(10, 0, true); // Compression
    view.setUint16(12, 0, true); // Mod time
    view.setUint16(14, 0, true); // Mod date
    view.setUint32(16, entry.crc, true); // CRC32
    view.setUint32(20, entry.content.length, true); // Compressed size
    view.setUint32(24, entry.content.length, true); // Uncompressed size
    view.setUint16(28, entry.filename.length, true); // Filename length
    view.setUint16(30, 0, true); // Extra field length
    view.setUint16(32, 0, true); // Comment length
    view.setUint16(34, 0, true); // Disk number
    view.setUint16(36, 0, true); // Internal attributes
    view.setUint32(38, 0, true); // External attributes
    view.setUint32(42, entry.offset, true); // Relative offset
    
    header.set(entry.filename, 46);
    chunks.push(header);
    offset += header.length;
  }
  
  // End of central directory
  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  
  eocdView.setUint32(0, 0x06054b50, true); // Signature
  eocdView.setUint16(4, 0, true); // Disk number
  eocdView.setUint16(6, 0, true); // Central dir disk
  eocdView.setUint16(8, centralDirectory.length, true); // Entries on this disk
  eocdView.setUint16(10, centralDirectory.length, true); // Total entries
  eocdView.setUint32(12, offset - centralDirStart, true); // Central dir size
  eocdView.setUint32(16, centralDirStart, true); // Central dir offset
  eocdView.setUint16(20, 0, true); // Comment length
  
  chunks.push(eocd);
  
  // Combine all chunks
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(totalLength);
  let position = 0;
  for (const chunk of chunks) {
    result.set(chunk, position);
    position += chunk.length;
  }
  
  return result;
}

// CRC32 calculation
function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc = crc32Table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return crc ^ 0xFFFFFFFF;
}

// CRC32 lookup table
const crc32Table = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  return table;
})();

// Copy tree to clipboard
function copyTreeToClipboard() {
  const tree = generateTreeString(extractedFiles);
  navigator.clipboard.writeText(tree).then(() => {
    showNotification('Tree copied to clipboard');
  });
}

function generateTreeString(files) {
  const tree = buildTree(files);
  let output = 'Project Structure:\n\n';
  
  function renderNode(node, prefix = '') {
    const dirs = Object.keys(node).filter(k => k !== '__files');
    const filesInNode = node.__files || [];
    
    dirs.forEach((dir, index) => {
      const isLast = index === dirs.length - 1 && filesInNode.length === 0;
      output += `${prefix}${isLast ? '└── ' : '├── '}${dir}/\n`;
      renderNode(node[dir], prefix + (isLast ? '    ' : '│   '));
    });
    
    filesInNode.forEach((file, index) => {
      const isLast = index === filesInNode.length - 1;
      output += `${prefix}${isLast ? '└── ' : '├── '}${file.filename}\n`;
    });
  }
  
  renderNode(tree);
  return output;
}

// Local file handling
let localFiles = [];

function handleFileDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('drop-zone').classList.remove('dragover');
  
  const items = e.dataTransfer.items;
  const promises = [];
  
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.kind === 'file') {
      const entry = item.webkitGetAsEntry();
      if (entry) {
        promises.push(processEntry(entry, ''));
      }
    }
  }
  
  Promise.all(promises).then(() => {
    renderLocalFileTree();
    showNotification(`Loaded ${localFiles.length} file(s)`);
  });
}

function handleFileSelect(e) {
  const files = Array.from(e.target.files);
  
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (event) => {
      localFiles.push({
        path: file.webkitRelativePath || file.name,
        filename: file.name,
        content: event.target.result,
        size: file.size,
        type: file.type
      });
      renderLocalFileTree();
    };
    reader.readAsText(file);
  });
}

async function processEntry(entry, path) {
  if (entry.isFile) {
    return new Promise((resolve) => {
      entry.file(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          localFiles.push({
            path: path + file.name,
            filename: file.name,
            content: e.target.result,
            size: file.size,
            type: file.type
          });
          resolve();
        };
        reader.readAsText(file);
      });
    });
  } else if (entry.isDirectory) {
    const reader = entry.createReader();
    return new Promise((resolve) => {
      reader.readEntries(entries => {
        Promise.all(entries.map(e => processEntry(e, path + entry.name + '/'))).then(resolve);
      });
    });
  }
}

function renderLocalFileTree() {
  const container = document.getElementById('local-file-tree');
  if (!container) return;
  
  if (localFiles.length === 0) {
    container.innerHTML = '';
    return;
  }
  
  const tree = buildTree(localFiles);
  container.innerHTML = '<div class="local-files-header">Loaded Files:</div>' + renderLocalTree(tree);
  
  // Attach selection handlers
  container.querySelectorAll('.local-file-item').forEach(item => {
    item.addEventListener('click', () => {
      item.classList.toggle('selected');
    });
  });
}

function renderLocalTree(tree, level = 0) {
  let html = '';
  
  Object.keys(tree).filter(k => k !== '__files').forEach(dir => {
    html += `
      <div class="local-folder-item" style="padding-left: ${level * 15}px">
        <span class="folder-icon">📁</span> ${dir}
      </div>
    `;
    html += renderLocalTree(tree[dir], level + 1);
  });
  
  if (tree.__files) {
    tree.__files.forEach(file => {
      const icon = getFileIcon(detectLanguageFromFilename(file.filename));
      const size = formatSize(file.size);
      html += `
        <div class="local-file-item" data-path="${file.path}" style="padding-left: ${level * 15}px">
          <input type="checkbox" class="file-checkbox">
          <span class="file-icon">${icon}</span>
          <span class="file-name">${file.filename}</span>
          <span class="file-size">${size}</span>
        </div>
      `;
    });
  }
  
  return html;
}

function detectLanguageFromFilename(filename) {
  const ext = filename.split('.').pop().toLowerCase();
  const map = {
    'js': 'javascript',
    'ts': 'typescript',
    'jsx': 'jsx',
    'tsx': 'tsx',
    'html': 'html',
    'css': 'css',
    'json': 'json',
    'py': 'python'
  };
  return map[ext] || 'text';
}

function clearLocalFiles() {
  localFiles = [];
  renderLocalFileTree();
}

function insertToChat() {
  const selected = document.querySelectorAll('.local-file-item input:checked');
  if (selected.length === 0) {
    showNotification('No files selected', 'error');
    return;
  }
  
  let context = '# Project Context\n\n';
  
  selected.forEach(checkbox => {
    const path = checkbox.parentElement.dataset.path;
    const file = localFiles.find(f => f.path === path);
    if (file) {
      context += `## ${file.path}\n\`\`\`\n${file.content}\n\`\`\`\n\n`;
    }
  });
  
  // Find and insert into chat input
  const chatInput = findChatInput();
  if (chatInput) {
    chatInput.value = context + '\n\n' + (chatInput.value || '');
    chatInput.focus();
    showNotification('Context inserted into chat');
  } else {
    // Copy to clipboard as fallback
    navigator.clipboard.writeText(context).then(() => {
      showNotification('Context copied to clipboard (paste into chat)');
    });
  }
}

function findChatInput() {
  // Try to find the chat input field on various AI platforms
  const selectors = [
    'textarea[placeholder*="message"]',
    'textarea[placeholder*="Message"]',
    'textarea[id*="prompt"]',
    'div[contenteditable="true"]',
    'textarea'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element && element.offsetParent !== null) {
      return element;
    }
  }
  
  return null;
}

// Show notification
function showNotification(message, type = 'success') {
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleSidebar') {
    const sidebar = document.getElementById('ai-code-sidebar');
    if (sidebar) {
      sidebar.classList.toggle('visible');
      const isVisible = sidebar.classList.contains('visible');
      chrome.storage.local.set({ sidebarVisible: isVisible });
    }
  }
  
  if (request.action === 'showSidebar') {
    const sidebar = document.getElementById('ai-code-sidebar');
    if (sidebar) {
      sidebar.classList.add('visible');
    }
  }
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Auto-show sidebar on first load
setTimeout(() => {
  chrome.storage.local.get(['sidebarVisible'], (result) => {
    if (result.sidebarVisible !== false) {
      document.getElementById('ai-code-sidebar')?.classList.add('visible');
    }
  });
}, 1000);
