const chatBox = document.getElementById('chatBox');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const chatToggleBtn = document.getElementById('chatToggleBtn');
const chatWidget = document.getElementById('chatWidget');

const offers = {
  internet: [
    '২ জিবি | ৪৮ টাকা | ৩ দিন',
    '৩ জিবি | ৬৮ টাকা | ৩ দিন',
    '৫ জিবি | ১০৮ টাকা | ৭ দিন',
    '৮ জিবি | ১৪৮ টাকা | ৭ দিন',
    '১২ জিবি | ১৯৮ টাকা | ১০ দিন',
    '২০ জিবি | ২৯৮ টাকা | ১৫ দিন',
    '৩০ জিবি | ৫৯৮ টাকা | ৩০ দিন',
    '৪৫ জিবি | ৬৯৮ টাকা | ৩০ দিন',
    '৮০ জিবি | ৮৯৮ টাকা | ৩০ দিন',
    '১৫০ জিবি | ৯৯৯ টাকা | ৩০ দিন',
  ],
  combo: [
    '📦 ২০০ মিনিট + ৫ জিবি ডেটা | ৩৯৯ টাকা | ৩০ দিন',
    '📦 ৩৫০ মিনিট + ১০ জিবি ডেটা | ৫৯৯ টাকা | ৩০ দিন',
    '📦 ৫০০ মিনিট + ১৫ জিবি ডেটা | ৭৯৯ টাকা | ৩০ দিন',
  ],
  social: {
    facebook: [
      '📘 ২ জিবি ফেইসবুক | ৩ দিন | ৩৪ টাকা',
      '📘 ৪ জিবি ফেইসবুক | ৭ দিন | ৭৪ টাকা',
      '📘 ১০ জিবি ফেইসবুক | ৩০ দিন | ১৯৯ টাকা',
    ],
    youtube: [
      '▶️ ৩ জিবি ইউটিউব | ৩ দিন | ৩৯ টাকা',
      '▶️ ৬ জিবি ইউটিউব | ৭ দিন | ৮৯ টাকা',
      '▶️ ১২ জিবি ইউটিউব | ৩০ দিন | ২২৯ টাকা',
    ],
  },
};

// স্টেট
let conversationStage = 'initial'; // initial -> main
let userName = null;
let askedName = false;
let idleTimer = null;

// রিকমেন্ডার স্টেট
let recommenderStage = null; // null | 'askDays' | 'askBudget'
let tempUsage = { days: null, budget: null };

const howAreYouReplies = [
  'অনেক ভালো আছি, আপনার জিজ্ঞাসার জন্য ধন্যবাদ! 😊',
  'ভালো আছি আলহামদুলিল্লাহ, আপনি কেমন আছেন? 🙂',
  'দারুণ আছি! আপনার জন্য বেস্ট অফার খুঁজে দিতে প্রস্তুত। 😄',
];

// Events
sendBtn.addEventListener('click', handleSend);
userInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleSend();
});

