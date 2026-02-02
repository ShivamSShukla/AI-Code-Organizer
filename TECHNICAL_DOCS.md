# Technical Documentation - AI Code Organizer

## Architecture Overview

This Chrome extension uses Manifest V3 architecture with three main components:

1. **Background Service Worker** (`background.js`) - Manages extension lifecycle and inter-component messaging
2. **Content Scripts** (`content.js`) - Injected into AI chat pages to detect and extract code
3. **Popup Interface** (`popup.html/js`) - User-facing controls for the extension

## Component Deep Dive

### 1. Manifest Configuration (manifest.json)

**Key Decisions:**
- **Manifest V3**: Uses modern service worker instead of background pages
- **Host Permissions**: Explicitly lists supported AI platforms for user transparency
- **Content Scripts**: Auto-inject on AI platforms at `document_idle` for performance
- **Web Accessible Resources**: Required for injecting sidebar HTML

**Permission Rationale:**
```json
"permissions": [
  "activeTab",    // Access current tab to inject sidebar
  "storage",      // Persist extracted files locally
  "scripting"     // Dynamic script injection if needed
]
```

### 2. Background Service Worker (background.js)

**Purpose:** Central message hub and state manager

**Key Functions:**

```javascript
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Handles:
  // - saveProject: Store extracted files
  // - getProject: Retrieve saved data
  // - clearProject: Reset state
  // - openSidebar: Toggle UI
})
```

**State Management:**
- Uses `chrome.storage.local` for persistence
- Survives tab closes and refreshes
- No server synchronization (privacy-first)

**Tab Monitoring:**
- Listens to `tabs.onUpdated` 
- Re-injects sidebar on page reloads if it was visible
- Ensures consistent user experience

### 3. Content Script (content.js)

This is the core of the extension - 1000+ lines of logic.

#### 3.1 Initialization Flow

```
Document Load → init() → injectSidebar() → startObserving()
```

**injectSidebar():**
- Creates DOM structure for sidebar
- Injects into page with high z-index (999999)
- Attaches all event listeners
- Self-contained HTML/CSS/JS

#### 3.2 Code Detection System

**MutationObserver Pattern:**
```javascript
observer = new MutationObserver((mutations) => {
  const hasNewContent = mutations.some(m => 
    // Check for new <pre><code> blocks
  );
  if (hasNewContent) {
    setTimeout(scanPageForCode, 500); // Debounce
  }
});
```

**Why this works:**
- AI platforms dynamically inject responses
- Observer triggers on DOM changes
- 500ms debounce prevents excessive scans
- Catches all code regardless of platform

**scanPageForCode():**
```javascript
function scanPageForCode() {
  const codeBlocks = document.querySelectorAll('pre code, pre');
  // Extract, analyze, infer filenames
  extractedFiles = mergeFiles(existing, newFiles);
  renderFileTree();
}
```

#### 3.3 Language Detection Algorithm

**Multi-stage detection:**

1. **CSS Class Analysis:**
```javascript
if (/\bjavascript\b/i.test(classes)) return 'javascript';
```
- Most AI platforms add language classes like `language-javascript`
- Fast and reliable when available

2. **Content Pattern Matching:**
```javascript
if (content.includes('<!DOCTYPE html')) return 'html';
if (content.includes('function ')) return 'javascript';
```
- Fallback when classes missing
- Checks for language-specific keywords

3. **Default Assignment:**
```javascript
return 'text'; // Safe fallback
```

#### 3.4 Filename Inference System

**Priority order:**

1. **Explicit Mentions:**
```javascript
const explicitMatch = contextText.match(
  /(?:file|create|save)?\s*:?\s*`?([a-zA-Z0-9_\-\.\/]+\.(js|html|css))`?/i
);
```
- Looks for "Create file: index.html"
- Parses markdown inline code with filenames
- Checks surrounding paragraphs

2. **Code Comments:**
```javascript
const commentMatch = content.match(
  /(?:\/\/|#|\/\*)\s*([a-zA-Z0-9_\-\.]+\.(js|css|html))/
);
```
- Extracts "// background.js" from code
- Supports multiple comment styles

