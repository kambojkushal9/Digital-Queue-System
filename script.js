// Global variables
let queues = {
    Clinic: [],
    Salon: [],
    Grocery: [],
    Bakery: [],
    Pharmacy: []
};

let nowServing = {
    Clinic: null,
    Salon: null,
    Grocery: null,
    Bakery: null,
    Pharmacy: null
};

let statistics = {
    Clinic: { waiting: 0, served: 0, totalWaitTime: 0 },
    Salon: { waiting: 0, served: 0, totalWaitTime: 0 },
    Grocery: { waiting: 0, served: 0, totalWaitTime: 0 },
    Bakery: { waiting: 0, served: 0, totalWaitTime: 0 },
    Pharmacy: { waiting: 0, served: 0, totalWaitTime: 0 }
};

let currentUserToken = null;
let lastTokenNumber = 100; // Starting token number
let currentServiceFilter = 'all';

// DOM Elements
const serviceSelect = document.getElementById('service-select');
const customerName = document.getElementById('customer-name');
const getTokenBtn = document.getElementById('get-token-btn');
const yourTokenSection = document.getElementById('your-token-section');
const yourTokenNumber = document.getElementById('your-token-number');
const yourTokenService = document.getElementById('your-token-service');
const yourTokenName = document.getElementById('your-token-name');
const tokenPosition = document.getElementById('token-position');
const estimatedTime = document.getElementById('estimated-time');
const cancelTokenBtn = document.getElementById('cancel-token-btn');
const queueList = document.getElementById('queue-list');
const nowServingContainer = document.getElementById('now-serving-container');
const adminServiceSelect = document.getElementById('admin-service-select');
const callNextBtn = document.getElementById('call-next-btn');
const resetQueueBtn = document.getElementById('reset-queue-btn');
const resetAllBtn = document.getElementById('reset-all-btn');
const toggleAdminBtn = document.getElementById('toggle-admin-btn');
const adminContent = document.getElementById('admin-content');
const tabButtons = document.querySelectorAll('.tab-btn');
const statsWaiting = document.getElementById('stats-waiting');
const statsServed = document.getElementById('stats-served');
const statsAvgTime = document.getElementById('stats-avg-time');
const dateTimeEl = document.getElementById('date-time');

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    // Load data from local storage if available
    loadFromLocalStorage();
    
    // Initialize the interface
    updateQueueDisplay();
    updateNowServingDisplay();
    updateStatsDisplay();
    updateDateTimeDisplay();
    
    // Set up event listeners
    setupEventListeners();
    
    // Update the datetime every minute
    setInterval(updateDateTimeDisplay, 60000);
    
    // Check for user's token in localStorage (in case of page refresh)
    if (currentUserToken) {
        showUserToken();
        updateUserTokenStatus();
    }
});

// Event listeners setup
function setupEventListeners() {
    // Get token button click
    getTokenBtn.addEventListener('click', handleGetToken);
    
    // Cancel token button click
    cancelTokenBtn.addEventListener('click', handleCancelToken);
    
    // Admin call next button click
    callNextBtn.addEventListener('click', handleCallNext);
    
    // Admin reset queue button click
    resetQueueBtn.addEventListener('click', handleResetQueue);
    
    // Admin reset all queues button click
    resetAllBtn.addEventListener('click', handleResetAllQueues);
    
    // Toggle admin panel
    toggleAdminBtn.addEventListener('click', toggleAdminPanel);
    
    // Tab buttons click for queue filtering
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            tabButtons.forEach(btn => btn.classList.remove('active'));
            
            // Add active class to clicked button
            button.classList.add('active');
            
            // Update the filter
            currentServiceFilter = button.dataset.service;
            
            // Update the queue display
            updateQueueDisplay();
        });
    });
    
    // Admin service selection change
    adminServiceSelect.addEventListener('change', updateStatsDisplay);
}