chatToggleBtn.addEventListener('click', () => {
  chatWidget.classList.toggle('hidden');
  if (chatWidget.classList.contains('hidden')) {
    chatToggleBtn.textContent = '💬 GP AI';
  } else {
    chatToggleBtn.textContent = '✖ বন্ধ করুন';
    resetIdleTimer();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  initChat();
});

// === Core Flow ===
function initChat() {
  const greeting = getGreetingByTime();
  appendBotMsg(`${greeting} আমি GP AI`);
  appendBotMsg('আপনি কেমন আছেন?\nআপনাকে কিভাবে সাহায্য করতে পারি?');

  conversationStage = 'initial';
  resetIdleTimer(); // যদি কিছু না বলে, 20s পরে অপশন দেখাবে
}

function handleSend() {
  const text = userInput.value.trim();
  if (!text) return;

  appendUserMsg(text);
  userInput.value = '';
  resetIdleTimer();

  const lower = text.toLowerCase();

  // নাম নেওয়ার ফেজ (small talk থেকে)
  if (!userName && askedName && !recommenderStage) {
    userName = extractName(text) || text;
    appendBotMsg(`ধন্যবাদ ${userName}! 🎉`);
    appendBotMsg(
      'এখন বলুন, আপনি ইন্টারনেট প্যাক, কম্বো অফার নাকি ফেইসবুক/ইউটিউব প্যাক দেখতে চান?'
    );
    showMainOptions();
    askedName = false;
    conversationStage = 'main';
    return;
  }

  // রিকমেন্ডার ফ্লো চলতেছে
  if (recommenderStage) {
    handleRecommenderReply(text);
    return;
  }

  // ইউজার যদি "কেমন আছেন" বলে
  if (isHowAreYou(lower) && conversationStage === 'initial') {
    conversationStage = 'smallTalk';
    replyHowAreYouFlow();
    return;
  }

  // প্রথম রিপ্লাই (initial stage) - যেমন "ভাল আছি", "আলহামদুলিল্লাহ", ইত্যাদি
  if (conversationStage === 'initial') {
    appendBotMsg('শুনে ভালো লাগলো! 😊');
    appendBotMsg(
      'আপনি ইন্টারনেট প্যাক, কম্বো অফার বা সোশ্যাল প্যাক দেখতে চাইলে নিচের অপশন থেকে বেছে নিন।'
    );
    showMainOptions();
    conversationStage = 'main';
    return;
  }

  // বেস্ট প্যাক সাজেস্ট করার Intent
  if (isRecommendIntent(lower)) {
    startRecommenderFlow();
    return;
  }

  // নরমাল কিওয়ার্ড / ডিউরেশন / ক্যাটাগরি
  const keyword = detectKeyword(text);
  const duration = detectDuration(text);
  const category = detectCategory(text);

  showTyping();

  setTimeout(() => {
    removeTyping();

    // সোশ্যাল ক্যাটাগরি (ফেইসবুক/ইউটিউব)
    if (category) {
      showSocialOffers(category);
      askAnythingElse();
      return;
    }

    // শুধু ৭/৩০ দিনের প্যাক লিখলেও ডিউরেশন অফার দেখাবে
    if (duration && !keyword) {
      showDurationOffers(duration);
      askAnythingElse();
      return;
    }

    // শুধু "সস্তা প্যাক / লো বাজেট প্যাক" লিখলেও সস্তা ইন্টারনেট সাজেস্ট করবে
    if (isCheapIntent(lower) && !keyword) {
      const cheapest = getCheapestOffer(offers.internet);
      if (cheapest) {
        appendBotMsg(
          `${
            userName ? userName + ', ' : ''
          }লো বাজেটের জন্য আপনাকে আমি এই প্যাকটি সাজেস্ট করছি 👇`
        );
        showSingleOffer(cheapest);
        appendBotMsg(
          'এই ধরনের আরও প্যাক দেখতে চাইলে শুধু আবার লিখুন "ইন্টারনেট" বা অপশন থেকে বেছে নিন।'
        );
      } else {
        appendBotMsg('দুঃখিত, এই মুহূর্তে কোন লো বাজেট প্যাক খুঁজে পাইনি।');
      }
      askAnythingElse();
      return;
    }

    if (keyword) {
      if (keyword === 'internet') {
        if (duration) {
          // ডিউরেশন অনুযায়ী সাজেস্ট
          showDurationOffers(duration);
          askAnythingElse();
        } else if (isCheapIntent(lower)) {
          // লো বাজেট সাজেস্ট
          const cheapest = getCheapestOffer(offers.internet);
          if (cheapest) {
            appendBotMsg(
              `${
                userName ? userName + ', ' : ''
              }লো বাজেটের জন্য আপনাকে আমি এই প্যাকটি সাজেস্ট করছি 👇`
            );
            showSingleOffer(cheapest);
            appendBotMsg(
              'এই ধরনের আরও প্যাক দেখতে চাইলে শুধু আবার লিখুন "ইন্টারনেট" বা অপশন থেকে বেছে নিন।'
            );
          } else {
            appendBotMsg('দুঃখিত, এই মুহূর্তে কোন লো বাজেট প্যাক খুঁজে পাইনি।');
          }
          askAnythingElse();
        } else {
          // নরমাল ইন্টারনেট – র‌্যান্ডম কিছু প্যাক
          appendBotMsg(
            `অবশ্যই ${
              userName ? userName + ',' : ''
            } এখানে কিছু জনপ্রিয় ইন্টারনেট প্যাক দেখুন:`
          );
          showOffers('internet');
          askAnythingElse();
        }
      } else if (keyword === 'combo') {
        appendBotMsg(
          `দারুণ পছন্দ ${
            userName ? userName + '!' : '!'
          } এখানে কিছু কম্বো অফার দেখুন:`
        );
        showOffers('combo');
        askAnythingElse();
      } else if (keyword === 'balance') {
        showBalanceInfo();
        askAnythingElse();
      } else if (keyword === 'minute') {
        appendBotMsg(
          'মিনিট অফারের জন্য আমরা শীঘ্রই নতুন প্যাক যুক্ত করবো। আপাতত আপনি আমাদের কম্বো অফারগুলো দেখতে পারেন।'
        );
        showOffers('combo');
        askAnythingElse();
      }
    } else {
      appendBotMsg(
        'দুঃখিত, আপনার অনুরোধটি ঠিক বুঝতে পারিনি। 😊\n' +
          'আপনি কি ইন্টারনেট প্যাক, কম্বো অফার, নাকি ফেইসবুক/ইউটিউব প্যাক দেখতে চান?'
      );
      showMainOptions();
    }
  }, 400);
}

// === Time-based greeting ===
function getGreetingByTime() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'সুপ্রভাত 🌤️';
  if (hour >= 12 && hour < 18) return 'শুভ বিকাল ☀️';
  if (hour >= 18 && hour < 23) return 'শুভ সন্ধ্যা 🌆';
  return 'শুভ রাত্রি 🌙';
}

