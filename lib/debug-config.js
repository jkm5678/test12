// debug-config.js - Production-ready debug configuration system
// Centralized DEBUG flag management for console logging control

/**
 * Debug Configuration System - Namespace-based approach to prevent identifier conflicts
 * Controls console logging and debug output across the extension
 */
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
  if (global.__ST.DebugConfigLoaded) {
    return;
  }
  global.__ST.DebugConfigLoaded = true;

  // Define DebugConfig class
  class DebugConfig {
    constructor() {
      // Check if we're in production environment
      this.isProduction = this.detectProductionEnvironment();
      
      // Global debug settings - can be overridden per module
      this.globalDebugSettings = {
        enableConsoleLogging: !this.isProduction,
        enablePerformanceLogging: !this.isProduction,
        enableErrorLogging: true, // Always log errors
        enableWarningLogging: true, // Always log warnings
        enableInfoLogging: !this.isProduction,
        enableDebugLogging: false, // Only for development debugging
        enableVerboseLogging: false // Only for deep debugging
      };
      
      // Module-specific debug settings
      this.moduleSettings = {
        'scraper': { enableConsoleLogging: !this.isProduction },
        'picker': { enableConsoleLogging: !this.isProduction },
        'background': { enableConsoleLogging: !this.isProduction },
        'export': { enableConsoleLogging: !this.isProduction },
        'performance': { enableConsoleLogging: !this.isProduction },
        'ui': { enableConsoleLogging: !this.isProduction }
      };
    }
    
    /**
     * Detect if we're running in a production environment
     */
    detectProductionEnvironment() {
      // Check for production indicators
      try {
        // Chrome extension production detection
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          var manifest = chrome.runtime.getManifest();
          // Consider it production if it's a packaged extension
          if (chrome.runtime.getURL('').startsWith('chrome-extension://')) {
            return true;
          }
        }
        
        // Development environment indicators
        if (typeof location !== 'undefined') {
          var isDevelopment = 
            location.hostname === 'localhost' ||
            location.hostname === '127.0.0.1' ||
            location.port !== '';
          return !isDevelopment;
        }
        
        // Default to production for safety
        return true;
      } catch (error) {
        // If we can't determine, default to production (safer)
        return true;
      }
    }
    
    /**
     * Check if debugging is enabled for a specific module and level
     */
    isEnabled(module, level) {
      module = module || 'global';
      level = level || 'info';
      var moduleSettings = this.moduleSettings[module] || this.globalDebugSettings;
      
      switch (level.toLowerCase()) {
        case 'error':
          return moduleSettings.enableErrorLogging !== false;
        case 'warn':
        case 'warning':
          return moduleSettings.enableWarningLogging !== false;
        case 'info':
          return moduleSettings.enableInfoLogging !== false && 
                 moduleSettings.enableConsoleLogging !== false;
        case 'log':
          return moduleSettings.enableConsoleLogging !== false;
        case 'debug':
          return moduleSettings.enableDebugLogging === true &&
                 moduleSettings.enableConsoleLogging !== false;
        case 'verbose':
          return moduleSettings.enableVerboseLogging === true &&
                 moduleSettings.enableConsoleLogging !== false;
        case 'performance':
          return moduleSettings.enablePerformanceLogging !== false &&
                 moduleSettings.enableConsoleLogging !== false;
        default:
          return moduleSettings.enableConsoleLogging !== false;
      }
    }
    
    /**
     * Safe console logging with debug controls
     */
    log(module, level) {
      var args = Array.prototype.slice.call(arguments, 2);
      if (!this.isEnabled(module, level)) {
        return;
      }
      
      var prefix = '[' + (module || 'STEPTWO').toUpperCase() + ']';
      
      switch ((level || 'log').toLowerCase()) {
        case 'error':
          console.error.apply(console, [prefix].concat(args));
          break;
        case 'warn':
        case 'warning':
          console.warn.apply(console, [prefix].concat(args));
          break;
        case 'info':
          console.info.apply(console, [prefix].concat(args));
          break;
        case 'debug':
          console.debug.apply(console, [prefix].concat(args));
          break;
        case 'performance':
          if (console.time) {
            console.time(prefix + ' ' + args[0]);
          } else {
            console.log.apply(console, [prefix].concat(args));
          }
          break;
        default:
          console.log.apply(console, [prefix].concat(args));
      }
    }
    
    /**
     * Performance timing utilities
     */
    timeStart(module, label) {
      if (!this.isEnabled(module, 'performance')) {
        return;
      }
      console.time('[' + (module || 'STEPTWO').toUpperCase() + '] ' + label);
    }
    
    timeEnd(module, label) {
      if (!this.isEnabled(module, 'performance')) {
        return;
      }
      console.timeEnd('[' + (module || 'STEPTWO').toUpperCase() + '] ' + label);
    }
  }

  // Store in namespace
  global.__ST.DebugConfig = DebugConfig;

  // Create DEBUG instance in namespace
  if (!global.__ST.DEBUG) {
    global.__ST.DEBUG = new DebugConfig();
  }

  // Export for backward compatibility
  if (typeof window !== 'undefined') {
    window.DEBUG = global.__ST.DEBUG;
  } else if (typeof self !== 'undefined') {
    self.DEBUG = global.__ST.DEBUG;
  }

})(); // End IIFE