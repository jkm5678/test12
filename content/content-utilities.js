// content-utilities.js - Consolidated content script utilities
// Combines hashWorker.js functionality and provides shared utilities

// =============================================================================
// HASH WORKER FUNCTIONALITY (from hashWorker.js)
// =============================================================================

// Namespace-based approach to prevent identifier conflicts
(function() {
  'use strict';
  
  // Initialize StepTwo namespace safely
  var global = typeof globalThis !== 'undefined' ? globalThis :
    (typeof self !== 'undefined' ? self :
      (typeof window !== 'undefined' ? window : {}));
  
  if (!global.__ST) {
    global.__ST = {};
  }
  
  // Prevent double initialization
  if (global.__ST.ContentUtilitiesLoaded) {
    return;
  }
  global.__ST.ContentUtilitiesLoaded = true;

  // Enhanced hash worker functionality using simplified approach
  if (!global.__ST.ContentHashWorker) {
    class ContentHashWorker {
      static async generateSimpleHash(url) {
        try {
          var img = await this._loadImage(url);
          return this._averageHash(img);
        } catch (error) {
          console.error('Hash generation error:', error);
          throw error;
        }
      }

      static async _loadImage(src) {
        try {
          // Use fetch to bypass page CSP restrictions
          var response = await fetch(src, { mode: 'no-cors' });
          var blob = await response.blob();
          var objectURL = URL.createObjectURL(blob);
          
          return new Promise(function(resolve, reject) {
            var img = new Image();
            img.onload = function() {
              URL.revokeObjectURL(objectURL);
              resolve(img);
            };
            img.onerror = function() {
              URL.revokeObjectURL(objectURL);
              reject(new Error('Failed to load image'));
            };
            img.src = objectURL;
          });
        } catch (error) {
          // Fallback to direct image loading if fetch fails
          return new Promise(function(resolve, reject) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function() { resolve(img); };
            img.onerror = reject;
            img.src = src;
          });
        }
      }

      static _averageHash(img) {
        var size = 8;
        var canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        var data = ctx.getImageData(0, 0, size, size).data;

        var total = 0;
        var gray = [];
        for (var i = 0; i < data.length; i += 4) {
          var g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          gray.push(g);
          total += g;
        }

        var avg = total / 64;
        var hash = 0n;
        gray.forEach(function(val, idx) {
          if (val > avg) {
            hash |= (1n << BigInt(idx));
          }
        });

        return hash.toString(16);
      }
    }

    global.__ST.ContentHashWorker = ContentHashWorker;
  }

  // =============================================================================
  // SELECTION UTILITIES
  // =============================================================================

  class SelectionUtilities {
    static createElement(tag, attributes, text) {
      attributes = attributes || {};
      text = text || '';
      var element = document.createElement(tag);

      Object.keys(attributes).forEach(function(key) {
        var value = attributes[key];
        if (key === 'style' && typeof value === 'object') {
          Object.assign(element.style, value);
        } else {
          element.setAttribute(key, value);
        }
      });

      if (text) {
        element.textContent = text;
      }

      return element;
    }

    static setTextContent(element, text) {
      if (element && typeof text === 'string') {
        element.textContent = text;
      }
    }

    static replaceContent(element, newContent) {
      if (element) {
        element.innerHTML = '';
        if (typeof newContent === 'string') {
          element.textContent = newContent;
        } else if (newContent instanceof Node) {
          element.appendChild(newContent);
        }
      }
    }

    static getCssPath(element) {
      if (!element || element.nodeType !== Node.ELEMENT_NODE) {
        return '';
      }

      var parts = [];
      var current = element;

      while (current && current.nodeType === Node.ELEMENT_NODE) {
        var selector = current.tagName.toLowerCase();

        if (current.id) {
          selector += '#' + current.id;
          parts.unshift(selector);
          break;
        }

        if (current.className) {
          var classes = current.className.trim().split(/\s+/).join('.');
          if (classes) {
            selector += '.' + classes;
          }
        }

        // Add nth-child if needed for specificity
        if (current.parentElement) {
          var siblings = Array.from(current.parentElement.children);
          var index = siblings.indexOf(current);
          if (siblings.length > 1) {
            selector += ':nth-child(' + (index + 1) + ')';
          }
        }

        parts.unshift(selector);
        current = current.parentElement;
      }

      return parts.join(' > ');
    }

    static isValidImageElement(element) {
      if (!element) {return false;}

      if (element.tagName === 'IMG') {
        return element.src && element.complete && element.naturalWidth > 0;
      }

      if (element.tagName === 'DIV' || element.tagName === 'SPAN') {
        var style = window.getComputedStyle(element);
        return style.backgroundImage && style.backgroundImage !== 'none';
      }

      return false;
    }

    static getElementDimensions(element) {
      if (!element) {return { width: 0, height: 0 };}

      var rect = element.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left
      };
    }

    static isElementVisible(element) {
      if (!element) {return false;}

      var style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
      }

      var rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    static getImageUrlFromElement(element) {
      if (!element) {return null;}

      if (element.tagName === 'IMG') {
        return element.src || element.getAttribute('data-src') || element.getAttribute('data-lazy-src');
      }

      var style = window.getComputedStyle(element);
      if (style.backgroundImage && style.backgroundImage !== 'none') {
        var match = style.backgroundImage.match(/url\(['"]?([^'")]+)['"]?\)/);
        return match ? match[1] : null;
      }

      return null;
    }

    static sanitizeFilename(filename) {
      if (!filename) {return 'untitled';}

      return filename
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
        .replace(/\.$/, '_')
        .slice(0, 255);
    }

    static debounce(func, wait) {
      var timeout;
      return function executedFunction() {
        var args = Array.prototype.slice.call(arguments);
        var later = function() {
          clearTimeout(timeout);
          func.apply(null, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    }

    static throttle(func, limit) {
      var inThrottle;
      return function executedFunction() {
        var args = Array.prototype.slice.call(arguments);
        var context = this;
        if (!inThrottle) {
          func.apply(context, args);
          inThrottle = true;
          setTimeout(function() { inThrottle = false; }, limit);
        }
      };
    }
  }

  // =============================================================================
  // CROP SELECTOR FUNCTIONALITY
  // =============================================================================

  class CropSelector {
    constructor() {
      this.overlay = null;
      this.startPos = null;
      this.endPos = null;
      this.isSelecting = false;
      this.selectionBox = null;
      this.onSelection = null;
    }

    start(onSelection) {
      onSelection = onSelection || null;
      if (this.overlay) {return;}

      this.onSelection = onSelection;
      this.createOverlay();
      this.attachEventListeners();
      this.showInstructions();
    }

    stop() {
      if (this.overlay) {
        this.cleanup();
      }
    }

    createOverlay() {
      this.overlay = SelectionUtilities.createElement('div', {
        style: {
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          zIndex: '2147483647',
          background: 'rgba(0, 0, 0, 0.3)',
          cursor: 'crosshair',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        }
      });

      var instructions = SelectionUtilities.createElement('div', {
        style: {
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0, 0, 0, 0.9)',
          color: 'white',
          padding: '12px 16px',
          borderRadius: '6px',
          fontSize: '14px',
          textAlign: 'center'
        }
      }, 'Drag to select region • ESC to cancel');

      this.overlay.appendChild(instructions);
      document.body.appendChild(this.overlay);
    }

    attachEventListeners() {
      var self = this;
      this.overlay.addEventListener('mousedown', function(e) { self.handleMouseDown(e); });
      this.overlay.addEventListener('mousemove', function(e) { self.handleMouseMove(e); });
      this.overlay.addEventListener('mouseup', function(e) { self.handleMouseUp(e); });
      document.addEventListener('keydown', function(e) { self.handleKeyDown(e); });
    }

    handleMouseDown(e) {
      this.isSelecting = true;
      this.startPos = { x: e.clientX, y: e.clientY };

      this.selectionBox = SelectionUtilities.createElement('div', {
        style: {
          position: 'fixed',
          border: '2px solid #007acc',
          background: 'rgba(0, 122, 204, 0.1)',
          pointerEvents: 'none',
          zIndex: '2147483648'
        }
      });

      document.body.appendChild(this.selectionBox);
    }

    handleMouseMove(e) {
      if (!this.isSelecting || !this.selectionBox) {return;}

      var current = { x: e.clientX, y: e.clientY };
      var left = Math.min(this.startPos.x, current.x);
      var top = Math.min(this.startPos.y, current.y);
      var width = Math.abs(current.x - this.startPos.x);
      var height = Math.abs(current.y - this.startPos.y);

      Object.assign(this.selectionBox.style, {
        left: left + 'px',
        top: top + 'px',
        width: width + 'px',
        height: height + 'px'
      });
    }

    handleMouseUp(e) {
      if (!this.isSelecting) {return;}

      this.isSelecting = false;
      this.endPos = { x: e.clientX, y: e.clientY };

      var selection = {
        left: Math.min(this.startPos.x, this.endPos.x),
        top: Math.min(this.startPos.y, this.endPos.y),
        right: Math.max(this.startPos.x, this.endPos.x),
        bottom: Math.max(this.startPos.y, this.endPos.y)
      };

      if (this.onSelection) {
        this.onSelection(selection);
      }

      this.cleanup();
    }

    handleKeyDown(e) {
      if (e.key === 'Escape') {
        this.cleanup();
      }
    }

    showInstructions() {
      // Instructions are already shown in createOverlay
    }

    cleanup() {
      if (this.overlay) {
        this.overlay.remove();
        this.overlay = null;
      }

      if (this.selectionBox) {
        this.selectionBox.remove();
        this.selectionBox = null;
      }

      this.isSelecting = false;
      this.startPos = null;
      this.endPos = null;

      var self = this;
      document.removeEventListener('keydown', function(e) { self.handleKeyDown(e); });
    }
  }

  // =============================================================================
  // CSS BACKGROUND EXTRACTOR (from css-background-extractor.js)
  // =============================================================================

  class CSSBackgroundExtractor {
    constructor(options) {
      options = options || {};
      this.options = {
        // CSS properties to analyze
        backgroundProperties: options.backgroundProperties || [
          'background-image',
          'background',
          '--background-image', // CSS custom properties
          '--bg-image',
          '--hero-bg'
        ],

        // URL extraction patterns
        urlPatterns: options.urlPatterns || [
          /url\(['"]?([^'"()]+)['"]?\)/gi,
          /url\(([^)]+)\)/gi
        ],

        // Selectors to analyze
        targetSelectors: options.targetSelectors || [
          '*' // All elements initially, filtered later
        ],

        // Element filters (to avoid processing irrelevant elements)
        skipSelectors: options.skipSelectors || [
          'script', 'style', 'meta', 'link', 'title', 'head'
        ],

        // Minimum dimensions for meaningful backgrounds
        minWidth: options.minWidth || 50,
        minHeight: options.minHeight || 50,

        // Image validation
        imageExtensions: options.imageExtensions || [
          'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp'
        ],

        // Performance limits
        maxElementsToProcess: options.maxElementsToProcess || 5000
      };

      // Add any additional options
      Object.keys(options).forEach(function(key) {
        if (!this.options.hasOwnProperty(key)) {
          this.options[key] = options[key];
        }
      }.bind(this));

      this.extractedUrls = new Set();
      this.processedElements = new Set();
      this.stats = {
        elementsProcessed: 0,
        backgroundsFound: 0,
        validImages: 0,
        processingTime: 0
      };
    }

    async extractAll() {
      var startTime = performance.now();
      console.log('🖼️ Starting CSS background extraction...');

      try {
        // Get all elements to process
        var elements = this.getElementsToProcess();
        console.log('Processing ' + elements.length + ' elements for background images');

        for (var i = 0; i < elements.length; i++) {
          var element = elements[i];
          if (this.stats.elementsProcessed >= this.options.maxElementsToProcess) {
            console.warn('Reached maximum element processing limit');
            break;
          }

          await this.processElement(element);
          this.stats.elementsProcessed++;
        }

        this.stats.processingTime = performance.now() - startTime;

        var results = {
          urls: Array.from(this.extractedUrls),
          stats: Object.assign({}, this.stats),
          timestamp: Date.now()
        };

        console.log('✅ CSS background extraction completed:', results.stats);
        return results;

      } catch (error) {
        console.error('❌ CSS background extraction failed:', error);
        throw error;
      }
    }

    getElementsToProcess() {
      var elements = [];
      var self = this;

      // Get all elements matching target selectors
      this.options.targetSelectors.forEach(function(selector) {
        try {
          var matches = document.querySelectorAll(selector);
          elements = elements.concat(Array.from(matches));
        } catch (error) {
          console.warn('Invalid selector: ' + selector, error);
        }
      });

      // Filter out elements we want to skip
      return elements.filter(function(element) {
        // Skip elements by tag name
        if (self.options.skipSelectors.includes(element.tagName.toLowerCase())) {
          return false;
        }

        // Skip if already processed
        if (self.processedElements.has(element)) {
          return false;
        }

        // Skip if element is not visible or too small
        var rect = element.getBoundingClientRect();
        if (rect.width < self.options.minWidth || rect.height < self.options.minHeight) {
          return false;
        }

        return true;
      });
    }

    async processElement(element) {
      if (this.processedElements.has(element)) {
        return;
      }

      this.processedElements.add(element);

      try {
        // Get computed styles
        var computedStyle = window.getComputedStyle(element);

        // Check each background property
        for (var i = 0; i < this.options.backgroundProperties.length; i++) {
          var property = this.options.backgroundProperties[i];
          var value;

          // Handle CSS custom properties
          if (property.startsWith('--')) {
            value = computedStyle.getPropertyValue(property);
          } else {
            value = computedStyle[property] || computedStyle.getPropertyValue(property);
          }

          if (value && value !== 'none' && value !== 'initial') {
            await this.extractUrlsFromValue(value, element);
          }
        }

        // Also check inline styles
        if (element.style) {
          for (var j = 0; j < this.options.backgroundProperties.length; j++) {
            var prop = this.options.backgroundProperties[j];
            if (!prop.startsWith('--')) { // Skip custom properties for inline styles
              var val = element.style[prop];
              if (val && val !== 'none') {
                await this.extractUrlsFromValue(val, element);
              }
            }
          }
        }

      } catch (error) {
        console.warn('Error processing element for background images:', error);
      }
    }

    async extractUrlsFromValue(cssValue) {
      if (!cssValue || typeof cssValue !== 'string') {
        return;
      }

      // Extract URLs using patterns
      for (var i = 0; i < this.options.urlPatterns.length; i++) {
        var pattern = this.options.urlPatterns[i];
        pattern.lastIndex = 0; // Reset regex state
        var match;

        while ((match = pattern.exec(cssValue)) !== null) {
          var url = match[1];
          if (url) {
            url = url.trim().replace(/['"]/g, '');
          }

          if (url && this.isValidImageUrl(url)) {
            try {
              var absoluteUrl = this.resolveUrl(url);
              if (absoluteUrl) {
                this.extractedUrls.add(absoluteUrl);
                this.stats.backgroundsFound++;

                // Additional validation
                if (await this.validateImage(absoluteUrl)) {
                  this.stats.validImages++;
                }
              }
            } catch (error) {
              console.warn('Failed to resolve background URL:', url, error);
            }
          }
        }
      }
    }

    isValidImageUrl(url) {
      if (!url || typeof url !== 'string') {
        return false;
      }

      // Skip data URLs that are not images
      if (url.startsWith('data:') && !url.startsWith('data:image/')) {
        return false;
      }

      // Skip gradient functions
      if (url.includes('gradient(')) {
        return false;
      }

      // For data URLs that are images, accept them
      if (url.startsWith('data:image/')) {
        return true;
      }

      // Check file extension
      var extension = url.split('.').pop();
      if (extension) {
        extension = extension.toLowerCase().split('?')[0];
      }
      return this.options.imageExtensions.includes(extension);
    }

    resolveUrl(url) {
      try {
        // Handle absolute URLs
        if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
          return url;
        }

        // Handle protocol-relative URLs
        if (url.startsWith('//')) {
          return window.location.protocol + url;
        }

        // Handle relative URLs
        return new URL(url, window.location.href).href;
      } catch (error) {
        console.warn('Failed to resolve URL:', url, error);
        return null;
      }
    }

    async validateImage(url) {
      // For now, just basic validation
      // Could be extended to actually load and check the image
      try {
        return this.isValidImageUrl(url) && !url.includes('1x1') && !url.includes('pixel');
      } catch {
        return false;
      }
    }

    getResults() {
      return {
        urls: Array.from(this.extractedUrls),
        stats: Object.assign({}, this.stats)
      };
    }

    reset() {
      this.extractedUrls.clear();
      this.processedElements.clear();
      this.stats = {
        elementsProcessed: 0,
        backgroundsFound: 0,
        validImages: 0,
        processingTime: 0
      };
    }
  }

  // =============================================================================
  // UPDATED GLOBAL EXPORTS
  // =============================================================================

  // Store in namespace
  global.__ST.SelectionUtilities = SelectionUtilities;
  global.__ST.CropSelector = CropSelector;
  global.__ST.CSSBackgroundExtractor = CSSBackgroundExtractor;

  // Make utilities available globally for importScripts compatibility
  if (typeof self !== 'undefined') {
    self.ContentHashWorker = global.__ST.ContentHashWorker;
    self.SelectionUtilities = SelectionUtilities;
    self.CropSelector = CropSelector;
    self.CSSBackgroundExtractor = CSSBackgroundExtractor;
  }

  // For web worker context (hashWorker compatibility)
  if (typeof importScripts !== 'undefined') {
    self.onmessage = async function(e) {
      var data = e.data;
      var id = data.id;
      var url = data.url;
      try {
        var hash = await global.__ST.ContentHashWorker.generateSimpleHash(url);
        self.postMessage({ id: id, hash: hash });
      } catch (err) {
        console.error('Hash worker error:', err);
        self.postMessage({ id: id, error: true, message: err.message });
      }
    };
  }

  // ES modules export for modern usage
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
      ContentHashWorker: global.__ST.ContentHashWorker, 
      SelectionUtilities: SelectionUtilities, 
      CropSelector: CropSelector, 
      CSSBackgroundExtractor: CSSBackgroundExtractor 
    };
  }

})(); // End IIFE