function getRandom(arr) {
  return Math.floor(Math.random() * arr.length);
}

function getRandomSubset(arr, count) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

// === Intent Detection ===
function isHowAreYou(text) {
  const t = text.replace(/\s+/g, '');
  const patterns = [
    'কেমনআছেন',
    'আপনিকেমনআছেন',
    'কেমনআছো',
    'কেমনআছেনজি',
    'howareyou',
    'howryou',
  ];
  return patterns.some(p => t.includes(p));
}

function detectKeyword(text) {
  const t = text.toLowerCase();

  if (
    t.includes('ইন্টারনেট') ||
    t.includes('ইন্টারনেট প্যাক') ||
    t.includes('ডাটা') ||
    t.includes('ডেটা') ||
    t.includes('internet') ||
    t.includes('net')
  ) {
    return 'internet';
  }

  if (
    t.includes('কম্বো') ||
    t.includes('কম্বো অফার') ||
    t.includes('combo') ||
    t.includes('প্যাকেজ') ||
    t.includes('মিনিট আর ইন্টারনেট')
  ) {
    return 'combo';
  }

  if (t.includes('ব্যালেন্স') || t.includes('balance')) {
    return 'balance';
  }

  if (t.includes('মিনিট') || t.includes('minute') || t.includes('min')) {
    return 'minute';
  }

  return null;
}

// ৭ দিন / ৩০ দিন ডিটেক্ট
function detectDuration(text) {
  const t = text.replace(/\s+/g, '').toLowerCase();

  if (
    t.includes('৭দিন') ||
    t.includes('7দিন') ||
    t.includes('৭দিনের') ||
    t.includes('7day') ||
    t.includes('7days')
  ) {
    return 7;
  }

  if (
    t.includes('৩০দিন') ||
    t.includes('30দিন') ||
    t.includes('৩০দিনের') ||
    t.includes('30day') ||
    t.includes('30days') ||
    t.includes('মাসেরইন্টারনেট')
  ) {
    return 30;
  }

  return null;
}

// ফেইসবুক / ইউটিউব ক্যাটাগরি
function detectCategory(text) {
  const t = text.toLowerCase();

  if (
    t.includes('ফেইসবুক') ||
    t.includes('ফেসবুক') ||
    t.includes('facebook') ||
    t.includes('fb প্যাক')
  ) {
    return 'facebook';
  }

  if (t.includes('ইউটিউব') || t.includes('youtube') || t.includes('yt প্যাক')) {
    return 'youtube';
  }

  return null;
}

// লো বাজেট intent
function isCheapIntent(text) {
  const t = text.toLowerCase();
  return (
    t.includes('সস্তা') ||
    t.includes('কম দাম') ||
    t.includes('কমদাম') ||
    t.includes('লো বাজেট') ||
    t.includes('low budget') ||
    t.includes('ছোট প্যাক') ||
    t.includes('স্মল প্যাক')
  );
}

