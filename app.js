// ==========================================
// EXAM MASTER SL - ප්‍රධාන යෙදුම් ගොනුව (Main Application File)
// ==========================================

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// ==========================================
// වින්‍යාස කිරීම් (Configuration)
// ==========================================
const SUPABASE_CONFIG = {
    url: 'https://nstnkxtxlqelwnefkmaj.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5zdG5reHR4bHFlbHduZWZrbWFqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Njg0NTc0OCwiZXhwIjoyMDgyNDIxNzQ4fQ.7nxY8FIR05sbZ33e4-hpZx6n8l-WA-gnlk2pOwxo2z4'
};

const CLAUDE_API_KEY = 'YOUR_CLAUDE_API_KEY_HERE'; // මෙතැනට ඔබේ Claude API යතුර ඇතුලත් කරන්න

// Supabase client ආරම්භ කිරීම
const supabase = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);

// ==========================================
// රාජ්‍ය විචල්‍යයන් (State Variables)
// ==========================================
let selectedExamId = null;
let countdownInterval = null;
let timerInterval = null;
let timerSeconds = 1500; // තත්පර 1500 = විනාඩි 25
let timerRunning = false;

// ==========================================
// ආරම්භක සැකසුම් (Initialization)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // 1. Loading screen එක ඉවත් කිරීම
    setTimeout(() => {
        const loader = document.getElementById('loadingScreen');
        if (loader) {
            loader.style.opacity = '0';
            setTimeout(() => loader.style.display = 'none', 500);
        }
    }, 2000);

    // 2. සුරැකූ තේමාවන් සහ පැතිකඩ දත්ත පූරණය කිරීම
    loadTheme();
    loadProfile();
    
    // 3. දත්ත සමුදායෙන් තොරතුරු ලබා ගැනීම
    await loadExams();
    await loadDailyQuote();
    await loadPersistentNotification();
    await loadSiteSettings(); // සෘතුමය බලපෑම් (Seasonal Effects)
    
    // 4. සිද්ධි සවන්දෙන්නන් (Event Listeners) සැකසීම
    setupEventListeners();
    checkConnection();
    
    console.log('🎓 Exam Master SL සාර්ථකව ආරම්භ විය!');
}

// ==========================================
// තේමා කළමනාකරණය (Theme Management)
// ==========================================
function loadTheme() {
    // localStorage වෙතින් සුරැකූ තේමාව ලබා ගැනීම
    const theme = localStorage.getItem('exam-master-theme') || 'default';
    document.body.setAttribute('data-theme', theme);
    
    // බොත්තම් වල සක්‍රිය තත්ත්වය යාවත්කාලීන කිරීම
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(theme)) {
            btn.classList.add('active');
        }
    });
}

function setTheme(theme) {
    // නව තේමාව යෙදීම සහ සුරැකීම
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('exam-master-theme', theme);
    
    // UI යාවත්කාලීන කිරීම
    loadTheme(); // බොත්තම් යාවත්කාලීන කිරීමට
    showToast(`තේමාව ${theme} ලෙස වෙනස් කරන ලදි! ✨`);
}

function toggleThemePanel() {
    const panel = document.getElementById('themePanel');
    const profilePanel = document.getElementById('profilePanel');
    if (profilePanel) profilePanel.classList.remove('active');
    if (panel) panel.classList.toggle('active');
}

// ==========================================
// පැතිකඩ කළමනාකරණය (Profile Management)
// ==========================================
function loadProfile() {
    const name = localStorage.getItem('exam-master-name') || '';
    const avatar = localStorage.getItem('exam-master-avatar') || 'https://api.dicebear.com/7.x/avataaars/svg?seed=student';
    
    const userNameInput = document.getElementById('userName');
    const currentAvatarImg = document.getElementById('currentAvatar');
    const panelAvatarImg = document.getElementById('panelAvatar');

    if (userNameInput) userNameInput.value = name;
    if (currentAvatarImg) currentAvatarImg.src = avatar;
    if (panelAvatarImg) panelAvatarImg.src = avatar;
}

function toggleProfile() {
    const panel = document.getElementById('profilePanel');
    const themePanel = document.getElementById('themePanel');
    if (themePanel) themePanel.classList.remove('active');
    if (panel) panel.classList.toggle('active');
}