// Handle getting a new token
function handleGetToken() {
    // Validate service selection
    const service = serviceSelect.value;
    if (!service) {
        showNotification('Please select a service', 'error');
        return;
    }
    
    // Check if user already has a token
    if (currentUserToken) {
        showNotification('You already have an active token', 'warning');
        return;
    }
    
    // Generate token
    const name = customerName.value.trim() || 'Anonymous';
    const tokenNumber = ++lastTokenNumber;
    const token = {
        number: tokenNumber,
        service: service,
        name: name,
        createdAt: new Date(),
        position: queues[service].length + 1
    };
    
    // Add token to the queue
    queues[service].push(token);
    
    // Update statistics
    statistics[service].waiting++;
    
    // Save current user token
    currentUserToken = token;
    
    // Update UI
    showUserToken();
    updateQueueDisplay();
    updateStatsDisplay();
    saveToLocalStorage();
    
    // Show success notification
    showNotification(`Token #${tokenNumber} issued for ${service}`, 'success');
}

// Display user token information
function showUserToken() {
    if (!currentUserToken) return;
    
    yourTokenSection.classList.remove('hidden');
    yourTokenNumber.textContent = currentUserToken.number;
    yourTokenService.textContent = currentUserToken.service;
    yourTokenName.textContent = currentUserToken.name;
    
    updateUserTokenStatus();
}

// Update user token status (position, estimated time)
function updateUserTokenStatus() {
    if (!currentUserToken) return;
    
    const service = currentUserToken.service;
    let position = 1;
    
    // Find position in queue
    for (let i = 0; i < queues[service].length; i++) {
        if (queues[service][i].number === currentUserToken.number) {
            position = i + 1;
            break;
        }
    }
    
    // Update UI with position and estimated time
    tokenPosition.textContent = position;
    
    // Calculate estimated wait time (3 minutes per person)
    const estimatedMinutes = position * 3;
    estimatedTime.textContent = `${estimatedMinutes} min`;
}

// Handle canceling a token
function handleCancelToken() {
    if (!currentUserToken) return;
    
    const service = currentUserToken.service;
    const number = currentUserToken.number;
    
    // Find token in queue
    const index = queues[service].findIndex(token => token.number === number);
    
    if (index !== -1) {
        // Remove token from queue
        queues[service].splice(index, 1);
        
        // Update statistics
        statistics[service].waiting--;
        
        // Clear current user token
        currentUserToken = null;
        
        // Update UI
        yourTokenSection.classList.add('hidden');
        updateQueueDisplay();
        updateStatsDisplay();
        saveToLocalStorage();
        
        // Show notification
        showNotification(`Token #${number} has been canceled`, 'info');
    }
}

// Handle calling next customer
function handleCallNext() {
    const service = adminServiceSelect.value;
    
    if (queues[service].length === 0) {
        showNotification(`No customers waiting for ${service}`, 'info');
        return;
    }
    
    // Get next token in queue
    const nextToken = queues[service].shift();
    
    // Calculate wait time
    const waitTime = (new Date() - nextToken.createdAt) / (1000 * 60); // in minutes
    
    // Update statistics
    statistics[service].waiting--;
    statistics[service].served++;
    statistics[service].totalWaitTime += waitTime;
    
    // Update now serving
    nowServing[service] = nextToken;
    
    // Update UI
    updateQueueDisplay();
    updateNowServingDisplay();
    updateStatsDisplay();
    
    // Check if the current user's token was called
    if (currentUserToken && currentUserToken.number === nextToken.number) {
        currentUserToken = null;
        yourTokenSection.classList.add('hidden');
    } else if (currentUserToken) {
        updateUserTokenStatus();
    }
    
    saveToLocalStorage();
    
    // Show notification
    showNotification(`Now serving token #${nextToken.number} for ${service}`, 'success');
}

// Handle resetting a specific queue
function handleResetQueue() {
    const service = adminServiceSelect.value;
    
    if (confirm(`Are you sure you want to reset the ${service} queue?`)) {
        // Check if current user has a token in this queue
        if (currentUserToken && currentUserToken.service === service) {
            currentUserToken = null;
            yourTokenSection.classList.add('hidden');
        }
        
        // Reset queue and statistics
        queues[service] = [];
        nowServing[service] = null;
        statistics[service] = { waiting: 0, served: 0, totalWaitTime: 0 };
        
        // Update UI
        updateQueueDisplay();
        updateNowServingDisplay();
        updateStatsDisplay();
        saveToLocalStorage();
        
        // Show notification
        showNotification(`${service} queue has been reset`, 'warning');
    }
}