3. **Well-Known Defaults:**
```javascript
const defaults = {
  'json': () => {
    if (content.includes('"manifest_version"')) return 'manifest.json';
    if (content.includes('"name"') && content.includes('"version"')) 
      return 'package.json';
    return 'config.json';
  }
}
```
- Domain-specific knowledge
- Chrome extension patterns
- Package managers

4. **Logical Fallback:**
```javascript
return `file${index}.${extensions[language] || 'txt'}`;
```
- Numbered files as last resort
- Preserves language information

#### 3.5 Tree Structure & Rendering

**buildTree():**
Converts flat file list to nested structure:
```javascript
// Input: ['src/index.js', 'src/utils/helper.js']
// Output:
{
  src: {
    __files: [{ filename: 'index.js', ... }],
    utils: {
      __files: [{ filename: 'helper.js', ... }]
    }
  }
}
```

**renderTree():**
Recursive HTML generation:
```javascript
function renderTree(tree, level = 0) {
  // Render folders first (directories)
  // Then render __files (actual files)
  // Proper indentation with level * 15px
}
```

#### 3.6 File Editor Modal

**Purpose:** In-place code editing without leaving the page

**Features:**
- Full-screen modal overlay
- Syntax-aware textarea (monospace font)
- Save edits back to tree
- Download individual file
- Keyboard-friendly (ESC to close)

**Implementation:**
```javascript
let currentEditingFile = null; // Track which file is open

function openEditor(file) {
  currentEditingFile = file;
  modal.classList.remove('hidden');
  textarea.value = file.content;
}

function saveEdit() {
  // Update in-memory file
  file.content = textarea.value;
  file.size = new Blob([newContent]).size;
  renderFileTree(); // Refresh display
}
```

#### 3.7 ZIP Creation (Client-Side)

**Why custom implementation?**
- No external libraries = smaller extension
- Full control over format
- Security: no third-party code

**ZIP Format Basics:**
```
[Local File Header 1][File Data 1]
[Local File Header 2][File Data 2]
...
[Central Directory Header 1]
[Central Directory Header 2]
...
[End of Central Directory Record]
```

**createZip() Implementation:**

```javascript
async function createZip(files) {
  const chunks = [];
  let offset = 0;
  
  // Phase 1: Write files with local headers
  for (const file of files) {
    const content = encoder.encode(file.content);
    const localHeader = buildLocalHeader(file, content);
    chunks.push(localHeader, content);
    offset += localHeader.length + content.length;
  }
  
  // Phase 2: Central directory
  for (const entry of centralDirectory) {
    const cdHeader = buildCentralDirHeader(entry);
    chunks.push(cdHeader);
  }
  
  // Phase 3: End of central directory
  chunks.push(buildEOCD());
  
  // Combine all chunks
  return concatenateChunks(chunks);
}
```

**CRC32 Calculation:**
- Required for ZIP integrity
- Uses pre-computed lookup table
- Standard polynomial: 0xEDB88320

```javascript
function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc = crc32Table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return crc ^ 0xFFFFFFFF;
}
```

#### 3.8 Local File Handling

**Drag & Drop Implementation:**

```javascript
dropZone.addEventListener('drop', handleFileDrop);

async function handleFileDrop(e) {
  const items = e.dataTransfer.items;
  
  for (let item of items) {
    const entry = item.webkitGetAsEntry(); // FileSystem API
    if (entry.isDirectory) {
      await processDirectory(entry);
    } else {
      await processFile(entry);
    }
  }
}
```

**Recursive Directory Processing:**

```javascript
async function processEntry(entry, path) {
  if (entry.isFile) {
    // Read file content
    return new Promise((resolve) => {
      entry.file(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
          localFiles.push({
            path: path + file.name,
            content: e.target.result,
            size: file.size
          });
          resolve();
        };
        reader.readAsText(file);
      });
    });
  } else if (entry.isDirectory) {
    // Recurse into subdirectories
    const reader = entry.createReader();
    const entries = await readEntries(reader);
    await Promise.all(
      entries.map(e => processEntry(e, path + entry.name + '/'))
    );
  }
}
```

**File Selection UI:**

```javascript
// Checkboxes for granular selection
<input type="checkbox" class="file-checkbox">

// Get selected files
const selected = document.querySelectorAll('.local-file-item input:checked');
```

