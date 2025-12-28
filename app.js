// Data store
let appData = {
    usd: {
        supply: 0,
        price: 1,
        totalValue: 0,
        timestamp: null
    },
    btc: {
        supply: 0,
        price: 0,
        totalValue: 0,
        timestamp: null
    },
    erg: {
        supply: 0,
        price: 0,
        totalValue: 0,
        timestamp: null
    },
    doge: {
        supply: 0,
        price: 0,
        totalValue: 0,
        timestamp: null
    }
};

// Number formatting utilities
function formatNumber(num, decimals = 2) {
    if (num === 0 || num === null || num === undefined) return '-';
    
    if (num >= 1e12) {
        return (num / 1e12).toFixed(decimals) + 'T';
    } else if (num >= 1e9) {
        return (num / 1e9).toFixed(decimals) + 'B';
    } else if (num >= 1e6) {
        return (num / 1e6).toFixed(decimals) + 'M';
    } else if (num >= 1e3) {
        return num.toLocaleString('en-US', { 
            minimumFractionDigits: decimals, 
            maximumFractionDigits: decimals 
        });
    } else {
        return num.toLocaleString('en-US', { 
            minimumFractionDigits: Math.min(decimals, 8), 
            maximumFractionDigits: Math.min(decimals, 8) 
        });
    }
}

function formatFullNumber(num, decimals = 0) {
    if (num === 0 || num === null || num === undefined) return '-';
    return num.toLocaleString('en-US', { 
        minimumFractionDigits: decimals, 
        maximumFractionDigits: decimals 
    });
}

function getTimestamp() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit',
        hour12: false 
    });
}

// Animated number transition
function animateValue(element, start, end, duration = 600) {
    if (!element) return;
    
    element.classList.add('updating');
    
    const startTime = performance.now();
    const startNum = parseFloat(start) || 0;
    const endNum = parseFloat(end) || 0;
    const difference = endNum - startNum;

    function updateValue(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function for smooth animation
        const easeOutQuad = progress * (2 - progress);
        const current = startNum + (difference * easeOutQuad);
        
        element.textContent = current.toFixed(0);
        
        if (progress < 1) {
            requestAnimationFrame(updateValue);
        } else {
            element.classList.remove('updating');
        }
    }
    
    requestAnimationFrame(updateValue);
}

// API calls
async function fetchCryptoData() {
    try {
        const response = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ergo,dogecoin&order=market_cap_desc&per_page=3&page=1&sparkline=false&locale=en');
        
        if (!response.ok) {
            throw new Error('Failed to fetch crypto data');
        }
        
        const data = await response.json();
        
        const btcData = data.find(coin => coin.id === 'bitcoin');
        const ergData = data.find(coin => coin.id === 'ergo');
        const dogeData = data.find(coin => coin.id === 'dogecoin');
        
        return {
            btc: {
                supply: btcData?.circulating_supply || 0,
                price: btcData?.current_price || 0
            },
            erg: {
                supply: ergData?.circulating_supply || 0,
                price: ergData?.current_price || 0
            },
            doge: {
                supply: dogeData?.circulating_supply || 0,
                price: dogeData?.current_price || 0
            }
        };
    } catch (error) {
        console.error('Error fetching crypto data:', error);
        throw error;
    }
}

async function fetchUSDData() {
    try {
        // Using total US debt (public + private) as the complete USD money supply
        // This includes all USD created through the banking system via credit/lending
        // Total US debt as of 2024/2025: ~$100 trillion
        // This represents every USD in existence including credit expansion
        
        // Alternative: Fetch from FRED API for real-time data
        // const response = await fetch('https://api.fiscaldata.treasury.gov/...');
        
        return {
            supply: 100000000000000, // ~$100 trillion total USD debt/money supply
            price: 1
        };
    } catch (error) {
        console.error('Error fetching USD data:', error);
        // Return fallback value
        return {
            supply: 100000000000000,
            price: 1
        };
    }
}