// বেস্ট প্যাক intent
function isRecommendIntent(text) {
  const t = text.toLowerCase();
  return (
    t.includes('বেস্ট প্যাক') ||
    t.includes('বেস্ট অফার') ||
    t.includes('সাজেস্ট কর') ||
    t.includes('সাজেস্ট করো') ||
    t.includes('suggest') ||
    t.includes('recommend') ||
    t.includes('রেকমেন্ড') ||
    t.includes('আমার জন্য বেস্ট')
  );
}

// === Price & Data Parsing ===
function extractPrice(offerText) {
  const match = offerText.match(/(\d+)\s*টাকা/);
  if (match) return parseInt(match[1], 10);
  return Infinity;
}

function extractDataGB(offerText) {
  const match = offerText.match(/(\d+)\s*জিবি/);
  if (match) return parseInt(match[1], 10);
  return 0;
}

function extractDurationDays(offerText) {
  const match = offerText.match(/(\d+)\s*দিন/);
  if (match) return parseInt(match[1], 10);
  return null;
}

// সবচেয়ে সস্তা অফার
function getCheapestOffer(list) {
  let cheapest = null;
  let minPrice = Infinity;
  list.forEach(item => {
    const price = extractPrice(item);
    if (price < minPrice) {
      minPrice = price;
      cheapest = item;
    }
  });
  return cheapest;
}

// === Small-talk ===
function replyHowAreYouFlow() {
  showTyping();
  setTimeout(() => {
    removeTyping();
    appendBotMsg(howAreYouReplies[getRandom(howAreYouReplies)]);
    appendBotMsg('আপনার নামটা কী? যাতে আপনাকে নাম ধরে সহায়তা করতে পারি।');
    askedName = true;
  }, 500);
}

function extractName(text) {
  const parts = text.trim().split(/\s+/);
  const idx = parts.findIndex(p => p === 'নাম' || p === 'নামঃ');
  if (idx !== -1 && parts[idx + 1]) {
    return parts.slice(idx + 1).join(' ');
  }
  if (parts.length <= 3) return text.trim();
  return null;
}

// === Messages ===
function appendUserMsg(msg) {
  const div = document.createElement('div');
  div.className = 'user-msg';
  div.textContent = msg;
  chatBox.appendChild(div);
  scrollToBottom();
}

function appendBotMsg(msg) {
  const div = document.createElement('div');
  div.className = 'bot-msg';

  msg.split('\n').forEach((line, index, arr) => {
    const span = document.createElement('span');
    span.textContent = line;
    div.appendChild(span);
    if (index !== arr.length - 1) {
      div.appendChild(document.createElement('br'));
    }
  });

  chatBox.appendChild(div);
  scrollToBottom();
}

function showTyping() {
  const typingDiv = document.createElement('div');
  typingDiv.className = 'bot-msg typing';
  typingDiv.id = 'typing';
  typingDiv.innerHTML =
    '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
  chatBox.appendChild(typingDiv);
  scrollToBottom();
}

function removeTyping() {
  const typing = document.getElementById('typing');
  if (typing) typing.remove();
}

// === Offers ===
function showOffers(type) {
  if (!offers[type] || offers[type].length === 0) {
    appendBotMsg('দুঃখিত, এই মুহূর্তে কোন অফার পাওয়া যাচ্ছে না।');
    return;
  }

  const title =
    type === 'internet' ? 'ইন্টারনেট অফারঃ' : 'কম্বো অফারঃ (মিনিট + ডেটা)';
  appendBotMsg(title);

  let listToShow = offers[type];
  const maxToShow = 3;
  if (listToShow.length > maxToShow) {
    listToShow = getRandomSubset(listToShow, maxToShow);
  }

  listToShow.forEach(offer => {
    showSingleOffer(offer);
  });

  appendBotMsg(
    'যে প্যাকটি আপনার পছন্দ, সেটি নিতে MyGP অ্যাপ ব্যবহার করুন অথবা *১২১# ডায়াল করুন। 📱'
  );
}

