// content-script.js
// 接收来自 popup 的消息，注入打包好的 inject 脚本并在页面上下文执行转换

if (!window.html2sketchInjected) {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.action === 'export') {
      const selector = msg.selector || 'body';
      injectAndRun(selector);
      sendResponse({status: 'injected'});
    } else if (msg && msg.action === 'start_pick') {
      startPicker();
      sendResponse({status: 'picking'});
    }
    // Return true not always needed if synchronous, but keeping consistent
    return true; 
  });
  window.html2sketchInjected = true;
}

let pickerOverlay = null;
let currentTarget = null;

function startPicker() {
  if (pickerOverlay) return; // already picking

  // Create overlay for highlight
  pickerOverlay = document.createElement('div');
  pickerOverlay.style.position = 'fixed';
  pickerOverlay.style.pointerEvents = 'none';
  pickerOverlay.style.background = 'rgba(0, 100, 255, 0.2)';
  pickerOverlay.style.border = '2px solid rgba(0, 100, 255, 0.8)';
  pickerOverlay.style.zIndex = '999999';
  pickerOverlay.style.transition = 'all 0.1s ease';
  document.body.appendChild(pickerOverlay);

  const onMouseOver = (e) => {
    e.stopPropagation();
    currentTarget = e.target;
    const rect = currentTarget.getBoundingClientRect();
    pickerOverlay.style.top = rect.top + 'px';
    pickerOverlay.style.left = rect.left + 'px';
    pickerOverlay.style.width = rect.width + 'px';
    pickerOverlay.style.height = rect.height + 'px';
  };

  const onClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentTarget) {
      // Generate a unique selector or pass the element directly via index/path
      // For simplicity, we can pass a unique 'data-html2sketch-id' temporarily
      const uniqueId = 'html2sketch-' + Math.random().toString(36).substr(2, 9);
      currentTarget.setAttribute('data-html2sketch-target', uniqueId);
      injectAndRun(`[data-html2sketch-target="${uniqueId}"]`, true); // true to cleanup
    }
    stopPicker();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') stopPicker();
  };

  function stopPicker() {
    document.removeEventListener('mouseover', onMouseOver, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    if (pickerOverlay) pickerOverlay.remove();
    pickerOverlay = null;
    currentTarget = null;
  }

  document.addEventListener('mouseover', onMouseOver, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown, true);
}

function injectScriptFile(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-html2sketch="${src}"]`);
    if (existing) return resolve();
    const s = document.createElement('script');
    s.src = chrome.runtime.getURL(src);
    s.setAttribute('data-html2sketch', src);
    s.onload = () => { resolve(); };
    s.onerror = reject;
    (document.head || document.documentElement).appendChild(s);
  });
}

function injectAndRun(selector, cleanup = false) {
  injectScriptFile('dist/inject.js').then(() => {
    // Avoid inline script execution issues by using custom events
    const evt = new CustomEvent('html2sketch-start-export', {
      detail: { selector, cleanup }
    });
    window.dispatchEvent(evt);
  }).catch(err => {
    console.error('inject script failed', err);
    window.postMessage({ type: 'HTML2SKETCH_ERROR', message: String(err) }, '*');
  });
}

import JSZip from 'jszip';

// 接收页面上下文发来的结果并触发下载
if (!window.html2sketchMessageListenerAdded) {
  window.html2sketchMessageListenerAdded = true;
  window.addEventListener('message', async (e) => {
    if (!e.data) return;
    if (e.data.type === 'HTML2SKETCH_RESULT') {
      try {
        const design = e.data.json;
        
        // 生成 Sketch 文件
        const blob = await generateSketchFile(design);
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'design.sketch';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error('保存失败', err);
        alert('生成 Sketch 文件失败：' + err.message);
      }
    } else if (e.data.type === 'HTML2SKETCH_ERROR') {
      console.error('HTML2SKETCH error:', e.data.message);
      alert('html2sketch 导出失败：' + e.data.message);
    }
  });
}

function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase();
    });
}

function generateSketchFile(design) {
    const zip = new JSZip();
    const pageId = generateUUID();
    const documentId = generateUUID();
    
    const pageJson = {
        "_class": "page",
        "do_objectID": pageId,
        "booleanOperation": -1,
        "clippingMaskMode": 0,
        "exportOptions": {
            "_class": "exportOptions",
            "exportFormats": [],
            "includedLayerIds": [],
            "layerOptions": 0,
            "shouldTrim": false
        },
        "frame": {
            "_class": "rect",
            "constrainProportions": false,
            "height": 0,
            "width": 0,
            "x": 0,
            "y": 0
        },
        "hasClickThrough": true,
        "hasClippingMask": false,
        "isFixedToViewport": false,
        "isFlippedHorizontal": false,
        "isFlippedVertical": false,
        "isLocked": false,
        "isVisible": true,
        "layerListExpandedType": 0,
        "layers": [ design ],
        "name": "Page 1",
        "nameIsFixed": false,
        "resizingConstraint": 63,
        "resizingType": 0,
        "rotation": 0,
        "shouldBreakMaskChain": false,
        "style": {
            "_class": "style",
            "endMarkerType": 0,
            "miterLimit": 10,
            "startMarkerType": 0,
            "windingRule": 1
        },
        "verticalRulerData": {
            "_class": "rulerData",
            "base": 0,
            "guides": []
        }
    };

    const documentJson = {
        "_class": "document",
        "do_objectID": documentId,
        "assets": {
            "_class": "assetCollection",
            "colorAssets": [],
            "gradientAssets": [],
            "imageCollections": [],
            "images": [],
            "colors": [],
            "gradients": []
        },
        "colorSpace": 0,
        "currentPageIndex": 0,
        "foreignLayerStyles": [],
        "foreignSymbols": [],
        "foreignTextStyles": [],
        "layerStyles": {
            "_class": "sharedStyleContainer",
            "objects": []
        },
        "layerTextStyles": {
            "_class": "sharedTextStyleContainer",
            "objects": []
        },
        "pages": [
            {
                "_class": "MSJSONFileReference",
                "_ref_class": "MSImmutablePage",
                "_ref": "pages/" + pageId
            }
        ]
    };

    const metaJson = {
        "commit": "",
        "pagesAndArtboards": {},
        "version": 119,
        "fonts": [],
        "compatibilityVersion": 99,
        "app": "com.bohemiancoding.sketch3",
        "autosaved": 0,
        "variant": "NONAPPSTORE",
        "created": {
            "commit": "",
            "appVersion": "72.4",
            "build": 0,
            "app": "com.bohemiancoding.sketch3",
            "compatibilityVersion": 99,
            "version": 119,
            "variant": "NONAPPSTORE"
        },
        "saveHistory": [],
        "appVersion": "72.4",
        "build": 0
    };
    
    metaJson.pagesAndArtboards[pageId] = {
        "name": "Page 1",
        "artboards": {}
    };

    const userJson = {
        "document": {
            "pageListHeight": 100,
            "pageListCollapsed": 0
        }
    };

    zip.file('document.json', JSON.stringify(documentJson));
    zip.file('meta.json', JSON.stringify(metaJson));
    zip.file('user.json', JSON.stringify(userJson));
    const pagesFolder = zip.folder('pages');
    pagesFolder.file(pageId + '.json', JSON.stringify(pageJson));

    return zip.generateAsync({type: 'blob'});
}