// Main data fetch function
async function fetchData() {
    showLoading(true);
    hideError();
    
    try {
        const [cryptoData, usdData] = await Promise.all([
            fetchCryptoData(),
            fetchUSDData()
        ]);
        
        const timestamp = getTimestamp();
        
        // Update USD data
        appData.usd = {
            supply: usdData.supply,
            price: usdData.price,
            totalValue: usdData.supply * usdData.price,
            timestamp: timestamp
        };
        
        // Update crypto data
        appData.btc = {
            supply: cryptoData.btc.supply,
            price: cryptoData.btc.price,
            totalValue: cryptoData.btc.supply * cryptoData.btc.price,
            timestamp: timestamp
        };
        
        appData.erg = {
            supply: cryptoData.erg.supply,
            price: cryptoData.erg.price,
            totalValue: cryptoData.erg.supply * cryptoData.erg.price,
            timestamp: timestamp
        };
        
        appData.doge = {
            supply: cryptoData.doge.supply,
            price: cryptoData.doge.price,
            totalValue: cryptoData.doge.supply * cryptoData.doge.price,
            timestamp: timestamp
        };
        
        render();
        showLoading(false);
        
    } catch (error) {
        console.error('Error in fetchData:', error);
        showError();
        showLoading(false);
    }
}

// Calculate conversions
function calculateConversions(fromAsset) {
    const conversions = {};
    const fromValue = appData[fromAsset].totalValue;
    
    for (let asset in appData) {
        if (asset !== fromAsset) {
            if (appData[asset].price > 0) {
                conversions[asset] = fromValue / appData[asset].price;
            } else {
                conversions[asset] = 0;
            }
        }
    }
    
    return conversions;
}

// Render function
function render() {
    // USD Card
    updateCard('usd', {
        supply: appData.usd.supply,
        value: appData.usd.totalValue,
        timestamp: appData.usd.timestamp,
        conversions: calculateConversions('usd')
    });
    
    // BTC Card
    updateCard('btc', {
        supply: appData.btc.supply,
        value: appData.btc.totalValue,
        timestamp: appData.btc.timestamp,
        conversions: calculateConversions('btc')
    });
    
    // ERG Card
    updateCard('erg', {
        supply: appData.erg.supply,
        value: appData.erg.totalValue,
        timestamp: appData.erg.timestamp,
        conversions: calculateConversions('erg')
    });
    
    // DOGE Card
    updateCard('doge', {
        supply: appData.doge.supply,
        value: appData.doge.totalValue,
        timestamp: appData.doge.timestamp,
        conversions: calculateConversions('doge')
    });
}

function updateCard(asset, data) {
    // Update supply
    const supplyElement = document.getElementById(`${asset}-supply`);
    if (supplyElement) {
        supplyElement.textContent = formatFullNumber(data.supply, 0);
    }
    
    // Update total value
    const valueElement = document.getElementById(`${asset}-value`);
    if (valueElement) {
        valueElement.textContent = formatNumber(data.value, 2);
    }
    
    // Update timestamp
    const timestampElement = document.getElementById(`${asset}-timestamp`);
    if (timestampElement) {
        timestampElement.textContent = data.timestamp;
    }
    
    // Update conversions
    for (let targetAsset in data.conversions) {
        const conversionElement = document.getElementById(`${asset}-to-${targetAsset}`);
        if (conversionElement) {
            let decimals = 0;
            
            // Adjust decimals based on asset type
            if (targetAsset === 'btc') {
                decimals = 2;
            } else if (targetAsset === 'erg') {
                decimals = 0;
            } else if (targetAsset === 'doge') {
                decimals = 0;
            } else if (targetAsset === 'usd') {
                decimals = 0;
            }
            
            conversionElement.textContent = formatNumber(data.conversions[targetAsset], decimals);
        }
    }
}

// UI helpers
function showLoading(show) {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        if (show) {
            loadingElement.classList.add('active');
        } else {
            loadingElement.classList.remove('active');
        }
    }
}

function showError() {
    const errorElement = document.getElementById('error');
    if (errorElement) {
        errorElement.classList.add('active');
        
        // Hide after 5 seconds
        setTimeout(() => {
            hideError();
        }, 5000);
    }
}

function hideError() {
    const errorElement = document.getElementById('error');
    if (errorElement) {
        errorElement.classList.remove('active');
    }
}

// Initialize app
function init() {
    console.log('Initializing Live Money Supply Converter...');
    
    // Initial fetch
    fetchData();
    
    // Set up auto-refresh every 60 seconds
    setInterval(fetchData, 60000);
    
    console.log('App initialized. Data will refresh every 60 seconds.');
}

// Start the app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