function changeAvatar() {
    // අහඹු Avatar එකක් ජනනය කිරීම
    const seed = Math.random().toString(36).substring(7);
    const avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
    
    const panelAvatar = document.getElementById('panelAvatar');
    if (panelAvatar) panelAvatar.src = avatar;
    
    // තාවකාලිකව සුරැකීම (Save කරන තුරු)
    panelAvatar.dataset.tempAvatar = avatar;
}

function saveProfile() {
    const nameInput = document.getElementById('userName');
    const panelAvatar = document.getElementById('panelAvatar');
    
    const name = nameInput.value.trim();
    const avatar = panelAvatar.dataset.tempAvatar || panelAvatar.src;

    localStorage.setItem('exam-master-name', name);
    localStorage.setItem('exam-master-avatar', avatar);
    
    // ප්‍රධාන Avatar එක යාවත්කාලීන කිරීම
    document.getElementById('currentAvatar').src = avatar;
    
    toggleProfile();
    showToast('පැතිකඩ සාර්ථකව යාවත්කාලීන කරන ලදි! ✅');
}

// ==========================================
// විභාග දත්ත (Exam Logic)
// ==========================================
async function loadExams() {
    try {
        // Supabase වෙතින් විභාග ලැයිස්තුව ලබා ගැනීම
        const { data, error } = await supabase
            .from('exams')
            .select('*')
            .eq('status', 'enabled')
            .order('is_featured', { ascending: false })
            .order('exam_date', { ascending: true });
        
        if (error) throw error;
        
        if (data && data.length > 0) {
            renderExamButtons(data);
            // පළමු විභාගය තෝරා ගැනීම
            const savedExamId = localStorage.getItem('selected-exam-id');
            const examToSelect = data.find(e => e.id == savedExamId) || data[0];
            selectExam(examToSelect.id, data);
        } else {
            loadExamsFromLocalStorage(); // අන්තර්ජාලය නොමැති නම්
        }
    } catch (err) {
        console.error('විභාග පූරණය කිරීමේ දෝෂයක්:', err);
        loadExamsFromLocalStorage();
    }
}

function loadExamsFromLocalStorage() {
    // පෙරනිමි විභාග දත්ත (Fallback data)
    const defaultExams = [
        { id: 1, batch_name: '2025 A/L', exam_year: '2025', exam_type: 'A/L', exam_date: '2025-08-01T09:00:00', icon: '📚', color: '#ff6b6b' },
        { id: 2, batch_name: '2026 A/L', exam_year: '2026', exam_type: 'A/L', exam_date: '2026-08-01T09:00:00', icon: '🎯', color: '#667eea', is_featured: true }
    ];
    renderExamButtons(defaultExams);
    selectExam(defaultExams[0].id, defaultExams);
}

function renderExamButtons(exams) {
    const grid = document.getElementById('examGrid');
    if (!grid) return;
    grid.innerHTML = '';
    
    exams.forEach(exam => {
        const btn = document.createElement('button');
        btn.className = 'exam-btn';
        btn.setAttribute('data-exam-id', exam.id);
        btn.style.setProperty('--exam-color', exam.color || '#667eea');
        
        btn.innerHTML = `
            <span class="exam-icon">${exam.icon || '📚'}</span>
            <span class="exam-label">${exam.batch_name}</span>
        `;
        
        // click event එක listener එකක් හරහා
        btn.addEventListener('click', () => selectExam(exam.id, exams));
        grid.appendChild(btn);
    });
}

function selectExam(examId, exams) {
    selectedExamId = examId;
    localStorage.setItem('selected-exam-id', examId);
    
    // Active class එක යාවත්කාලීන කිරීම
    document.querySelectorAll('.exam-btn').forEach(btn => {
        btn.classList.remove('active');
        if (parseInt(btn.getAttribute('data-exam-id')) === examId) {
            btn.classList.add('active');
        }
    });
    
    const exam = exams.find(e => e.id === examId);
    if (exam) {
        document.getElementById('examBadgeText').textContent = `${exam.batch_name} - තව දින කීයක්ද?`;
        startCountdown(exam.exam_date);
    }
}

