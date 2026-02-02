# AI Code Organizer - Chrome Extension

A production-ready Chrome extension that bridges the gap between AI-generated code and real development workflows. Organize code from any AI chat platform and intelligently share your local projects with AI assistants.

## Features

### Part 1: Organizing AI Generated Code

- **Universal AI Platform Support**: Works on ChatGPT, Claude, Gemini, Copilot, Poe, and other AI chat websites
- **Automatic Code Detection**: Scans pages for code blocks in real-time
- **Intelligent File Inference**: 
  - Detects filenames from headings, comments, and context
  - Uses well-known defaults (manifest.json, index.html, etc.)
  - Smart grouping for multiple files
- **Interactive Sidebar UI**: 
  - Clean folder tree structure
  - View and edit files directly
  - Individual file downloads
  - One-click ZIP download
  - Copy project structure as text tree
- **Client-Side ZIP Creation**: All processing happens locally, no server uploads

### Part 2: Managing Local Projects with AI

- **Drag & Drop Support**: Add files or entire folders from your system
- **Intelligent Context Management**:
  - Select specific files to share
  - Generate concise summaries
  - Respect AI platform limitations
- **Direct Chat Integration**: Insert selected file contents directly into AI input
- **Privacy First**: No automatic uploads, complete user control

## Installation

1. **Download or Clone** this repository
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** (toggle in top-right corner)
4. **Click "Load unpacked"**
5. **Select** the `ai-code-organizer` folder
6. The extension icon should appear in your toolbar

## Usage

### Getting Started

1. Navigate to any AI chat platform (ChatGPT, Claude, etc.)
2. Click the extension icon and select "Toggle Sidebar"
3. The sidebar will appear on the right side of the page

### Extracting AI Code

**Automatic Scanning:**
- The extension automatically detects code blocks as AI responds
- New files appear in the sidebar tree structure

**Manual Scanning:**
- Click the "🔄 Scan Page" button to manually detect all code blocks
- Useful if you've scrolled to older messages

**Viewing & Editing Files:**
- Click any file in the tree to open the editor
- Edit code directly in the modal
- Save changes or download individual files

**Downloading Projects:**
- Click "📦 Download ZIP" to download all files as a structured ZIP
- Click "📋 Copy Tree" to copy the folder structure to clipboard

### Using Local Files

**Adding Files:**
- Switch to the "Local Files" tab
- Drag and drop files/folders onto the drop zone
- Or click the drop zone to browse (Shift+Click for individual files)

**Selecting Files:**
- Check the boxes next to files you want to include
- Selected files will be highlighted

**Inserting to Chat:**
- Click "📝 Insert to Chat" to add selected files to the AI input
- Files are formatted with paths and code blocks
- If insertion fails, content is copied to clipboard

## File Structure

```
ai-code-organizer/
├── manifest.json          # Extension configuration (Manifest V3)
├── background.js          # Service worker for background tasks
├── content.js             # Main logic for code detection and UI
├── sidebar.css            # Sidebar and UI styling
├── popup.html             # Extension popup interface
├── popup.js               # Popup controls
├── icons/                 # Extension icons (you need to add these)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # This file
```

## How It Works

### Code Detection Algorithm

1. **MutationObserver**: Watches the page for new content
2. **Pattern Matching**: Finds `<pre><code>` blocks and `<pre>` elements
3. **Language Detection**: 
   - Checks CSS classes for language hints
   - Analyzes content patterns (imports, syntax, etc.)
4. **Filename Inference**:
   - Scans surrounding text for explicit mentions
   - Checks code comments
   - Falls back to well-known defaults
   - Generates logical names based on language and context

### ZIP Creation

- Pure client-side implementation
- No external libraries required
- Creates proper ZIP structure with:
  - Local file headers
  - Central directory
  - CRC32 checksums
- Preserves folder hierarchy

### Local File Handling

- Uses File System Access API
- Supports drag & drop and file picker
- Recursively reads folder structures
- Preserves relative paths
- All processing in browser memory

### Chat Integration

- Automatically detects AI platform input fields
- Supports various input types:
  - Standard textarea elements
  - Contenteditable divs
  - Platform-specific selectors
- Formats code with markdown code blocks
- Includes file paths for context

## Security & Privacy

✅ **All processing happens locally** - No code is sent to external servers  
✅ **No hidden uploads** - Files are only shared when you explicitly choose to  
✅ **No tracking** - Extension doesn't collect or transmit user data  
✅ **Explicit permissions** - Only requests necessary Chrome permissions  
✅ **Open source** - All code is visible and auditable  

## Permissions Explained

- **activeTab**: Access the current tab to inject the sidebar
- **storage**: Save extracted files and user preferences locally
- **scripting**: Inject content scripts on AI platforms
- **host_permissions**: Run on supported AI chat websites

## Supported AI Platforms

- ChatGPT (chat.openai.com)
- Claude (claude.ai)
- Google Gemini (gemini.google.com)
- Microsoft Copilot (copilot.microsoft.com)
- Poe (poe.com)
- Any website with code blocks (with manual scanning)

## Known Limitations

- Requires AI platforms to render code in standard HTML elements
- Some heavily customized code renderers may not be detected
- File size limits apply based on browser memory
- ZIP files are limited to reasonable project sizes (~100MB recommended)

## Troubleshooting

**Sidebar doesn't appear:**
- Refresh the page after installing the extension
- Make sure you're on a supported AI platform
- Check that the extension is enabled in chrome://extensions/

**Code blocks not detected:**
- Click "🔄 Scan Page" manually
- Check if the AI platform uses non-standard code rendering
- Inspect the page to verify `<pre>` or `<code>` elements exist

**Files not inserting to chat:**
- The input field is auto-detected; check if detected correctly
- Use the clipboard fallback (content is copied automatically)
- Try clicking the input field first

**ZIP download fails:**
- Check browser console for errors
- Reduce project size (remove large files)
- Ensure sufficient disk space

## Development

### Testing Locally

```bash
# No build process required - it's pure JavaScript!
# Just load the unpacked extension in Chrome
```

### Customization

**Adding More AI Platforms:**
Edit `manifest.json` and add to `content_scripts.matches`:
```json
"matches": [
  "https://your-ai-platform.com/*"
]
```

**Changing Styles:**
Edit `sidebar.css` to customize the appearance

**Modifying Detection Logic:**
Edit the `detectLanguage()` and `inferFilename()` functions in `content.js`

## Roadmap

- [ ] Syntax highlighting in editor
- [ ] Git integration for version control
- [ ] Export to GitHub/GitLab
- [ ] Custom filename rules
- [ ] File compression options
- [ ] Template projects
- [ ] Dark/light theme toggle
- [ ] Keyboard shortcuts
- [ ] Multi-language support

## Contributing

This is a complete, working implementation ready for use. Feel free to:
- Report bugs
- Suggest features
- Submit improvements
- Fork and customize

## License

This project is provided as-is for educational and productivity purposes.

## Credits

Built with modern web technologies:
- Vanilla JavaScript (no frameworks)
- Chrome Extension Manifest V3
- CSS3 for styling
- HTML5 File APIs

---

**Made for developers who work with AI coding assistants** 🚀