// ডিউরেশন বেইজড
function showDurationOffers(days) {
  const list = offers.internet.filter(o => o.includes(`${days} দিন`));
  if (list.length === 0) {
    appendBotMsg(
      `${days} দিনের জন্য নির্দিষ্ট কোন ইন্টারনেট প্যাক পাওয়া গেল না। পরিবর্তে কিছু সাধারণ ইন্টারনেট প্যাক দেখানো হলো 👇`
    );
    showOffers('internet');
    return;
  }

  appendBotMsg(`${days} দিনের ইন্টারনেট অফারঃ`);
  list.forEach(offer => showSingleOffer(offer));
  appendBotMsg(
    'যে প্যাকটি আপনার পছন্দ, সেটি নিতে MyGP অ্যাপ ব্যবহার করুন অথবা *১২১# ডায়াল করুন। 📱'
  );
}

// সোশ্যাল (ফেইসবুক / ইউটিউব)
function showSocialOffers(category) {
  const socialOffers = offers.social[category];
  if (!socialOffers || socialOffers.length === 0) {
    appendBotMsg(
      'দুঃখিত, এই মুহূর্তে এই ক্যাটাগরিতে কোন অফার পাওয়া যাচ্ছে না।'
    );
    return;
  }

  const title =
    category === 'facebook' ? 'ফেইসবুক প্যাকসমূহঃ' : 'ইউটিউব প্যাকসমূহঃ';
  appendBotMsg(title);

  const list = getRandomSubset(socialOffers, Math.min(3, socialOffers.length));
  list.forEach(offer => showSingleOffer(offer));

  appendBotMsg(
    'সোশ্যাল প্যাক নিতে MyGP অ্যাপ ব্যবহার করুন অথবা *১২১# ডায়াল করুন। 📱'
  );
}

function showSingleOffer(offerText) {
  const card = document.createElement('div');
  card.className = 'offer-card bot-msg';
  card.textContent = offerText;
  chatBox.appendChild(card);
}

// ব্যালেন্স ইনফো
function showBalanceInfo() {
  appendBotMsg(
    'আপনার মূল ব্যালেন্স জানতে ডায়াল করুন *566# অথবা MyGP অ্যাপ থেকে Balance মেনু দেখুন।'
  );
}

// === Main options ===
function showMainOptions() {
  const wrapper = document.createElement('div');
  wrapper.className = 'bot-msg option-buttons';

  wrapper.innerHTML = `
    <span class="option-buttons-label">একটি ক্যাটাগরি নির্বাচন করুন:</span>
    <button class="option-btn" data-type="internet">ইন্টারনেট</button>
    <button class="option-btn" data-type="combo">কম্বো অফার</button>
    <button class="option-btn" data-type="balance">ব্যালেন্স কিভাবে চেক করবো?</button>
    <button class="option-btn" data-type="internet7">৭ দিনের ইন্টারনেট</button>
    <button class="option-btn" data-type="internet30">৩০ দিনের ইন্টারনেট</button>
    <button class="option-btn" data-type="facebook">ফেইসবুক প্যাক</button>
    <button class="option-btn" data-type="youtube">ইউটিউব প্যাক</button>
    <button class="option-btn" data-type="best">আমার জন্য বেস্ট প্যাক সাজেস্ট করুন</button>
  `;

  chatBox.appendChild(wrapper);

  wrapper.querySelectorAll('.option-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const type = e.target.dataset.type;
      const label = e.target.textContent.trim();
      appendUserMsg(label);
      resetIdleTimer();

      if (type === 'best') {
        startRecommenderFlow();
        return;
      }

      showTyping();
      setTimeout(() => {
        removeTyping();
        if (type === 'internet') {
          appendBotMsg('ঠিক আছে, ইন্টারনেট প্যাকগুলো দেখুন 👇');
          showOffers('internet');
          askAnythingElse();
        } else if (type === 'combo') {
          appendBotMsg('ঠিক আছে, কম্বো অফারগুলো দেখুন 👇');
          showOffers('combo');
          askAnythingElse();
        } else if (type === 'balance') {
          showBalanceInfo();
          askAnythingElse();
        } else if (type === 'internet7') {
          showDurationOffers(7);
          askAnythingElse();
        } else if (type === 'internet30') {
          showDurationOffers(30);
          askAnythingElse();
        } else if (type === 'facebook') {
          showSocialOffers('facebook');
          askAnythingElse();
        } else if (type === 'youtube') {
          showSocialOffers('youtube');
          askAnythingElse();
        }
      }, 400);
    });
  });

  scrollToBottom();
}