// Handle resetting all queues
function handleResetAllQueues() {
    if (confirm('Are you sure you want to reset ALL queues? This action cannot be undone.')) {
        // Reset all queues and statistics
        for (const service in queues) {
            queues[service] = [];
            nowServing[service] = null;
            statistics[service] = { waiting: 0, served: 0, totalWaitTime: 0 };
        }
        
        // Reset current user token
        currentUserToken = null;
        yourTokenSection.classList.add('hidden');
        
        // Reset last token number
        lastTokenNumber = 100;
        
        // Update UI
        updateQueueDisplay();
        updateNowServingDisplay();
        updateStatsDisplay();
        saveToLocalStorage();
        
        // Show notification
        showNotification('All queues have been reset', 'warning');
    }
}

// Toggle admin panel visibility
function toggleAdminPanel() {
    adminContent.classList.toggle('hidden');
    
    // Update toggle button icon
    const icon = toggleAdminBtn.querySelector('i');
    if (adminContent.classList.contains('hidden')) {
        icon.className = 'fas fa-chevron-down';
    } else {
        icon.className = 'fas fa-chevron-up';
    }
}

// Update queue display based on filter
function updateQueueDisplay() {
    // Clear previous content
    queueList.innerHTML = '';
    
    let hasItems = false;
    let allQueues = [];
    
    // Collect tokens based on filter
    if (currentServiceFilter === 'all') {
        for (const service in queues) {
            queues[service].forEach(token => {
                allQueues.push({...token, position: getPositionInQueue(token)});
            });
        }
    } else {
        allQueues = queues[currentServiceFilter].map(token => ({
            ...token, 
            position: getPositionInQueue(token)
        }));
    }
    
    // Sort by position
    allQueues.sort((a, b) => a.position - b.position);
    
    // Create queue items
    if (allQueues.length > 0) {
        hasItems = true;
        allQueues.forEach(token => {
            const queueItem = createQueueItem(token);
            queueList.appendChild(queueItem);
        });
    }
    
    // Show empty state if no items
    if (!hasItems) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.textContent = 'Queue is empty';
        queueList.appendChild(emptyState);
    }
}

// Create a queue item element
function createQueueItem(token) {
    const queueItem = document.createElement('div');
    queueItem.className = 'queue-item';
    
    // Highlight user's token
    if (currentUserToken && token.number === currentUserToken.number) {
        queueItem.style.border = '2px solid var(--accent-color)';
    }
    
    const timeWaiting = Math.floor((new Date() - token.createdAt) / (1000 * 60)); // minutes
    
    queueItem.innerHTML = `
        <div class="queue-item-left">
            <div class="queue-number">${token.number}</div>
            <div class="queue-details">
                <div class="queue-name">${token.name}</div>
                <div class="queue-service">${token.service}</div>
            </div>
        </div>
        <div class="queue-time">Waiting: ${timeWaiting} min</div>
    `;
    
    return queueItem;
}

// Update now serving display
function updateNowServingDisplay() {
    // Clear previous content
    nowServingContainer.innerHTML = '';
    
    let hasItems = false;
    
    // Create now serving items
    for (const service in nowServing) {
        if (nowServing[service]) {
            hasItems = true;
            const token = nowServing[service];
            
            const servingItem = document.createElement('div');
            servingItem.className = 'now-serving-item';
            servingItem.innerHTML = `
                <div class="now-serving-number">${token.number}</div>
                <div class="now-serving-service">${token.service}</div>
            `;
            
            nowServingContainer.appendChild(servingItem);
        }
    }
    
    // Show empty state if no items
    if (!hasItems) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.textContent = 'No active tokens';
        nowServingContainer.appendChild(emptyState);
    }
}

// Update statistics display
function updateStatsDisplay() {
    const service = adminServiceSelect.value;
    const stats = statistics[service];
    
    statsWaiting.textContent = stats.waiting;
    statsServed.textContent = stats.served;
    
    // Calculate average wait time
    const avgTime = stats.served > 0 ? Math.round(stats.totalWaitTime / stats.served) : 0;
    statsAvgTime.textContent = `${avgTime} min`;
}

