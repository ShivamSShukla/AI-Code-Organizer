# Step-by-Step Debugging Instructions

## 🔍 EXACT STEPS TO DEBUG

### Step 1: Reload the Extension

1. Go to `chrome://extensions/`
2. Find "AI Code Organizer"
3. Click the **refresh icon** (circular arrow)
4. You should see "Version 1.0.0" and no errors

**If you see errors here, tell me what they say!**

---

### Step 2: Test on the Test Page

1. **Save** the file `test-page.html` somewhere on your computer
2. **Open** it in Chrome by:
   - Double-clicking the file, OR
   - Dragging it into Chrome, OR  
   - File menu → Open File
3. **Press F12** to open Developer Tools
4. Click the **Console** tab

**What you should see:**
```
✅ Test page loaded successfully
📋 Code blocks on page: 4
🚀 AI Code Organizer content script loaded!
📍 Current URL: file:///...
📄 Document ready state: interactive (or complete)
✅ AI Code Organizer: Initializing...
📊 Starting injection process...
📝 Creating sidebar element...
➕ Appending sidebar to document.body...
✅ Sidebar appended successfully, ID: ai-code-sidebar
🎯 Attaching event listeners...
✅ Event listeners attached
✅ Sidebar injection completed
✅ MutationObserver started
🎉 Initialization complete!
```

**If you DON'T see the "🚀 AI Code Organizer content script loaded!" message:**
- The content script isn't injecting
- Check chrome://extensions/ for errors
- Make sure the extension is **enabled** (toggle switch is blue)

---

### Step 3: Make Sidebar Visible

**Method 1: Click Extension Icon**
1. Click the extension icon in toolbar (puzzle piece icon)
2. Click "AI Code Organizer"
3. Click "Toggle Sidebar"

**Method 2: Manual Console Command**
1. In the console (F12), paste this:
```javascript
document.getElementById('ai-code-sidebar').classList.add('visible');
```
2. Press Enter

**What you should see:**
- A dark sidebar slides in from the right side of the screen
- It says "📁 AI Code Organizer" at the top
- Has tabs: "AI Code" and "Local Files"

---

### Step 4: Test Code Detection

1. Make sure sidebar is visible
2. Click the "🔄 Scan Page" button
3. Look in the console for messages

**Expected console messages:**
```
Scanning page for code blocks...
Found X code block(s)
```

**Expected sidebar:**
- Should show a file tree with files like:
  - test.js
  - index.html
  - style.css (or similar)
  - manifest.json

---

## 🚨 Common Problems and Solutions

### Problem 1: "Cannot read properties of null"
**Cause:** Sidebar element doesn't exist yet  
**Solution:** Make sure Step 2 shows all the initialization messages

### Problem 2: Sidebar doesn't slide in
**Cause:** CSS not loading properly  
**Solution:** 
1. Check chrome://extensions/ - make sure extension is enabled
2. In console, type: `document.getElementById('ai-code-sidebar')`
3. Should return: `<div id="ai-code-sidebar">...</div>`
4. If null, sidebar didn't inject

### Problem 3: Extension icon missing
**Cause:** Icon files don't exist (this is OK!)  
**Solution:** Extension still works, just has default icon

### Problem 4: "Refused to execute inline script"
**Cause:** Content Security Policy blocking  
**Solution:** This shouldn't happen with our code, but if it does:
- All our scripts are external (.js files)
- No inline scripts in HTML

---

## 📊 Diagnostic Commands

**Paste these in console (F12) to check status:**

```javascript
// Check if content script loaded
console.log('Script loaded:', typeof init === 'function');

// Check if sidebar exists
console.log('Sidebar exists:', !!document.getElementById('ai-code-sidebar'));

// Check sidebar visibility
const sb = document.getElementById('ai-code-sidebar');
console.log('Sidebar classes:', sb?.className);

// Force sidebar visible
if (sb) sb.classList.add('visible');

// Check for code blocks on page
console.log('Code blocks found:', document.querySelectorAll('pre code').length);

// Manual scan
if (typeof scanPageForCode === 'function') {
  scanPageForCode();
} else {
  console.log('scanPageForCode not defined - script may not have loaded');
}
```

---

## 🎯 What to Tell Me

If it's still not working, please copy and paste:

1. **Chrome version:**
   - Go to `chrome://version/`
   - Copy the first line

2. **Console output:**
   - Everything in the Console tab (F12)
   - Screenshot is fine too

3. **Extension status:**
   - Go to `chrome://extensions/`
   - Is "AI Code Organizer" shown?
   - Is it enabled (toggle is blue)?
   - Any errors shown under it?

4. **Sidebar check:**
   - Run this in console: `console.log(document.getElementById('ai-code-sidebar'))`
   - Copy the output

5. **Which page:**
   - test-page.html?
   - ChatGPT?
   - Claude.ai?
   - Other?

---

## ⚡ Quick Fix Checklist

- [ ] Extension shows in chrome://extensions/
- [ ] Extension is enabled (blue toggle)
- [ ] No red errors in chrome://extensions/
- [ ] Clicked refresh icon on extension
- [ ] Opened test-page.html in Chrome
- [ ] Pressed F12 and checked Console tab
- [ ] See "🚀 AI Code Organizer content script loaded!"
- [ ] Clicked extension icon → Toggle Sidebar
- [ ] Sidebar appears on right side

If ALL checkboxes are checked and it still doesn't work, there's something unusual - let me know what you see!