// === Recommender (দিন + বাজেট) ===
function startRecommenderFlow() {
  recommenderStage = 'askDays';
  tempUsage = { days: null, budget: null };

  appendBotMsg('ঠিক আছে, আপনার জন্য বেস্ট প্যাক সাজেস্ট করছি।');
  appendBotMsg(
    'প্রথমে বলুন – কত দিনের জন্য প্যাক চান? যেমন ৩, ৭ বা ৩০ দিন লিখুন।'
  );
}

function handleRecommenderReply(text) {
  const lower = text.toLowerCase();

  if (recommenderStage === 'askDays') {
    let days = parseInt(lower.match(/(\d+)/)?.[1] || '0', 10);
    if (![3, 7, 30].includes(days)) {
      appendBotMsg(
        'অনুগ্রহ করে ৩, ৭ অথবা ৩০ এর মধ্যে একটি লিখুন (দিন হিসেবে)।'
      );
      return;
    }
    tempUsage.days = days;
    recommenderStage = 'askBudget';
    appendBotMsg(
      `${days} দিনের জন্য বুঝেছি। এখন আপনার বাজেট কত টাকা? শুধু সংখ্যা লিখুন (যেমন ১০০)।`
    );
    return;
  }

  if (recommenderStage === 'askBudget') {
    let budget = parseInt(lower.match(/(\d+)/)?.[1] || '0', 10);
    if (!budget || budget <= 0) {
      appendBotMsg(
        'অনুগ্রহ করে শুধু সংখ্যায় বাজেট লিখুন, যেমন ৫০, ১০০, ২০০...'
      );
      return;
    }
    tempUsage.budget = budget;
    recommenderStage = null;

    const pack = recommendBestPack(tempUsage.days, tempUsage.budget);
    if (pack) {
      appendBotMsg(
        `${userName ? userName + ', ' : ''}${tempUsage.days} দিনের জন্য ${
          tempUsage.budget
        } টাকার মধ্যে আমি এই প্যাকটি সাজেস্ট করছি 👇`
      );
      showSingleOffer(pack);
      appendBotMsg(
        'এই প্যাকটি ইন্টারনেট অফারগুলোর মধ্যে থেকে বাছাই করা হয়েছে। নিতে MyGP অ্যাপ ব্যবহার করুন অথবা *১২১# ডায়াল করুন। 📱'
      );
    } else {
      appendBotMsg(
        'আপনার বাজেট ও দিনের সাথে পুরো মিলিয়ে কোন প্যাক পাইনি। কাছাকাছি কিছু ইন্টারনেট প্যাক দেখুন 👇'
      );
      showDurationOffers(tempUsage.days);
    }

    askAnythingElse();
  }
}

// বেস্ট প্যাক সিলেক্টর
function recommendBestPack(days, budget) {
  const candidates = offers.internet.filter(o => {
    const d = extractDurationDays(o);
    const p = extractPrice(o);
    if (!d || !p) return false;

    const dayMatch = d === days;
    const priceMatch = p <= budget;

    return dayMatch && priceMatch;
  });

  if (candidates.length === 0) return null;

  let best = null;
  let bestData = -1;

  candidates.forEach(o => {
    const dataGB = extractDataGB(o);
    if (dataGB > bestData) {
      bestData = dataGB;
      best = o;
    }
  });

  return best;
}

// === After offers ===
function askAnythingElse() {
  setTimeout(() => {
    appendBotMsg(
      'আর কিছু জানতে চান? আপনি আবারও ইন্টারনেট, কম্বো, সোশ্যাল প্যাক বা বেস্ট প্যাক সাজেস্ট অপশন ব্যবহার করতে পারেন।'
    );
    showMainOptions();
  }, 800);
}

// === Idle reminder (20s) ===
function resetIdleTimer() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    appendBotMsg(
      'আপনি ইন্টারনেট প্যাক, কম্বো অফার বা সোশ্যাল প্যাক দেখতে চাইলে নিচের অপশন থেকে বেছে নিন।'
    );
    showMainOptions();
  }, 20000);
}

// Scroll helper
function scrollToBottom() {
  chatBox.scrollTop = chatBox.scrollHeight;
}
