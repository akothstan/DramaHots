// Translation system for Gateway PHP pages
const translations = {
  en: {
    // Payment Modal
    paymentTitle: 'Pay TSH 2000/= to Continue',
    paymentDescription: 'Join the group with all connections\nGroup with all connections TZ\nAll connections available',
    phoneNumberLabel: 'Phone number with money',
    phoneNumberPlaceholder: 'Enter phone number',
    payButton: 'Pay',
    downloadNow: 'Download Now',
    
    // Payment Process
    continuePayment: 'Continue payment...',
    completePaymentMessage: 'Please complete payment on your phone',
    checkPhonePrompt: 'Check your phone for USSD prompt',
    enterPinPrompt: 'Enter your PIN to complete payment',
    waitingConfirmation: 'Waiting for confirmation...',
    cancel: 'Cancel',
    
    // Payment Results
    paymentSuccessful: 'Payment Successful!',
    redirectingMessage: 'Redirecting to download page...',
    orderId: 'Order ID',
    paymentFailed: 'Payment Failed',
    paymentFailedMessage: 'Your payment could not be processed',
    tryAgain: 'Try Again',
    paymentTimeout: 'Payment Timeout',
    paymentTimeoutMessage: 'We\'re still waiting for payment confirmation',
    continueWaiting: 'Continue Waiting',
    startOver: 'Start Over',
    
    // Error Messages
    phoneRequired: 'Phone number is required',
    invalidPhone: 'Please enter a valid 10-digit phone number (06XXXXXXXX or 07XXXXXXXX)',
    networkError: 'Network error. Please check your connection and try again.',
    paymentFailedGeneric: 'Payment failed. Please try again.',

    // Money Operators
    supportedOperators: 'Supported Payment Methods',
    operatorsNote: 'All major mobile money operators supported'
  },
  
  sw: {
    // Payment Modal
    paymentTitle: 'Lipia TSH 2000/= Kuendelea',
    paymentDescription: 'Jiunge Na Group la connection zote\nGroup la malaya wote TZ\nConnection zote zipo',
    phoneNumberLabel: 'Namba ya simu yenye hela',
    phoneNumberPlaceholder: 'Jaza namba ya simu',
    payButton: 'Lipia',
    downloadNow: 'Pakua Sasa',
    
    // Payment Process
    continuePayment: 'Endelea kulipia...',
    completePaymentMessage: 'Tafadhali Kamilisha malipo kwa simu yako',
    checkPhonePrompt: 'Angalia simu yako kwa ujumbe wa malipo',
    enterPinPrompt: 'Ingiza PIN yako unapoulizwa',
    waitingConfirmation: 'Subiri uthibitisho...',
    cancel: 'Ghairi',
    
    // Payment Results
    paymentSuccessful: 'Malipo Yamefanikiwa!',
    redirectingMessage: 'Inaongoza kwenye ukurasa wa kupakua...',
    orderId: 'Namba ya Agizo',
    paymentFailed: 'Malipo Yameshindwa',
    paymentFailedMessage: 'Malipo yako hayakuweza kuchakatwa',
    tryAgain: 'Jaribu Tena',
    paymentTimeout: 'Muda wa Malipo Umeisha',
    paymentTimeoutMessage: 'Bado tunasubiri uthibitisho wa malipo',
    continueWaiting: 'Endelea Kusubiri',
    startOver: 'Anza Upya',
    
    // Error Messages
    phoneRequired: 'Namba ya simu inahitajika',
    invalidPhone: 'Tafadhali ingiza namba sahihi ya simu ya tarakimu 10 (06XXXXXXXX au 07XXXXXXXX)',
    networkError: 'Hitilafu ya mtandao. Tafadhali angalia muunganisho wako na ujaribu tena.',
    paymentFailedGeneric: 'Malipo yameshindwa. Tafadhali jaribu tena.',

    // Money Operators
    supportedOperators: 'Njia za Malipo Zinazotumika',
    operatorsNote: 'Watoa huduma wakuu wa pesa za simu wanaunga mkono',
    
    // Payment Warnings
    defaultNumberWarning: 'Nambari hii ni ile uliyotumia wakati wa kujiandikisha kwenye akaunti yako, kwa hivyo itatumika kwa malipo kwa ajili ya usalama. Haiwezi kubadilishwa, kwa hivyo hakikisha una pesa za kutosha katika akaunti na nambari hii hasa.',
    minimumAmountWarning: 'Lazima uwe na zaidi ya kiasi kilichoonyeshwa katika akaunti yako. Kwa mfano, kulipa TSh 2,000, unahitaji zaidi ya TSh 2,000 katika akaunti yako.',
    
    // Payment Status
    completed: 'Imekamilika',
    pending: 'Inangoja',
    failed: 'Imeshindwa',
    cancelled: 'Imefutwa',
    checking: 'Inakaguliwa',
    
    // Payment Instructions
    checkPhoneForPrompt: 'Angalia simu yako kwa ujumbe wa malipo',
    enterPinWhenPrompted: 'Ingiza PIN yako unapoulizwa',
    waitForConfirmation: 'Subiri uthibitisho',
    subscriptionWillActivate: 'Michango yako yatawashwa kiotomatiki baada ya malipo yanayofanikiwa',
    checkingPaymentStatusAuto: 'Inakaguliwa hali ya malipo kiotomatiki...',
    
    // Common Terms
    payments: 'Malipo',
    subscriptions: 'Michango',
    viewPaymentHistory: 'Angalia Historia ya Malipo',
    createTestUser: 'Tengeneza Mtumiaji wa Majaribio',
    needToTestPayments: 'Unahitaji kujaribu malipo? Tengeneza mtumiaji wa majaribio:',
    testUserCreated: 'Mtumiaji wa majaribio ameundwa kikamilifu! Sasa unaweza kufanya malipo.',
    errorCreatingTestUser: 'Hitilafu katika kuunda mtumiaji wa majaribio. Tafadhali jaribu tena.',
    paymentInitiationFailed: 'Kuanzisha malipo kumeshindwa. Tafadhali jaribu tena.',
    
    // Subscription Status
    active: 'Inatumika',
    inactive: 'Haijatumika',
    expired: 'Imeisha',
    renewal: 'Ufuatiliaji',
    upgrade: 'Kupandisha',
    from: 'Kutoka',
    currentlyActive: 'Michango inayotumika sasa',
    
    // Admin Terms
    adminPanel: 'Paneli ya Msimamizi',
    manageUsers: 'Simamia Watumiaji',
    managePayments: 'Simamia Malipo',
    manageContent: 'Simamia Maudhui',
    manageAdmins: 'Simamia Wasimamizi',
    totalUsers: 'Jumla ya Watumiaji',
    totalPayments: 'Jumla ya Malipo',
    totalRevenue: 'Jumla ya Mapato',
    manual: 'Mkono',
    blocked: 'Imezuiwa',
    
    // Common Actions
    view: 'Angalia',
    edit: 'Hariri',
    delete: 'Futa',
    confirm: 'Thibitisha',
    save: 'Hifadhi',
    search: 'Tafuta',
    filter: 'Chuja',
    refresh: 'Sasisha',
    
    // Time and Date
    today: 'Leo',
    yesterday: 'Jana',
    thisWeek: 'Wiki Hii',
    thisMonth: 'Mwezi Huu',
    lastMonth: 'Mwezi Ulopita',
    createdAt: 'Imeundwa Tarehe',
    updatedAt: 'Imesasishwa Tarehe',
    completedAt: 'Imekamilika Tarehe',
    
    // Error Messages
    noPaymentHistory: 'Hakuna Historia ya Malipo',
    noPaymentsYet: 'Hujafanya malipo yoyote bado',
    noSubscriptionHistory: 'Hakuna Historia ya Michango',
    noSubscriptionsYet: 'Huna michango yoyote bado'
  }
};

