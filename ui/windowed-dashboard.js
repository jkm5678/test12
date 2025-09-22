// windowed-dashboard.js - Enhanced dashboard with unified workflow
// Fixed: Consolidated UI flow and improved smart selector integration

// Initialize centralized error handling
document.addEventListener('DOMContentLoaded', () => {
  if (typeof ErrorHandlingSystem !== 'undefined') {
    window.errorHandler = new ErrorHandlingSystem({
      enableConsoleLogging: true,
      enableUserNotifications: true,
      enableErrorReporting: false
    });
  }
});

class StepTwoDashboard {
  constructor() {
    this.currentTab = 'dashboard';
    this.sourceTab = null;
    this.isConnected = false;
    this.smartSelectorActive = false;
    this.scrapingActive = false;
    this.currentStep = 'connect'; // New: track user progress
    this.userHasStarted = false; // New: track if user has initiated any action
    this.selectionMode = false; // Track if point-and-click selection is active
    this.selectedElements = []; // Store selected elements with metadata
    this.elementCounter = 0; // Counter for numbering selected elements

    // Dashboard state
    this.stats = {
      totalItems: 0,
      completedItems: 0,
      duplicates: 0,
      progressPercent: 0,
      downloadRate: 0,
      queueSize: 0,
      errorCount: 0,
      estimatedTime: '--'
    };

    this.activityLog = [];
    this.queueItems = [];
    this.settings = {
      concurrency: 3,
      retryAttempts: 2,
      downloadDelay: 100,
      minWidth: 100,
      minHeight: 100,
      skipDuplicates: true,
      formats: { jpeg: true, png: true, webp: true, gif: true },
      downloadFolder: '',
      filenameMask: '*name* - *num*.*ext*',
      autoSiteProfiles: true
    };

    this.init();
  }

  async init() {
    // Make dashboard globally accessible for empty state buttons
    window.dashboard = this;

    // Add global error handlers
    window.addEventListener('unhandledrejection', (event) => {
      console.error('🚨 Unhandled promise rejection in dashboard:', event.reason);
      this.announceStatus('An unexpected error occurred');
    });

    window.addEventListener('error', (event) => {
      console.error('🚨 Dashboard error:', event.error || event.message);
      this.announceStatus('An error occurred while loading');
    });

    try {
      // Detect demo mode
      this.isDemo = this.detectDemoMode();

      // Get source tab information from URL parameters
      this.parseUrlParameters();

      // Initialize UI (including demo mode setup)
      this.initializeUI();

      // Load settings
      await this.loadSettings();

      // Set up event listeners
      this.setupEventListeners();

      // Check connection status
      await this.checkConnection();

      // Start periodic updates
      this.startPeriodicUpdates();

      this.logActivity('Dashboard initialized successfully');

    } catch (error) {
      console.error('Dashboard initialization error:', error);
      this.logActivity(`Error: ${error.message}`, 'error');
    }
  }

