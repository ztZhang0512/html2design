import * as html2sketch from 'html2sketch/dist/html2sketch.min.js';

// If html2sketch directly exports the default object (UMD), use html2sketch.default
const lib = html2sketch.default || html2sketch;

// Fixes: "Unable to parse color from string: rgba(0, 0, 0, 0) 1px)"
// Strategy: Intercept window.getComputedStyle. If html2sketch requests a boxShadow that looks malformed
// or matches the known crash pattern, we sanitize it (e.g. return 'none') before the library sees it.
const originalGetComputedStyle = window.getComputedStyle;

function isBadShadow(value) {
    if (!value || typeof value !== 'string') return false;
    // Known trigger: "rgba(0, 0, 0, 0) 1px)" or similar patterns where units stick to closing parens.
    // Also captures "rgba(0, 0, 0, 0) 1px" (no closing paren but follows pattern)
    // Or any color followed immediately by a number unit without space or with weird syntax
    if (value.includes(') 1px)') || 
        value.includes('rgba(0, 0, 0, 0) 1px') || 
        /rgba?\(.*?\) ?\d+(px|%)\)/.test(value)) {
        return true;
    }
    return false;
}

window.getComputedStyle = function(element, pseudoElt) {
  const style = originalGetComputedStyle(element, pseudoElt);
  
  // Return a Proxy to intercept property access AND method calls like getPropertyValue
  return new Proxy(style, {
    get(target, prop, receiver) {
      
      // 1. Intercept method calls like getPropertyValue('box-shadow')
      if (prop === 'getPropertyValue') {
          return function(propertyName) {
              const val = target.getPropertyValue(propertyName);
              if ((propertyName === 'box-shadow' || propertyName === 'text-shadow') && isBadShadow(val)) {
                  console.warn(`[html2sketch-extension] Sanitized bad ${propertyName} via getPropertyValue:`, element, val);
                  return 'none';
              }
              return val;
          }
      }

      // 2. Intercept direct property access like style.boxShadow
      const value = Reflect.get(target, prop, receiver);
      
      if ((prop === 'boxShadow' || prop === 'textShadow' || prop === 'webkitBoxShadow') && typeof value === 'string') {
        if (isBadShadow(value)) {
          console.warn(`[html2sketch-extension] Sanitized crash-prone shadow on prop ${String(prop)}:`, element, value);
          return 'none';
        }
      }
      return value;
    }
  });
};

window.html2sketchBundle = {
  nodeToGroup: lib.nodeToGroup || lib.nodeToGroup,
  nodeToLayer: lib.nodeToLayer,
  nodeToSymbol: lib.nodeToSymbol
};

// Listen for export requests from the content script
window.addEventListener('html2sketch-start-export', async (e) => {
  const detail = (e.detail) || {};
  const selector = detail.selector;
  const cleanup = detail.cleanup;

  // Let's wrap operation in a small delay to ensure DOM is ready if script just loaded
  setTimeout(async () => {
    try {
      if (cleanup) {
         const toClean = document.querySelector('[data-html2sketch-target]');
         if (toClean) toClean.removeAttribute('data-html2sketch-target');
      }

      const el = document.querySelector(selector);
      if (!el) {
        window.postMessage({ type: 'HTML2SKETCH_ERROR', message: 'Element not found: ' + selector }, '*');
        return;
      }

      window.postMessage({ type: 'HTML2SKETCH_STATUS', message: 'Converting...' }, '*');

      const nodeToGroupFn = lib.nodeToGroup || window.html2sketchBundle.nodeToGroup;

      if (!nodeToGroupFn) {
         window.postMessage({ type: 'HTML2SKETCH_ERROR', message: 'html2sketch library function nodeToGroup not found.' }, '*');
         return;
     }

      const group = await nodeToGroupFn(el);
      
      if (!group) {
        window.postMessage({ type: 'HTML2SKETCH_ERROR', message: 'html2sketch library failed to convert.' }, '*');
        return;
      }
      
      const json = group.toSketchJSON();
      window.postMessage({ type: 'HTML2SKETCH_RESULT', json }, '*');
    } catch (err) {
      console.error(err);
      window.postMessage({ type: 'HTML2SKETCH_ERROR', message: err && err.message ? err.message : String(err) }, '*');
    }
  }, 100);
});