// Language management
let currentLanguage = 'sw'; // Default to Swahili

// Get translation function
function t(key) {
  return translations[currentLanguage][key] || key;
}

// Set language function
function setLanguage(lang) {
  if (lang === 'en' || lang === 'sw') {
    currentLanguage = lang;
    localStorage.setItem('gateway-language', lang);
    updatePageContent();
  }
}

// Get saved language from localStorage
function loadSavedLanguage() {
  const saved = localStorage.getItem('gateway-language');
  if (saved && (saved === 'en' || saved === 'sw')) {
    currentLanguage = saved;
  }
}

// Update all translatable content on the page
function updatePageContent() {
  // Update all elements with data-translate attribute
  const translatableElements = document.querySelectorAll('[data-translate]');
  translatableElements.forEach(element => {
    const key = element.getAttribute('data-translate');
    if (key && translations[currentLanguage][key]) {
      if (key === 'paymentDescription') {
        element.innerHTML = t(key).replace(/\n/g, '<br>');
      } else {
        element.textContent = t(key);
      }
    }
  });

  // Update placeholders
  const placeholderElements = document.querySelectorAll('[data-translate-placeholder]');
  placeholderElements.forEach(element => {
    const key = element.getAttribute('data-translate-placeholder');
    if (key && translations[currentLanguage][key]) {
      element.placeholder = t(key);
    }
  });
}

// Initialize language system
function initializeLanguage() {
  loadSavedLanguage();
  updatePageContent();
  
  // Add language toggle button if it doesn't exist
  addLanguageToggle();
}

// Add language toggle button
function addLanguageToggle() {
  // Check if toggle already exists
  if (document.getElementById('languageToggle')) {
    return;
  }
  
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'languageToggle';
  toggleBtn.innerHTML = `
    <span style="margin-right: 5px;">🌐</span>
    <span>${currentLanguage === 'en' ? 'SW' : 'EN'}</span>
  `;
  toggleBtn.style.cssText = `
    position: fixed;
    top: 20px;
    left: 20px;
    z-index: 1000;
    background: rgba(0, 123, 255, 0.9);
    color: white;
    border: none;
    padding: 10px 15px;
    border-radius: 25px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    backdrop-filter: blur(10px);
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
  `;
  
  toggleBtn.addEventListener('click', () => {
    const newLang = currentLanguage === 'en' ? 'sw' : 'en';
    setLanguage(newLang);
    toggleBtn.querySelector('span:last-child').textContent = newLang === 'en' ? 'SW' : 'EN';
  });
  
  toggleBtn.addEventListener('mouseenter', () => {
    toggleBtn.style.transform = 'translateY(-2px)';
    toggleBtn.style.boxShadow = '0 6px 20px rgba(0,123,255,0.4)';
  });
  
  toggleBtn.addEventListener('mouseleave', () => {
    toggleBtn.style.transform = 'translateY(0)';
    toggleBtn.style.boxShadow = 'none';
  });
  
  document.body.appendChild(toggleBtn);
}

// Export functions for global use
window.t = t;
window.setLanguage = setLanguage;
window.initializeLanguage = initializeLanguage;