  parseUrlParameters() {
    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.has('sourceTabId')) {
      this.sourceTab = {
        id: parseInt(urlParams.get('sourceTabId')),
        url: urlParams.get('sourceTabUrl'),
        title: urlParams.get('sourceTabTitle')
      };

      console.log('📋 Source tab information loaded:', this.sourceTab);
      this.updateActiveTabInfo();
    }
  }

  updateActiveTabInfo() {
    const activeTabInfo = document.getElementById('activeTabInfo');
    if (activeTabInfo && this.sourceTab) {
      activeTabInfo.textContent = `Connected to: ${this.sourceTab.title || 'Unknown Page'}`;
    }
  }

  detectDemoMode() {
    // Check if we're in demo mode (no extension context or specific URL parameter)
    const isExtensionContext = !!(chrome && chrome.runtime && chrome.runtime.id);
    const urlParams = new URLSearchParams(window.location.search);
    const forceDemo = urlParams.has('demo') || urlParams.get('mode') === 'demo';

    return !isExtensionContext || forceDemo;
  }

  announceStatus(message, type = 'info', persist = false) {
    // Enhanced status messaging with visual feedback
    const announcements = document.getElementById('statusAnnouncements');
    if (announcements) {
      announcements.textContent = message;
      if (!persist) {
        setTimeout(() => announcements.textContent = '', 5000);
      }
    }

    // Also log to activity monitor with enhanced formatting
    this.logActivity(message, type);

    // Update visual status indicator if available
    this.updateStatusIndicator(message, type);
  }

  updateStatusIndicator(message, type) {
    const statusElement = document.querySelector('.current-status');
    if (statusElement) {
      statusElement.textContent = message;
      statusElement.className = `current-status status-${type}`;
    }
  }

  async loadLibraryIfNeeded(libName) {
    // Lazy load heavy libraries only when needed
    const libraries = {
      vue: '../lib/vue.global.prod.js',
      papaparse: '../lib/papaparse.min.js',
      xlsx: '../lib/xlsx.full.min.js'
    };

    if (!libraries[libName]) {
      throw new Error(`Unknown library: ${libName}`);
    }

    // Check if already loaded
    const libId = `lib-${libName}`;
    if (document.getElementById(libId)) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.id = libId;
      script.src = libraries[libName];
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  initializeUI() {
    // Initialize tab switching
    this.setupTabSwitching();

    // Setup demo mode if needed
    if (this.isDemo) {
      this.setupDemoMode();
    }

    // Initialize smart selector panel
    this.initializeSmartSelectorPanel();

    // Update initial stats
    this.updateStatsDisplay();

    // Update button states and microcopy
    this.updateButtonStates();

    // Check for self-scraping warning
    this.checkSelfScrapingWarning();

    // New: Initialize user guidance
    this.initializeUserGuidance();
  }

  initializeUserGuidance() {
    // Add helpful tips and guidance based on current state
    this.showGettingStartedTips();
    this.setupHelpTooltips();
    this.enhanceUIElements();
    this.setupInteractiveStats();
    this.setupEmptyStates();
  }

  enhanceUIElements() {
    // Add progress visualization to activity monitor
    this.addProgressVisualization();

    // Make stats interactive
    this.makeStatsInteractive();

    // Add animation classes
    this.addAnimationClasses();
  }

  addProgressVisualization() {
    const activityLog = document.getElementById('activityLog');
    if (activityLog) {
      // Check if progress section already exists
      if (!document.getElementById('progressSection')) {
        const progressHTML = `
          <div id="progressSection" class="progress-section">
            <div class="progress-header">
              <div class="progress-label">
                <span class="progress-title">Scraping Progress</span>
                <span class="progress-stats" id="progressStats">0 of 0 items</span>
              </div>
              <span class="progress-percentage" id="progressText">0%</span>
            </div>
            <div class="progress-bar-container">
              <div class="progress-bar" id="progressBar"></div>
              <div class="progress-bar-glow" id="progressGlow"></div>
            </div>
            <div class="progress-details" id="progressDetails">
              <span class="progress-speed" id="progressSpeed">—</span>
              <span class="progress-eta" id="progressETA">—</span>
            </div>
          </div>
        `;
        activityLog.insertAdjacentHTML('beforebegin', progressHTML);
      }
    }
  }

  setupEmptyStates() {
    // Enhanced empty state for activity log
    this.setupActivityEmptyState();

    // Enhanced empty state for queue
    this.setupQueueEmptyState();
  }

  setupActivityEmptyState() {
    const activityLog = document.getElementById('activityLog');
    if (activityLog && !this.userHasStarted) {
      activityLog.innerHTML = `
        <div id="activityEmpty" class="empty-state">
          <div class="empty-state-icon">🚀</div>
          <div class="empty-state-title">Ready to Start</div>
          <div class="empty-state-description">
            Your dashboard is ready! Click "Start Selection" or "Smart Detection" to begin scraping images from the current page.
          </div>
          <button class="empty-state-action" id="emptyStateStart">
            <span>🎯</span> Start Now
          </button>
        </div>
      `;

      // Add proper event listener
      const startButton = document.getElementById('emptyStateStart');
      if (startButton) {
        startButton.addEventListener('click', () => {
          const quickStartBtn = document.getElementById('quickStart');
          if (quickStartBtn) {
            quickStartBtn.click();
          }
        });
      }
    }
  }

  setupQueueEmptyState() {
    const queueContainer = document.getElementById('queueContainer');
    if (queueContainer && this.queueItems.length === 0) {
      queueContainer.innerHTML = `
        <div id="queueEmpty" class="empty-state">
          <div class="empty-state-icon">📥</div>
          <div class="empty-state-title">Queue is Empty</div>
          <div class="empty-state-description">
            No downloads in progress. Start scraping to see items appear here.
          </div>
          <button class="empty-state-action" id="emptyStateSmartDetect">
            <span>🧠</span> Smart Detection
          </button>
        </div>
      `;

      // Add proper event listener
      const smartDetectButton = document.getElementById('emptyStateSmartDetect');
      if (smartDetectButton) {
        smartDetectButton.addEventListener('click', () => {
          const smartDetectionBtn = document.getElementById('smartDetection');
          if (smartDetectionBtn) {
            smartDetectionBtn.click();
          }
        });
      }
    }
  }

  makeStatsInteractive() {
    const statCards = document.querySelectorAll('.stat-card');
    statCards.forEach((card, index) => {
      card.classList.add('clickable', 'interactive-hint');
      card.classList.add('clickable-pointer');

      // Add click handlers for filtering
      const statLabel = card.querySelector('.stat-label')?.textContent?.toLowerCase();
      if (statLabel) {
        card.addEventListener('click', (event) => this.handleStatClick(statLabel, event));
      }
    });
  }

  setupInteractiveStats() {
    // Make stats clickable and add filter functionality
    const totalItems = document.getElementById('totalItems');
    const completedItems = document.getElementById('completedItems');
    const duplicates = document.getElementById('duplicates');

    if (totalItems?.parentElement) {
      totalItems.parentElement.addEventListener('click', (event) => this.handleStatClick('all', event));
    }
    if (completedItems?.parentElement) {
      completedItems.parentElement.addEventListener('click', (event) => this.handleStatClick('completed', event));
    }
    if (duplicates?.parentElement) {
      duplicates.parentElement.addEventListener('click', (event) => this.handleStatClick('duplicates', event));
    }
  }

  addAnimationClasses() {
    // Animation classes are now defined in windowed-dashboard.css to avoid CSP violations
    // This method is kept for compatibility but no longer injects styles
    console.log('✅ Animation classes loaded from CSS file');
  }

  handleStatClick(statType, event) {
    this.announceStatus(`Filtering activity log by: ${statType}`);
    this.filterActivityLog(statType);

    // Add visual feedback
    if (event?.target) {
      const statCard = event.target.closest('.stat-card');
      if (statCard) {
        statCard.classList.add('pulse-update');
        setTimeout(() => {
          statCard.classList.remove('pulse-update');
        }, 600);
      }
    }
  }

  // Enhanced Progress Management
  showProgress() {
    const progressSection = document.getElementById('progressSection');
    if (progressSection) {
      progressSection.classList.add('display-block', 'visible');
      progressSection.classList.remove('display-none');
      this.announceStatus('Progress tracking started');
    }
  }

  hideProgress() {
    const progressSection = document.getElementById('progressSection');
    if (progressSection) {
      progressSection.classList.add('display-none');
      progressSection.classList.remove('display-block', 'visible');
    }
  }

  updateProgress(completed, total, options = {}) {
    // Throttle progress updates for better performance
    if (this._progressUpdateThrottle) {return;}
    this._progressUpdateThrottle = true;
    requestAnimationFrame(() => {
      this._progressUpdateThrottle = false;
    });

    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Update progress bar
    const progressBar = document.getElementById('progressBar');
    if (progressBar) {
      // Use CSS custom property for dynamic width
      progressBar.style.setProperty('--progress-width', `${percentage}%`);
      progressBar.style.width = `var(--progress-width)`;
    }

    // Update progress text
    const progressText = document.getElementById('progressText');
    if (progressText) {
      progressText.textContent = `${percentage}%`;
    }

    // Update progress stats
    const progressStats = document.getElementById('progressStats');
    if (progressStats) {
      progressStats.textContent = `${completed} of ${total} items`;
    }

    // Update speed and ETA if provided (throttled separately)
    if (options.speed) {
      const progressSpeed = document.getElementById('progressSpeed');
      if (progressSpeed) {
        progressSpeed.textContent = `${options.speed}/min`;
      }
    }

    if (options.eta) {
      const progressETA = document.getElementById('progressETA');
      if (progressETA) {
        progressETA.textContent = options.eta;
      }
    }

    // Show progress section if not visible
    if (total > 0 && percentage > 0) {
      this.showProgress();
    }

    // Hide when complete
    if (percentage >= 100) {
      setTimeout(() => this.hideProgress(), 2000);
    }

    return percentage;
  }

  // Enhanced Activity Logging
  logActivity(message, type = 'info', options = {}) {
    const timestamp = new Date();
    const timeString = timestamp.toLocaleTimeString();

    // Add to internal log
    const logEntry = {
      message,
      type,
      timestamp,
      id: Date.now(),
      ...options
    };

    this.activityLog.unshift(logEntry);

    // Keep only last 100 entries
    if (this.activityLog.length > 100) {
      this.activityLog = this.activityLog.slice(0, 100);
    }

    // Update UI
    this.updateActivityDisplay();

    // Mark user as started if this is an action
    if (type === 'action' || message.includes('started') || message.includes('scraping')) {
      this.userHasStarted = true;
      this.removeEmptyStates();
    }
  }

  updateActivityDisplay() {
    const activityLog = document.getElementById('activityLog');
    if (!activityLog) {return;}

    // Remove empty states if we have activities
    if (this.activityLog.length > 0 && this.userHasStarted) {
      this.removeEmptyStates();
    }

    // Create activity items HTML
    const activitiesHTML = this.activityLog.map(entry => {
      const icon = this.getActivityIcon(entry.type);
      const typeClass = entry.type || 'info';

      return `
        <div class="progress-item ${typeClass} activity-item-new">
          <div class="progress-item-icon">${icon}</div>
          <div class="progress-item-content">${entry.message}</div>
          <div class="progress-item-time">${entry.timestamp.toLocaleTimeString()}</div>
        </div>
      `;
    }).join('');

    activityLog.innerHTML = activitiesHTML || `
      <div class="progress-item">
        <div class="progress-item-icon">ℹ️</div>
        <div class="progress-item-content">Waiting for activity...</div>
        <div class="progress-item-time">—</div>
      </div>
    `;
  }

  getActivityIcon(type) {
    const icons = {
      'info': 'ℹ️',
      'success': '✅',
      'error': '❌',
      'warning': '⚠️',
      'action': '🎯',
      'progress': '⏳',
      'completed': '🎉'
    };
    return icons[type] || 'ℹ️';
  }

  removeEmptyStates() {
    const activityEmpty = document.getElementById('activityEmpty');
    const queueEmpty = document.getElementById('queueEmpty');

    if (activityEmpty) {
      activityEmpty.remove();
    }
    if (queueEmpty) {
      queueEmpty.remove();
    }
  }

  clearActivityLog() {
    this.activityLog = [];
    this.updateActivityDisplay();
    this.hideProgress();

    // Show empty states again if no user activity
    if (!this.userHasStarted) {
      this.setupEmptyStates();
    }
  }

  filterActivityLog(filterType = 'all') {
    const activityContainer = document.getElementById('activityLog');
    if (!activityContainer) {return;}

    // Hide empty state when filtering
    const activityEmpty = document.getElementById('activityEmpty');
    if (activityEmpty && this.userHasStarted) {
      activityEmpty.style.display = 'none';
    }

    let filteredLog = this.activityLog || [];

    switch (filterType) {
    case 'completed':
      filteredLog = this.activityLog.filter(item =>
        item.type === 'success' || item.message.toLowerCase().includes('completed')
      );
      break;
    case 'duplicates':
      filteredLog = this.activityLog.filter(item =>
        item.message.toLowerCase().includes('duplicate')
      );
      break;
    case 'errors':
      filteredLog = this.activityLog.filter(item =>
        item.type === 'error'
      );
      break;
    case 'all':
    default:
      filteredLog = this.activityLog;
      break;
    }

    this.displayFilteredActivity(filteredLog, filterType);
    this.announceStatus(`Showing ${filterType} activities (${filteredLog.length} items)`);
  }

  displayFilteredActivity(filteredLog, filterType) {
    const activityContainer = document.getElementById('activityLog');
    if (!activityContainer) {return;}

    if (filteredLog.length === 0) {
      activityContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <div class="empty-state-title">No ${filterType} items found</div>
          <div class="empty-state-description">
            Try a different filter or start scraping to see activity here.
          </div>
          <button class="empty-state-action" onclick="window.dashboard?.filterActivityLog('all')">
            <span>📋</span> Show All
          </button>
        </div>
      `;
      return;
    }

    const activityHTML = filteredLog.map(item => this.createActivityItemHTML(item)).join('');
    activityContainer.innerHTML = activityHTML;
  }

  createActivityItemHTML(item) {
    const iconMap = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: 'ℹ️'
    };

    return `
      <div class="activity-item activity-item-new">
        <div class="activity-icon ${item.type}">
          ${iconMap[item.type] || 'ℹ️'}
        </div>
        <div class="activity-content">
          <div class="activity-message">${item.message}</div>
          <div class="activity-time">${item.timestamp}</div>
        </div>
      </div>
    `;
  }

  showGettingStartedTips() {
    if (!this.userHasStarted && !this.sourceTab) {
      this.announceStatus('👋 Welcome! Click the extension icon on any webpage to start scraping images.', 'info', true);
    } else if (!this.userHasStarted && this.sourceTab) {
      this.announceStatus('✅ Connected! Click "Start Selection" or "Smart Detection" to begin.', 'success', true);
    }
  }

  setupHelpTooltips() {
    // Add helpful tooltips to key elements
    const tooltips = {
      'quickStart': 'Click to manually select images by clicking on gallery items',
      'smartDetection': 'Automatically detect and extract all gallery images on the page',
      'exportMode': 'Choose how you want to handle the found images',
      'exportButton': 'Execute the selected export mode'
    };

    Object.entries(tooltips).forEach(([id, tooltip]) => {
      const element = document.getElementById(id);
      if (element && !element.title) {
        element.title = tooltip;
      }
    });
  }

  setupDemoMode() {
    // Show demo notice
    const demoNotice = document.getElementById('demoNotice');
    if (demoNotice) {
      demoNotice.style.display = 'block';
    }

    // Hide self-scraping warning in demo mode
    const selfScrapingWarning = document.getElementById('selfScrapingWarning');
    if (selfScrapingWarning) {
      selfScrapingWarning.style.display = 'none';
    }

    this.announceStatus('Demo mode activated - simulated dashboard only');
  }

  updateButtonStates() {
    // Update button text and states based on demo mode
    const quickStartBtn = document.getElementById('quickStart');
    const quickStartText = document.getElementById('quickStartText');
    const exportBtn = document.getElementById('exportButton');
    const exportButtonText = document.getElementById('exportButtonText');

    if (this.isDemo) {
      // Demo mode: update microcopy and disable functionality
      if (quickStartText) {
        quickStartText.textContent = 'Run Demo Scan (simulated)';
      }
      if (quickStartBtn) {
        quickStartBtn.title = 'Demo mode - install extension for real scraping';
        quickStartBtn.style.opacity = '0.7';
      }

      if (exportButtonText) {
        exportButtonText.textContent = 'Try Preview Mode';
      }
      if (exportBtn) {
        exportBtn.title = 'Demo mode - preview mode available, full scraping requires extension';
        exportBtn.style.opacity = '1'; // Allow preview mode in demo
      }
    } else {
      // Installed mode: normal functionality
      if (quickStartText) {
        quickStartText.textContent = 'Scan page for images';
      }
      if (quickStartBtn) {
        quickStartBtn.title = 'Begin selecting elements to scrape from the current page';
        quickStartBtn.style.opacity = '1';
      }

      if (exportButtonText) {
        exportButtonText.textContent = 'Start Scraping';
      }
      if (exportBtn) {
        exportBtn.title = 'Export collected data or start scraping';
        exportBtn.style.opacity = '1';
      }
    }
  }

  setupTabSwitching() {
    const tabButtons = document.querySelectorAll('.nav-tab');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      // Add keyboard support for tabs
      button.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          button.click();
        }
      });

      button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');

        // Update active tab classes
        tabButtons.forEach(btn => {
          btn.classList.remove('active');
          btn.setAttribute('aria-selected', 'false');
        });
        button.classList.add('active');
        button.setAttribute('aria-selected', 'true');

        // Update active content
        tabContents.forEach(content => content.classList.remove('active'));
        const targetContent = document.getElementById(targetTab);
        if (targetContent) {
          targetContent.classList.add('active');
        }

        this.currentTab = targetTab;
        this.logActivity(`Switched to ${targetTab} tab`);
        this.announceStatus(`Switched to ${targetTab} tab`);
      });
    });
  }

  initializeSmartSelectorPanel() {
    const startButton = document.getElementById('startSmartPicker');
    const stopButton = document.getElementById('stopSmartPicker');
    const statusDiv = document.getElementById('smartSelectionStatus');
    const resultsDiv = document.getElementById('smartSelectionResults');

    if (startButton) {
      startButton.addEventListener('click', () => this.startSmartSelector());
    }

    if (stopButton) {
      stopButton.addEventListener('click', () => this.stopSmartSelector());
    }

    // Listen for selector picked messages from content script
    if (chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === 'SELECTOR_PICKED' && message.data) {
          this.handleSelectorPicked(message.data);
          sendResponse({ received: true });
        } else if (message.type === 'PREVIEW_RESULTS' && message.data) {
          this.handlePreviewResults(message.data);
          sendResponse({ received: true });
        }
      });
    }
  }

  async startSmartSelector() {
    if (!this.sourceTab) {
      this.logActivity('Error: No source tab connected', 'error');
      return;
    }

    try {
      this.smartSelectorActive = true;
      this.updateSmartSelectorUI('active');

      // Send message to content script to start picker
      await chrome.tabs.sendMessage(this.sourceTab.id, {
        action: 'enableSelectorMode'
      });

      this.logActivity('Smart selector mode activated - click any gallery item');

    } catch (error) {
      console.error('Failed to start smart selector:', error);
      this.logActivity(`Smart selector error: ${error.message}`, 'error');
      this.smartSelectorActive = false;
      this.updateSmartSelectorUI('inactive');
    }
  }

  async stopSmartSelector() {
    if (!this.sourceTab) {return;}

    try {
      await chrome.tabs.sendMessage(this.sourceTab.id, {
        action: 'disableSelectorMode'
      });

      this.smartSelectorActive = false;
      this.updateSmartSelectorUI('inactive');
      this.logActivity('Smart selector mode deactivated');

    } catch (error) {
      console.error('Failed to stop smart selector:', error);
    }
  }

  updateSmartSelectorUI(state) {
    const startButton = document.getElementById('startSmartPicker');
    const stopButton = document.getElementById('stopSmartPicker');
    const statusDiv = document.getElementById('smartSelectionStatus');
    const resultsDiv = document.getElementById('smartSelectionResults');

    if (state === 'active') {
      if (startButton) {startButton.disabled = true;}
      if (stopButton) {stopButton.disabled = false;}
      if (statusDiv) {statusDiv.style.display = 'block';}
      if (resultsDiv) {resultsDiv.style.display = 'none';}
    } else {
      if (startButton) {startButton.disabled = false;}
      if (stopButton) {stopButton.disabled = true;}
      if (statusDiv) {statusDiv.style.display = 'none';}
    }
  }

  handleSelectorPicked(data) {
    console.log('🎯 Selector picked:', data);

    this.smartSelectorActive = false;
    this.updateSmartSelectorUI('inactive');

    // Update results UI
    const resultsDiv = document.getElementById('smartSelectionResults');
    const elementCount = document.getElementById('smartElementCount');
    const generatedSelector = document.getElementById('smartGeneratedSelector');
    const selectorInfo = document.getElementById('smartSelectorInfo');
    const useButton = document.getElementById('useSmartSelector');

    if (resultsDiv) {resultsDiv.style.display = 'block';}
    if (elementCount) {elementCount.textContent = `${data.elementCount} elements found`;}
    if (generatedSelector) {generatedSelector.value = data.selector || '';}
    if (selectorInfo) {selectorInfo.textContent = `Found ${data.elementCount} similar elements`;}

    // Also update manual selector field
    const containerSelector = document.getElementById('containerSelector');
    if (containerSelector) {
      containerSelector.value = data.selector || '';
    }

    if (useButton) {
      useButton.onclick = () => this.useSmartSelector(data.selector);
    }

    this.logActivity(`Smart selector found: ${data.elementCount} elements with "${data.selector}"`);
  }

  handlePreviewResults(data) {
    console.log('🔍 Preview results received:', data);

    this.logActivity(`Preview completed - ${data.results.length} items found`);
    this.displayPreviewResults(data.results);
  }

  async useSmartSelector(selector) {
    if (!selector || !this.sourceTab) {return;}

    try {
      this.scrapingActive = true;
      this.logActivity(`Starting scrape with selector: ${selector}`);

      // Send scraping command to content script
      await chrome.tabs.sendMessage(this.sourceTab.id, {
        type: 'START_SCRAPING',
        selector: selector,
        options: {
          handlePagination: true,
          skipDuplicates: this.settings.skipDuplicates,
          allowedFormats: Object.keys(this.settings.formats).filter(f => this.settings.formats[f])
        }
      });

      // Update UI
      this.updateScrapingUI(true);

    } catch (error) {
      console.error('Failed to use smart selector:', error);
      this.logActivity(`Scraping error: ${error.message}`, 'error');
      this.scrapingActive = false;
      this.updateScrapingUI(false);
    }
  }

  updateScrapingUI(active) {
    const quickStart = document.getElementById('quickStart');
    const smartDetection = document.getElementById('smartDetection');
    const pauseBtn = document.getElementById('pauseBtn');
    const stopBtn = document.getElementById('stopBtn');

    if (active) {
      if (quickStart) {quickStart.disabled = true;}
      if (smartDetection) {smartDetection.disabled = true;}
      if (pauseBtn) {pauseBtn.disabled = false;}
      if (stopBtn) {stopBtn.disabled = false;}
    } else {
      if (quickStart) {quickStart.disabled = false;}
      if (smartDetection) {smartDetection.disabled = false;}
      if (pauseBtn) {pauseBtn.disabled = true;}
      if (stopBtn) {stopBtn.disabled = true;}
    }
  }

  checkSelfScrapingWarning() {
    const currentUrl = window.location.href;
    const isExtensionPage = currentUrl.startsWith('chrome-extension://') ||
                           currentUrl.includes('windowed-dashboard.html');

    const warning = document.getElementById('selfScrapingWarning');
    if (warning) {
      warning.classList.toggle('show', isExtensionPage && !this.sourceTab);
    }
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(Object.keys(this.settings));
      this.settings = { ...this.settings, ...result };
      this.updateSettingsUI();
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  async saveSettings() {
    try {
      await chrome.storage.local.set(this.settings);
      this.logActivity('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      this.logActivity(`Settings save error: ${error.message}`, 'error');
    }
  }

  updateSettingsUI() {
    // Update form fields with current settings
    const fields = {
      concurrencyLimit: this.settings.concurrency,
      retryAttempts: this.settings.retryAttempts,
      downloadDelay: this.settings.downloadDelay,
      minWidth: this.settings.minWidth,
      minHeight: this.settings.minHeight,
      downloadFolder: this.settings.downloadFolder,
      filenameMask: this.settings.filenameMask
    };

    Object.entries(fields).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) {
        element.value = value;
      }
    });

    // Update checkboxes
    const checkboxes = {
      skipDuplicates: this.settings.skipDuplicates,
      autoSiteProfiles: this.settings.autoSiteProfiles,
      formatJpeg: this.settings.formats.jpeg,
      formatPng: this.settings.formats.png,
      formatWebp: this.settings.formats.webp,
      formatGif: this.settings.formats.gif
    };

    Object.entries(checkboxes).forEach(([id, checked]) => {
      const element = document.getElementById(id);
      if (element) {
        element.checked = checked;
      }
    });
  }

  setupEventListeners() {
    // Quick action buttons
    const quickStart = document.getElementById('quickStart');
    if (quickStart) {
      quickStart.addEventListener('click', () => this.startQuickSelection());
    }

    const smartDetection = document.getElementById('smartDetection');
    if (smartDetection) {
      smartDetection.addEventListener('click', () => this.startSmartDetection());
    }

    // Control buttons
    const pauseBtn = document.getElementById('pauseBtn');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => this.pauseDownloads());
    }

    const stopBtn = document.getElementById('stopBtn');
    if (stopBtn) {
      stopBtn.addEventListener('click', () => this.stopAll());
    }

    // Settings form handlers
    this.setupSettingsHandlers();

    // Export handlers
    this.setupExportHandlers();
  }

  setupSettingsHandlers() {
    // Input field handlers
    const inputFields = ['concurrencyLimit', 'retryAttempts', 'downloadDelay', 'minWidth', 'minHeight', 'downloadFolder', 'filenameMask'];

    inputFields.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('change', () => {
          const value = field.type === 'number' ? parseInt(field.value) : field.value;
          this.settings[fieldId.replace(/([A-Z])/g, '_$1').toLowerCase()] = value;
        });
      }
    });

    // Checkbox handlers
    const checkboxFields = ['skipDuplicates', 'autoSiteProfiles', 'formatJpeg', 'formatPng', 'formatWebp', 'formatGif'];

    checkboxFields.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('change', () => {
          if (fieldId.startsWith('format')) {
            const format = fieldId.replace('format', '').toLowerCase();
            this.settings.formats[format] = field.checked;
          } else {
            const settingKey = fieldId.replace(/([A-Z])/g, '_$1').toLowerCase();
            this.settings[settingKey] = field.checked;
          }
        });
      }
    });

    // Save settings button
    const saveSettings = document.getElementById('saveSettings');
    if (saveSettings) {
      saveSettings.addEventListener('click', () => this.saveSettings());
    }

    // Reset settings button
    const resetSettings = document.getElementById('resetSettings');
    if (resetSettings) {
      resetSettings.addEventListener('click', () => this.resetSettings());
    }

    // Test selectors functionality
    const testSelectors = document.getElementById('testSelectors');
    if (testSelectors) {
      testSelectors.addEventListener('click', () => this.testSelectors());
    }

    const clearSelectors = document.getElementById('clearSelectors');
    if (clearSelectors) {
      clearSelectors.addEventListener('click', () => this.clearSelectorInputs());
    }

    const clearHighlights = document.getElementById('clearHighlights');
    if (clearHighlights) {
      clearHighlights.addEventListener('click', () => this.clearTestHighlights());
    }
  }

  setupExportHandlers() {
    const exportMode = document.getElementById('exportMode');
    const formatSelection = document.getElementById('formatSelection');
    const exportButton = document.getElementById('exportButton');
    const exportButtonIcon = document.getElementById('exportButtonIcon');
    const exportButtonText = document.getElementById('exportButtonText');
    const previewResults = document.getElementById('previewResults');

    if (exportMode) {
      exportMode.addEventListener('change', () => {
        const isDataMode = exportMode.value === 'data';
        const isPreviewMode = exportMode.value === 'preview';

        if (formatSelection) {
          formatSelection.style.display = isDataMode ? 'block' : 'none';
        }

        if (previewResults) {
          previewResults.style.display = 'none'; // Hide preview results when mode changes
        }

        if (exportButtonIcon && exportButtonText) {
          if (isPreviewMode) {
            exportButtonIcon.textContent = '🔍';
            exportButtonText.textContent = 'Start Preview';
          } else if (isDataMode) {
            exportButtonIcon.textContent = '📊';
            exportButtonText.textContent = 'Export Data';
          } else {
            exportButtonIcon.textContent = '📸';
            exportButtonText.textContent = 'Start Scraping';
          }
        }
      });
    }

    if (exportButton) {
      exportButton.addEventListener('click', () => this.handleExport());
    }

    // Setup preview action handlers
    this.setupPreviewHandlers();
  }

  setupPreviewHandlers() {
    const proceedWithExport = document.getElementById('proceedWithExport');
    const proceedWithDataExport = document.getElementById('proceedWithDataExport');
    const modifySettings = document.getElementById('modifySettings');

    if (proceedWithExport) {
      proceedWithExport.addEventListener('click', () => {
        // Switch to download mode and start scraping
        const exportMode = document.getElementById('exportMode');
        if (exportMode) {
          exportMode.value = 'download';
          this.handleExport();
        }
      });
    }

    if (proceedWithDataExport) {
      proceedWithDataExport.addEventListener('click', () => {
        // Switch to data mode and export
        const exportMode = document.getElementById('exportMode');
        if (exportMode) {
          exportMode.value = 'data';
          this.handleExport();
        }
      });
    }

    if (modifySettings) {
      modifySettings.addEventListener('click', () => {
        // Switch to settings tab by simulating click
        const settingsTab = document.querySelector('[data-tab="settings"]');
        if (settingsTab) {
          settingsTab.click();
        }
      });
    }
  }

  async startQuickSelection() {
    this.userHasStarted = true;
    this.currentStep = 'selecting';

    if (!this.sourceTab) {
      this.announceStatus('🔌 No page connected. Click the extension icon on a webpage first.', 'warning');
      return;
    }

    this.announceStatus('🎯 Starting element selection mode. Click on any image or gallery item on the page.', 'info');
    await this.startSmartSelector();
  }

  async startSmartDetection() {
    this.userHasStarted = true;
    this.currentStep = 'detecting';

    if (!this.sourceTab) {
      this.announceStatus('🔌 No page connected. Please connect to a webpage first.', 'warning');
      return;
    }

    try {
      this.announceStatus('🧠 Starting intelligent gallery detection...', 'info');

      // Send smart guess message to content script
      await chrome.tabs.sendMessage(this.sourceTab.id, {
        type: 'SMART_GUESS',
        options: {
          autoStart: true,
          useEnhancedDetection: true
        }
      });

      this.scrapingActive = true;
      this.updateScrapingUI(true);
      this.announceStatus('✅ Smart detection running. Scanning for gallery patterns...', 'success');

    } catch (error) {
      console.error('Smart detection failed:', error);
      this.announceStatus(`❌ Detection failed: ${error.message}`, 'error');
    }
  }

  async startPreviewMode() {
    if (!this.sourceTab && !this.isDemo) {
      this.logActivity('Error: No source tab connected', 'error');
      return;
    }

    try {
      this.logActivity('Starting preview scan...');

      // Show preview results section
      const previewResults = document.getElementById('previewResults');
      if (previewResults) {
        previewResults.style.display = 'block';

        // Add preview mode indicator
        const previewContainer = document.getElementById('previewContainer');
        if (previewContainer) {
          previewContainer.innerHTML = `
            <div class="preview-mode-indicator">
              🔍 Preview Mode Active - Scanning for images...
            </div>
          `;
        }
      }

      if (this.isDemo) {
        // Demo mode - show simulated preview results
        await this.showDemoPreviewResults();
      } else {
        // Send preview message to content script
        await chrome.tabs.sendMessage(this.sourceTab.id, {
          type: 'SMART_GUESS',
          options: {
            autoStart: false,
            previewMode: true,
            useEnhancedDetection: true
          }
        });
      }

    } catch (error) {
      console.error('Preview mode failed:', error);
      this.logActivity(`Preview error: ${error.message}`, 'error');
    }
  }

  async showDemoPreviewResults() {
    // Simulate loading delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const demoResults = [
      {
        title: 'Product Image 1',
        url: 'https://example.com/image1.jpg',
        thumbnailUrl: 'https://example.com/thumb1.jpg',
        link: 'https://example.com/product1',
        metadata: '1920x1080, 245KB'
      },
      {
        title: 'Product Image 2',
        url: 'https://example.com/image2.png',
        thumbnailUrl: 'https://example.com/thumb2.png',
        link: 'https://example.com/product2',
        metadata: '1280x720, 180KB'
      },
      {
        title: 'Gallery Image 3',
        url: 'https://example.com/image3.webp',
        thumbnailUrl: 'https://example.com/thumb3.webp',
        link: 'https://example.com/gallery3',
        metadata: '2560x1440, 320KB'
      }
    ];

    this.displayPreviewResults(demoResults);
    this.logActivity('Demo preview completed - 3 items found');
  }

  displayPreviewResults(results) {
    const previewContainer = document.getElementById('previewContainer');
    const previewCount = document.getElementById('previewCount');

    if (!previewContainer || !previewCount) {return;}

    previewCount.textContent = results.length;

    if (results.length === 0) {
      previewContainer.innerHTML = `
        <p class="text-gray text-center padding-20">
          No scrapeable images found on this page.
        </p>
      `;
      return;
    }

    const itemsHtml = results.map((item, index) => `
      <div class="preview-item">
        <div class="preview-thumbnail placeholder">🖼️</div>
        <div class="preview-details">
          <div class="preview-title">${item.title || `Image ${index + 1}`}</div>
          <div class="preview-url">${item.url}</div>
          <div class="preview-metadata">${item.metadata || 'Unknown size'}</div>
        </div>
        <div class="preview-status valid">Valid</div>
      </div>
    `).join('');

    previewContainer.innerHTML = itemsHtml;
  }

  async handleExport() {
    const exportMode = document.getElementById('exportMode');
    const exportFormat = document.getElementById('exportFormat');

    if (!exportMode) {return;}

    // Handle demo mode - allow preview in demo mode
    if (this.isDemo && exportMode.value !== 'preview') {
      this.announceStatus('Export disabled in demo mode - install extension for real functionality');
      this.showDemoTooltip('Export disabled in demo mode. Install the extension to export real data.');
      return;
    }

    if (exportMode.value === 'preview') {
      // Preview mode - run detection without downloading
      this.announceStatus('Starting preview mode...');
      await this.startPreviewMode();
    } else if (exportMode.value === 'download') {
      // Start scraping mode
      this.announceStatus('Starting image scraping...');
      await this.startSmartDetection();
    } else {
      // Export data mode - lazy load required libraries
      const format = exportFormat ? exportFormat.value : 'csv';

      try {
        this.announceStatus('Loading export libraries...');

        if (format === 'xlsx') {
          await this.loadLibraryIfNeeded('xlsx');
        } else if (format === 'csv') {
          await this.loadLibraryIfNeeded('papaparse');
        }

        this.announceStatus(`Exporting data as ${format.toUpperCase()}...`);
        await this.exportData(format);
      } catch (error) {
        console.error('Export error:', error);
        this.announceStatus('Export failed - please try again');
      }
    }
  }

  showDemoTooltip(message) {
    // Simple tooltip implementation for demo mode feedback
    const tooltip = document.createElement('div');
    tooltip.className = 'demo-tooltip';
    // Styling now handled by CSS class
    tooltip.textContent = message;
    document.body.appendChild(tooltip);

    setTimeout(() => {
      if (tooltip.parentNode) {
        tooltip.parentNode.removeChild(tooltip);
      }
    }, 3000);
  }

  async exportData(format) {
    try {
      this.logActivity(`Exporting data in ${format.toUpperCase()} format...`);

      // Get current items (this would be populated from scraping results)
      const exportData = {
        items: this.queueItems,
        stats: this.stats,
        timestamp: new Date().toISOString(),
        sourceUrl: this.sourceTab?.url || 'unknown'
      };

      // Create export content based on format
      let content, filename, mimeType;

      switch (format) {
      case 'csv':
        content = this.generateCSV(exportData);
        filename = `steptwo-export-${Date.now()}.csv`;
        mimeType = 'text/csv';
        break;
      case 'xlsx':
        // Would use XLSX library if available
        content = this.generateCSV(exportData); // Fallback to CSV
        filename = `steptwo-export-${Date.now()}.csv`;
        mimeType = 'text/csv';
        break;
      default:
        content = JSON.stringify(exportData, null, 2);
        filename = `steptwo-export-${Date.now()}.json`;
        mimeType = 'application/json';
      }

      // Download file
      this.downloadFile(content, filename, mimeType);
      this.logActivity(`Export completed: ${filename}`);

    } catch (error) {
      console.error('Export failed:', error);
      this.logActivity(`Export error: ${error.message}`, 'error');
    }
  }

  generateCSV(data) {
    const headers = ['Image URL', 'Thumbnail URL', 'Link', 'Text', 'Index', 'Source URL'];
    const rows = [headers];

    data.items.forEach(item => {
      rows.push([
        item.image || '',
        item.thumbnail || '',
        item.link || '',
        item.text || '',
        item.index || '',
        item.sourceUrl || ''
      ]);
    });

    return rows.map(row =>
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
  }

  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async checkConnection() {
    try {
      if (this.sourceTab) {
        // Test connection to source tab
        await chrome.tabs.sendMessage(this.sourceTab.id, {
          action: 'ping'
        });
        this.isConnected = true;
      } else {
        // Get current active tab as fallback
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs[0] && !tabs[0].url.startsWith('chrome-extension://')) {
          this.sourceTab = tabs[0];
          this.isConnected = true;
          this.updateActiveTabInfo();
        }
      }
    } catch (error) {
      this.isConnected = false;
      console.warn('Connection check failed:', error);
    }

    this.updateConnectionStatus();
  }

  updateConnectionStatus() {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');

    if (statusDot) {
      statusDot.classList.toggle('disconnected', !this.isConnected);
    }

    if (statusText) {
      statusText.textContent = this.isConnected ? 'Connected' : 'Disconnected';
    }
  }

  updateStatsDisplay() {
    const statElements = {
      totalItems: document.getElementById('totalItems'),
      completedItems: document.getElementById('completedItems'),
      duplicates: document.getElementById('duplicates'),
      progressPercent: document.getElementById('progressPercent'),
      downloadRate: document.getElementById('downloadRate'),
      queueSize: document.getElementById('queueSize'),
      errorCount: document.getElementById('errorCount'),
      estimatedTime: document.getElementById('estimatedTime')
    };

    Object.entries(statElements).forEach(([key, element]) => {
      if (element && this.stats[key] !== undefined) {
        const newValue = key === 'progressPercent' ?
          `${this.stats[key]}%` :
          this.stats[key];

        // Only update if value has changed
        if (element.textContent !== newValue.toString()) {
          // Add animation class
          element.classList.add('stat-number-updating');

          // Animate number changes for numeric values
          const currentNum = parseFloat(element.textContent) || 0;
          const newNum = parseFloat(newValue) || 0;

          if (!isNaN(currentNum) && !isNaN(newNum) && currentNum !== newNum) {
            this.animateNumberCounter(element, currentNum, newNum, newValue);
          } else {
            element.textContent = newValue;
          }

          // Remove animation class after animation completes
          setTimeout(() => element.classList.remove('stat-number-updating'), 600);
        }
      }
    });

    // Update badges with animation
    const dashboardBadge = document.getElementById('dashboardBadge');
    if (dashboardBadge && dashboardBadge.textContent !== this.stats.totalItems.toString()) {
      dashboardBadge.classList.add('badge-update');
      dashboardBadge.textContent = this.stats.totalItems;
      setTimeout(() => dashboardBadge.classList.remove('badge-update'), 300);
    }
  }

  animateNumberCounter(element, start, end, finalText) {
    const duration = 400;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Use easing function for smoother animation
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * easeOutCubic);

      if (typeof finalText === 'string' && finalText.includes('%')) {
        element.textContent = current + '%';
      } else if (typeof finalText === 'string' && finalText.includes('/min')) {
        element.textContent = current + '/min';
      } else {
        element.textContent = current.toString();
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        element.textContent = finalText;
      }
    };

    requestAnimationFrame(animate);
  }


  startPeriodicUpdates() {
    // Update stats every 5 seconds
    setInterval(() => {
      this.updateStatsDisplay();
      this.checkConnection();
    }, 5000);
  }

  async pauseDownloads() {
    try {
      await chrome.runtime.sendMessage({
        type: 'QUEUE_PAUSE'
      });
      this.logActivity('Downloads paused');
    } catch (error) {
      console.error('Failed to pause downloads:', error);
    }
  }

  async stopAll() {
    try {
      await chrome.runtime.sendMessage({
        type: 'QUEUE_CLEAR'
      });

      this.scrapingActive = false;
      this.updateScrapingUI(false);
      this.logActivity('All operations stopped');

    } catch (error) {
      console.error('Failed to stop operations:', error);
    }
  }

  async resetSettings() {
    if (confirm('Reset all settings to defaults?')) {
      this.settings = {
        concurrency: 3,
        retryAttempts: 2,
        downloadDelay: 100,
        minWidth: 100,
        minHeight: 100,
        skipDuplicates: true,
        formats: { jpeg: true, png: true, webp: true, gif: true },
        downloadFolder: '',
        filenameMask: '*name* - *num*.*ext*',
        autoSiteProfiles: true
      };

      this.updateSettingsUI();
      await this.saveSettings();
    }
  }

  // Test Selector functionality
  async testSelectors() {
    const containerSelector = document.getElementById('containerSelector')?.value?.trim();
    const imageSelector = document.getElementById('imageSelector')?.value?.trim();
    const linkSelector = document.getElementById('linkSelector')?.value?.trim();

    // Clear previous highlights and results
    this.clearTestHighlights();

    const results = [];
    const testResults = document.getElementById('testResults');
    const testResultsContent = document.getElementById('testResultsContent');

    if (!testResults || !testResultsContent) {
      console.error('Test results elements not found');
      return;
    }

    try {
      // Test container selector
      if (containerSelector) {
        const result = await this.testSingleSelector(containerSelector, 'Container', 'container');
        results.push(result);
      }

      // Test image selector
      if (imageSelector) {
        const result = await this.testSingleSelector(imageSelector, 'Image', 'image');
        results.push(result);
      }

      // Test link selector
      if (linkSelector) {
        const result = await this.testSingleSelector(linkSelector, 'Link', 'link');
        results.push(result);
      }

      if (results.length === 0) {
        results.push({
          type: 'Error',
          selector: 'No selectors provided',
          count: 0,
          status: 'error',
          elements: []
        });
      }

      // Display results
      this.displayTestResults(results);
      testResults.style.display = 'block';

      // Log activity
      const totalElements = results.reduce((sum, result) => sum + result.count, 0);
      this.logActivity(`Tested ${results.length} selector(s), found ${totalElements} total elements`, 'success');

    } catch (error) {
      console.error('Error testing selectors:', error);
      this.logActivity('Error testing selectors: ' + error.message, 'error');

      // Show error result
      this.displayTestResults([{
        type: 'Error',
        selector: 'Test failed',
        count: 0,
        status: 'error',
        elements: [],
        error: error.message
      }]);
      testResults.style.display = 'block';
    }
  }

  async testSingleSelector(selector, type, category) {
    try {
      // Send message to active tab to test the selector
      if (this.isDemo) {
        // Demo mode - simulate results
        const mockCount = Math.floor(Math.random() * 10) + 1;
        return {
          type: type,
          selector: selector,
          count: mockCount,
          status: mockCount > 0 ? 'success' : 'warning',
          elements: [],
          demo: true
        };
      }

      // Real extension mode
      const response = await chrome.tabs.sendMessage(this.sourceTab.id, {
        type: 'TEST_SELECTOR',
        selector: selector,
        category: category
      });

      if (response && response.success) {
        return {
          type: type,
          selector: selector,
          count: response.count || 0,
          status: response.count > 0 ? 'success' : 'warning',
          elements: response.elements || []
        };
      } else {
        throw new Error(response?.error || 'Unknown error');
      }

    } catch (error) {
      console.warn(`Error testing ${type.toLowerCase()} selector "${selector}":`, error);
      return {
        type: type,
        selector: selector,
        count: 0,
        status: 'error',
        elements: [],
        error: error.message
      };
    }
  }

  displayTestResults(results) {
    const testResultsContent = document.getElementById('testResultsContent');
    if (!testResultsContent) {return;}

    testResultsContent.innerHTML = '';

    results.forEach((result, index) => {
      const resultItem = document.createElement('div');
      resultItem.className = 'test-result-item';

      const resultInfo = document.createElement('div');
      resultInfo.className = 'test-result-info';

      const selectorDiv = document.createElement('div');
      selectorDiv.className = 'test-result-selector';
      selectorDiv.textContent = `${result.type}: ${result.selector}`;

      const countDiv = document.createElement('div');
      countDiv.className = 'test-result-count';
      if (result.demo) {
        countDiv.textContent = `${result.count} elements found (demo mode)`;
      } else if (result.error) {
        countDiv.textContent = `Error: ${result.error}`;
      } else {
        countDiv.textContent = `${result.count} elements found`;
      }

      resultInfo.appendChild(selectorDiv);
      resultInfo.appendChild(countDiv);

      const statusDiv = document.createElement('div');
      statusDiv.className = `test-result-status ${result.status}`;
      statusDiv.textContent = result.status.toUpperCase();

      resultItem.appendChild(resultInfo);
      resultItem.appendChild(statusDiv);

      testResultsContent.appendChild(resultItem);
    });
  }

  clearSelectorInputs() {
    const containerSelector = document.getElementById('containerSelector');
    const imageSelector = document.getElementById('imageSelector');
    const linkSelector = document.getElementById('linkSelector');

    if (containerSelector) {containerSelector.value = '';}
    if (imageSelector) {imageSelector.value = 'img';}
    if (linkSelector) {linkSelector.value = '';}

    // Clear test results
    this.clearTestHighlights();
    const testResults = document.getElementById('testResults');
    if (testResults) {
      testResults.style.display = 'none';
    }

    this.logActivity('Selector inputs cleared', 'info');
  }

  async clearTestHighlights() {
    try {
      if (this.isDemo) {
        // Demo mode - just hide results
        console.log('Demo mode: clearing test highlights');
        return;
      }

      // Send message to active tab to clear highlights
      if (this.sourceTab && this.sourceTab.id) {
        await chrome.tabs.sendMessage(this.sourceTab.id, {
          type: 'CLEAR_TEST_HIGHLIGHTS'
        });
      }

      this.logActivity('Test highlights cleared', 'info');

    } catch (error) {
      console.warn('Error clearing test highlights:', error);
    }
  }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new StepTwoDashboard();
});