#### 3.9 Chat Input Integration

**Challenge:** Each AI platform uses different input elements

**Solution:** Multi-selector strategy

```javascript
function findChatInput() {
  const selectors = [
    'textarea[placeholder*="message"]',  // Generic
    'textarea[placeholder*="Message"]',  // ChatGPT
    'textarea[id*="prompt"]',           // Claude
    'div[contenteditable="true"]',      // Gemini
    'textarea'                          // Fallback
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element && element.offsetParent !== null) { // Visible check
      return element;
    }
  }
  
  return null; // Fallback to clipboard
}
```

**Context Insertion Format:**

```javascript
function insertToChat() {
  let context = '# Project Context\n\n';
  
  selectedFiles.forEach(file => {
    context += `## ${file.path}\n`;
    context += '```' + detectLanguage(file) + '\n';
    context += file.content + '\n';
    context += '```\n\n';
  });
  
  chatInput.value = context + chatInput.value;
}
```

**Why this format?**
- Markdown code blocks preserve syntax
- File paths provide context
- AI can reference specific files
- Human-readable structure

### 4. Sidebar Styling (sidebar.css)

**Design Philosophy:**
- VS Code-inspired dark theme
- Developer-friendly aesthetics
- High contrast for readability
- Minimal animations for performance

**Key Design Decisions:**

**Z-index Strategy:**
```css
#ai-code-sidebar { z-index: 999999; }  /* Above most page content */
.modal { z-index: 1000000; }           /* Above sidebar */
.notification { z-index: 1000001; }    /* Above everything */
```

**Slide-in Animation:**
```css
#ai-code-sidebar {
  right: -420px;          /* Hidden by default */
  transition: right 0.3s;
}

#ai-code-sidebar.visible {
  right: 0;               /* Slide in */
}
```

**Custom Scrollbars:**
```css
::-webkit-scrollbar {
  width: 10px;
}
::-webkit-scrollbar-thumb {
  background: #3e3e42;
  border-radius: 5px;
}
```

**Responsive File Tree:**
```css
.file-item {
  padding-left: ${level * 15}px;  /* Dynamic indentation */
}
```

### 5. Popup Interface (popup.html/js)

**Purpose:** Extension controls and status display

**Features:**
- Quick sidebar toggle
- Session statistics
- Feature overview
- Data management

**Platform Detection:**
```javascript
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const isAIPlatform = aiPlatforms.some(
    platform => tabs[0].url?.includes(platform)
  );
  
  if (!isAIPlatform) {
    toggleButton.disabled = true; // Disable on non-AI sites
  }
});
```

## Data Flow Diagrams

### Code Extraction Flow
```
AI Response → DOM Change → MutationObserver →
scanPageForCode() → detectLanguage() → inferFilename() →
extractedFiles[] → renderFileTree() → Sidebar UI
```

### ZIP Download Flow
```
User Click → extractedFiles[] → createZip() →
Build Headers → Calculate CRC32 → Assemble Chunks →
Blob → Download Link → File System
```

### Local File Upload Flow
```
Drag/Drop → File System API → processEntry() →
Read Content → localFiles[] → renderLocalFileTree() →
User Selection → insertToChat() → AI Input Field
```

## Security Considerations

### 1. Content Security Policy (CSP)
- No inline scripts in injected HTML
- All code in external .js files
- No eval() or Function() constructors

### 2. XSS Prevention
```javascript
// Always use textContent, not innerHTML for user data
element.textContent = userInput;

// Sanitize file paths
filename.replace(/[^a-zA-Z0-9._-]/g, '_');
```

### 3. Origin Isolation
- Content scripts run in isolated world
- Cannot access page's JavaScript variables
- Can only manipulate DOM

### 4. No External Dependencies
- Zero npm packages
- No CDN requests
- All code is auditable
- Reduces attack surface

## Performance Optimizations

### 1. Debouncing
```javascript
setTimeout(scanPageForCode, 500); // Prevent scan spam
```

### 2. Efficient DOM Queries
```javascript
// Cache selectors
const fileTree = document.getElementById('file-tree');