// ==========================================
// කවුන්ට්ඩවුන් (Countdown Timer)
// ==========================================
function startCountdown(examDate) {
    if (countdownInterval) clearInterval(countdownInterval);
    
    const targetDate = new Date(examDate).getTime();
    
    function update() {
        const now = new Date().getTime();
        const distance = targetDate - now;
        
        if (distance < 0) {
            document.getElementById('examBadgeText').textContent = 'විභාග දිනය අදයි! ජය වේවා! 🎉';
            updateTimeDisplay(0, 0, 0, 0);
            clearInterval(countdownInterval);
            return;
        }
        
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);
        
        updateTimeDisplay(days, hours, minutes, seconds);
    }
    
    update();
    countdownInterval = setInterval(update, 1000);
}

function updateTimeDisplay(d, h, m, s) {
    const pad = (n) => n.toString().padStart(2, '0');
    document.getElementById('days').textContent = pad(d);
    document.getElementById('hours').textContent = pad(h);
    document.getElementById('minutes').textContent = pad(m);
    document.getElementById('seconds').textContent = pad(s);
}

// ==========================================
// දෛනික ආදර්ශ පාඨ (Daily Quote)
// ==========================================
async function loadDailyQuote() {
    try {
        const { data } = await supabase
            .from('quotes')
            .select('*')
            .eq('is_active', true);
        
        if (data && data.length > 0) {
            // දවසට අනුව වෙනස් වන පරිදි
            const index = new Date().getDate() % data.length;
            document.getElementById('dailyQuote').textContent = `"${data[index].text}"`;
        } else {
            document.getElementById('dailyQuote').textContent = '"ජයග්‍රහණය යනු කුඩා උත්සාහයන්ගේ එකතුවකි."';
        }
    } catch (e) {
        console.error('Quote Error:', e);
    }
}

// ==========================================
// නිවේදන (Notifications)
// ==========================================
async function loadPersistentNotification() {
    try {
        const { data } = await supabase
            .from('notifications')
            .select('*')
            .eq('is_active', true)
            .eq('show_until_dismissed', true)
            .limit(1);
        
        if (data && data.length > 0) {
            const notif = data[0];
            // පරිශීලකයා මෙය දැනටමත් වසා ඇත්දැයි පරීක්ෂා කිරීම
            const dismissedId = localStorage.getItem('dismissed-notif-id');
            if (dismissedId != notif.id) {
                showPopup(notif);
            }
        }
    } catch (e) {
        console.error('Notification Error:', e);
    }
}

function showPopup(notif) {
    const popup = document.getElementById('persistentPopup');
    document.getElementById('popupTitle').textContent = notif.title;
    document.getElementById('popupMessage').textContent = notif.message;
    
    // රූපය තිබේ නම්
    const imgContainer = document.getElementById('popupImage');
    if (notif.image_url) {
        document.getElementById('popupImg').src = notif.image_url;
        imgContainer.style.display = 'block';
    } else {
        imgContainer.style.display = 'none';
    }
    
    // PDF තිබේ නම්
    const btnContainer = document.getElementById('popupButtons');
    if (notif.pdf_url) {
        const btn = document.getElementById('popupPdfBtn');
        btn.href = notif.pdf_url;
        btnContainer.style.display = 'flex';
    } else {
        btnContainer.style.display = 'none';
    }
    
    popup.style.display = 'flex';
    
    // වසා දැමූ විට ID එක සුරැකීමට
    popup.dataset.notifId = notif.id;
}

function closePopup() {
    const popup = document.getElementById('persistentPopup');
    popup.style.display = 'none';
    const id = popup.dataset.notifId;
    if (id) {
        localStorage.setItem('dismissed-notif-id', id);
    }
}

// ==========================================
// පාඩම් කාල ඝනකය (Study Timer)
// ==========================================
function startTimer() {
    if (timerRunning) return;
    
    timerRunning = true;
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('pauseBtn').style.display = 'inline-block';
    
    timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();
        
        if (timerSeconds <= 0) {
            pauseTimer();
            showToast('පාඩම් කාලය අවසන්! විවේකයක් ගන්න. ☕');
            playAlarm();
        }
    }, 1000);
}