// Update date and time display
function updateDateTimeDisplay() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };
    dateTimeEl.textContent = now.toLocaleDateString('en-US', options);
}

// Helper function to get position in queue
function getPositionInQueue(token) {
    const service = token.service;
    let position = 1;
    
    // Find position in queue
    for (let i = 0; i < queues[service].length; i++) {
        if (queues[service][i].number === token.number) {
            position = i + 1;
            break;
        }
    }
    
    return position;
}

// Show notification
function showNotification(message, type = 'info') {
    const container = document.getElementById('notification-container');
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    // Set icon based on type
    let icon = 'info-circle';
    switch (type) {
        case 'success': icon = 'check-circle'; break;
        case 'error': icon = 'times-circle'; break;
        case 'warning': icon = 'exclamation-triangle'; break;
    }
    
    notification.innerHTML = `
        <div class="notification-icon">
            <i class="fas fa-${icon}"></i>
        </div>
        <div class="notification-content">
            <div class="notification-message">${message}</div>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
        <div class="notification-progress">
            <div class="notification-progress-bar"></div>
        </div>
    `;
    
    // Add to container
    container.appendChild(notification);
    
    // Add close button functionality
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.remove();
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Save data to local storage
function saveToLocalStorage() {
    const data = {
        queues,
        nowServing,
        statistics,
        currentUserToken,
        lastTokenNumber
    };
    
    localStorage.setItem('queueSystemData', JSON.stringify(data));
}

// Load data from local storage
function loadFromLocalStorage() {
    const savedData = localStorage.getItem('queueSystemData');
    
    if (savedData) {
        const data = JSON.parse(savedData);
        
        // Restore dates from string format
        for (const service in data.queues) {
            data.queues[service].forEach(token => {
                token.createdAt = new Date(token.createdAt);
            });
        }
        
        for (const service in data.nowServing) {
            if (data.nowServing[service]) {
                data.nowServing[service].createdAt = new Date(data.nowServing[service].createdAt);
            }
        }
        
        // Restore data
        queues = data.queues;
        nowServing = data.nowServing;
        statistics = data.statistics;
        currentUserToken = data.currentUserToken;
        
        if (currentUserToken) {
            currentUserToken.createdAt = new Date(currentUserToken.createdAt);
        }
        
        lastTokenNumber = data.lastTokenNumber;
    }
}

// Add favicon.svg content if not present
// This is a simple SVG favicon to match the queue system theme
if (!document.querySelector('link[rel="icon"]')) {
    const linkEl = document.createElement('link');
    linkEl.rel = 'icon';
    linkEl.type = 'image/svg+xml';
    linkEl.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y="80" font-size="80" fill="%234a6fa5">Q</text></svg>';
    document.head.appendChild(linkEl);
}

// Dark Particle Background Animation
(function () {
    const canvas = document.getElementById("queueBackground");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const colors = ["#00ffcc", "#33ccff", "#99ffcc"];
    const maxParticles = 80;
    let particlesArray = [];

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.radius = Math.random() * 2 + 1;
            this.speedX = Math.random() * 1 - 0.5;
            this.speedY = Math.random() * 1 - 0.5;
            this.color = colors[Math.floor(Math.random() * colors.length)];
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;

            if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
            if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
    }

    function connectParticles() {
        for (let i = 0; i < particlesArray.length; i++) {
            for (let j = i; j < particlesArray.length; j++) {
                const dx = particlesArray[i].x - particlesArray[j].x;
                const dy = particlesArray[i].y - particlesArray[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < 100) {
                    ctx.strokeStyle = "rgba(255,255,255,0.05)";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(particlesArray[i].x, particlesArray[i].y);
                    ctx.lineTo(particlesArray[j].x, particlesArray[j].y);
                    ctx.stroke();
                }
            }
        }
    }

    function initParticles() {
        particlesArray = [];
        for (let i = 0; i < maxParticles; i++) {
            particlesArray.push(new Particle());
        }
    }

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particlesArray.forEach(p => {
            p.update();
            p.draw();
        });
        connectParticles();
        requestAnimationFrame(animateParticles);
    }

    initParticles();
    animateParticles();
})();