// Batch DOM updates
fileTree.innerHTML = renderTree(tree); // One update
```

### 3. Lazy Rendering
```javascript
// Only render visible tab
.tab-panel.active { display: flex; }
```

### 4. Memory Management
```javascript
// Release object URLs after download
URL.revokeObjectURL(url);
```

## Browser Compatibility

**Tested On:**
- Chrome 120+
- Edge 120+
- Brave 1.60+
- Opera 105+

**Required APIs:**
- Chrome Storage API
- File System Access API
- MutationObserver
- Blob & File APIs
- Chrome Extension Manifest V3

**Not Compatible:**
- Firefox (uses different extension API)
- Safari (requires different manifest)

## Testing Strategy

### Manual Testing Checklist

1. **Code Detection:**
   - [ ] ChatGPT responses
   - [ ] Claude responses
   - [ ] Multiple code blocks in one response
   - [ ] Mixed languages
   - [ ] Large code files (>100KB)

2. **File Operations:**
   - [ ] View file in editor
   - [ ] Edit and save changes
   - [ ] Download individual file
   - [ ] Download ZIP
   - [ ] Copy tree structure

3. **Local Files:**
   - [ ] Drag single file
   - [ ] Drag folder
   - [ ] Drag nested folders
   - [ ] Select and insert to chat
   - [ ] Clear local files

4. **Edge Cases:**
   - [ ] Empty code blocks
   - [ ] Duplicate filenames
   - [ ] Very long filenames
   - [ ] Special characters in code
   - [ ] Unicode content
   - [ ] Binary file detection

### Automated Testing (Future)

```javascript
// Unit test example
describe('detectLanguage', () => {
  it('should detect JavaScript', () => {
    const block = { className: 'language-javascript' };
    expect(detectLanguage(block)).toBe('javascript');
  });
});
```

## Debugging Tips

### Enable Verbose Logging
```javascript
// Add to content.js
const DEBUG = true;

function log(...args) {
  if (DEBUG) console.log('[AI Code Organizer]', ...args);
}
```

### Inspect Content Script
1. Right-click page → Inspect
2. Console tab → Filter by extension name
3. Check for error messages

### Check Storage
```javascript
// In console
chrome.storage.local.get(null, (data) => console.log(data));
```

### Monitor Observer
```javascript
// Log all mutations
observer = new MutationObserver((mutations) => {
  console.log('Mutations detected:', mutations.length);
});
```

## Future Enhancements

### 1. Syntax Highlighting
```javascript
// Use highlight.js or Prism
import hljs from 'highlight.js';
highlightedCode = hljs.highlight(code, { language }).value;
```

### 2. Git Integration
```javascript
// Generate .git structure
// Commit extracted files
// Push to GitHub via API
```

### 3. AI-Powered Improvements
```javascript
// Use Claude API to:
// - Suggest better file names
// - Organize files by feature
// - Generate README
// - Add comments
```

### 4. Collaborative Features
```javascript
// Share project via link
// Cloud sync (optional)
// Team workspaces
```

## Common Issues & Solutions

### Issue: Sidebar doesn't appear
**Solution:** 
- Refresh page
- Check if on supported platform
- Verify extension is enabled

### Issue: Code blocks not detected
**Solution:**
- Click "Scan Page" manually
- Check if AI uses custom code rendering
- Inspect DOM for `<pre>` elements

### Issue: ZIP download fails
**Solution:**
- Check browser console
- Reduce file count/size
- Try individual downloads

### Issue: Can't insert to chat
**Solution:**
- Content is copied to clipboard automatically
- Paste manually
- Check if input field is visible

## Contributing Guidelines

1. **Code Style:**
   - 2-space indentation
   - Semicolons required
   - Descriptive variable names
   - Comments for complex logic

2. **Testing:**
   - Test on multiple AI platforms
   - Verify all features work
   - Check console for errors

3. **Documentation:**
   - Update README for new features
   - Add inline comments
   - Explain complex algorithms

4. **Pull Requests:**
   - One feature per PR
   - Include testing steps
   - Update version number

## Version History

- **v1.0.0** (2024) - Initial release
  - Code extraction from AI platforms
  - ZIP download functionality
  - Local file management
  - Chat integration

---

**This extension represents 2000+ lines of production-ready code designed specifically for developers working with AI assistants.**