function pauseTimer() {
    timerRunning = false;
    clearInterval(timerInterval);
    document.getElementById('startBtn').style.display = 'inline-block';
    document.getElementById('pauseBtn').style.display = 'none';
}

function resetTimer() {
    pauseTimer();
    timerSeconds = 1500; // නැවත විනාඩි 25 ට
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const m = Math.floor(timerSeconds / 60);
    const s = timerSeconds % 60;
    document.getElementById('timerDisplay').textContent = `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
    
    // Progress Circle
    const total = 1500;
    const offset = 565 - ((timerSeconds / total) * 565);
    document.getElementById('timerProgress').style.strokeDashoffset = offset;
}

function playAlarm() {
    // ශබ්දයක් වාදනය කිරීමට (බ්‍රව්සර ප්‍රතිපත්ති මත රඳා පවතී)
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.play().catch(e => console.log('Audio play failed:', e));
}

// ==========================================
// AI සහායක (AI Assistant)
// ==========================================
async function sendAIMessage() {
    const input = document.getElementById('aiInput');
    const msg = input.value.trim();
    if (!msg) return;
    
    // පරිශීලක පණිවිඩය
    addChatMessage(msg, 'user');
    input.value = '';
    
    // Loading පණිවිඩය
    const loadingId = addChatMessage('සිතමින්...', 'bot', true);
    
    try {
        // සරල පිළිතුරක් (API Key එක සැබෑවටම තිබේ නම් මෙතැන වෙනස් කරන්න)
        // දැනට Demo ප්‍රතිචාරයක්
        setTimeout(() => {
            removeChatMessage(loadingId);
            const responses = [
                "එය හොඳ ප්‍රශ්නයක්! විභාගයට සූදානම් වීමේදී පසුගිය ප්‍රශ්න පත්‍ර කිරීම ඉතා වැදගත්.",
                "ඔබට ඕනෑම උදව්වක් අවශ්‍ය නම් මගෙන් විමසන්න. මම මෙහි සිටින්නේ ඔබට උදව් කිරීමටයි.",
                "පාඩම් කරන අතරතුර කෙටි විවේක ගැනීම මතකය වැඩි දියුණු කිරීමට උපකාරී වේ.",
                "කණගාටුයි, මම දැනට ඉගෙනුම ලබමින් සිටින AI කෙනෙක්. තව ටිකකින් නැවත උත්සාහ කරන්න."
            ];
            const randomReply = responses[Math.floor(Math.random() * responses.length)];
            addChatMessage(randomReply, 'bot');
        }, 1500);
        
    } catch (e) {
        removeChatMessage(loadingId);
        addChatMessage('දෝෂයක් ඇතිවිය. කරුණාකර නැවත උත්සාහ කරන්න.', 'bot');
    }
}

function addChatMessage(text, sender, isLoading = false) {
    const box = document.getElementById('aiChatBox');
    const div = document.createElement('div');
    div.className = `ai-message ai-message-${sender}`;
    div.id = isLoading ? 'loading-msg' : `msg-${Date.now()}`;
    
    div.innerHTML = `
        <div class="message-avatar"><i class="fas fa-${sender === 'user' ? 'user' : 'robot'}"></i></div>
        <div class="message-content">${text}</div>
    `;
    
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div.id;
}

function removeChatMessage(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

// ==========================================
// සෘතුමය බලපෑම් (Seasonal Effects - Admin Controlled)
// ==========================================
async function loadSiteSettings() {
    try {
        const { data } = await supabase
            .from('site_settings')
            .select('*');
            
        if (data) {
            // හිම වැටීමේ බලපෑම
            const snowSetting = data.find(s => s.setting_key === 'snow_effect');
            if (snowSetting && snowSetting.is_enabled) {
                createSnowflakes();
            } else {
                document.getElementById('snowflakes').innerHTML = '';
            }
            
            // කොන්ෆෙටි (Confetti) බලපෑම
            const confettiSetting = data.find(s => s.setting_key === 'confetti_effect');
            if (confettiSetting && confettiSetting.is_enabled) {
                createConfetti();
            }
        }
    } catch (e) {
        console.log('Settings Error:', e);
    }
}

function createSnowflakes() {
    const container = document.getElementById('snowflakes');
    container.innerHTML = '';
    for (let i = 0; i < 50; i++) {
        const div = document.createElement('div');
        div.className = 'snowflake';
        div.textContent = '❄️';
        div.style.left = Math.random() * 100 + '%';
        div.style.animationDuration = (Math.random() * 3 + 2) + 's';
        div.style.animationDelay = Math.random() * 5 + 's';
        div.style.opacity = Math.random();
        div.style.position = 'fixed';
        div.style.top = '-20px';
        div.style.fontSize = (Math.random() * 10 + 10) + 'px';
        div.style.color = '#fff';
        div.style.zIndex = '-1';
        
        // CSS Animation එකක් style.css හි තිබිය යුතුය, නැතහොත් මෙහි එක් කළ හැක
        div.animate([
            { transform: 'translateY(0)' },
            { transform: `translateY(${window.innerHeight}px)` }
        ], {
            duration: (Math.random() * 3000 + 2000),
            iterations: Infinity,
            delay: Math.random() * 2000
        });
        
        container.appendChild(div);
    }
}

function createConfetti() {
    // සරල Confetti
    for (let i = 0; i < 100; i++) {
        const c = document.createElement('div');
        c.style.position = 'fixed';
        c.style.width = '10px';
        c.style.height = '10px';
        c.style.backgroundColor = ['#ff0', '#f00', '#0f0', '#00f'][Math.floor(Math.random()*4)];
        c.style.left = Math.random()*100 + '%';
        c.style.top = '-10px';
        c.style.zIndex = '999';
        document.body.appendChild(c);
        
        c.animate([
            { transform: 'translateY(0) rotate(0)', opacity: 1 },
            { transform: `translateY(${window.innerHeight}px) rotate(720deg)`, opacity: 0 }
        ], {
            duration: 3000,
            delay: Math.random() * 2000
        }).onfinish = () => c.remove();
    }
}

// ==========================================
// උපයෝගිතා (Utilities)
// ==========================================
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function shareOn(platform) {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent("Exam Master SL - ශ්‍රී ලංකාවේ හොඳම විභාග Countdown ඇප් එක! 🇱🇰");
    let link = '';
    
    if (platform === 'whatsapp') link = `https://wa.me/?text=${text}%20${url}`;
    
    if (link) window.open(link, '_blank');
}

function checkConnection() {
    window.addEventListener('online', () => showToast('අන්තර්ජාල සම්බන්ධතාවය ලැබුණි! 🟢'));
    window.addEventListener('offline', () => showToast('අන්තර්ජාල සම්බන්ධතාවය විසන්ධි විය! 🔴'));
}

function setupEventListeners() {
    // AI Input සඳහා Enter key එක
    const aiInput = document.getElementById('aiInput');
    if (aiInput) {
        aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') sendAIMessage();
        });
    }
    
    // පිටත click කළ විට panels වැසීම
    document.addEventListener('click', (e) => {
        const themePanel = document.getElementById('themePanel');
        const profilePanel = document.getElementById('profilePanel');
        
        if (themePanel && themePanel.classList.contains('active') && 
            !themePanel.contains(e.target) && !e.target.closest('button[onclick*="toggleThemePanel"]')) {
            themePanel.classList.remove('active');
        }
        
        if (profilePanel && profilePanel.classList.contains('active') && 
            !profilePanel.contains(e.target) && !e.target.closest('.profile-trigger')) {
            profilePanel.classList.remove('active');
        }
    });
}

function showAbout() {
    showToast('About: Exam Master SL v2.0 - Built for Students ❤️');
}

function showPrivacy() {
    showToast('Privacy Policy: ඔබේ දත්ත ආරක්ෂිතයි! 🔒');
}

// ==========================================
// Window Object වෙත Function පැවරීම (Crucial for HTML onclick)
// ==========================================
window.toggleThemePanel = toggleThemePanel;
window.setTheme = setTheme;
window.toggleProfile = toggleProfile;
window.changeAvatar = changeAvatar;
window.saveProfile = saveProfile;
window.startTimer = startTimer;
window.pauseTimer = pauseTimer;
window.resetTimer = resetTimer;
window.sendAIMessage = sendAIMessage;
window.shareOn = shareOn;
window.showAbout = showAbout;
window.showPrivacy = showPrivacy;
window.closePopup = closePopup;