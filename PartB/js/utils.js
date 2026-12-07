'use strict';


/* ---------- 1. נתונים קבועים: שמות לתצוגה לפי הערכים בטפסים ---------- */

const CATEGORIES = {
    calculators: { label: 'מחשבונים', image: 'images/calculator.svg' },
    chargers:    { label: 'מטענים', image: 'images/charger.svg' },
    lab:         { label: 'ציוד מעבדה', image: 'images/lab.svg' },
    electronics: { label: 'אלקטרוניקה', image: 'images/laptop.svg' }
};

const CONDITIONS = {
    new:  'כמו חדש',
    good: 'טוב',
    fair: 'סביר'
};

const PICKUP_POINTS = {
    'library':     'ספרייה מרכזית',
    'dorms':       'מעונות',
    'cafeteria':   'קפיטריה מרכזית',
    'building-90': 'בניין 90'
};


/* ---------- 2. תאריכים ----------
   כל התאריכים נשמרים כמחרוזת בפורמט YYYY-MM-DD (כמו בשדה date).
   בפורמט הזה אפשר להשוות תאריכים כמו מחרוזות: '2026-12-05' < '2026-12-10' */

// ממיר אובייקט Date למחרוזת YYYY-MM-DD לפי השעון המקומי
function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// התאריך של היום
function todayISO() {
    return toISODate(new Date());
}

// מוסיף (או מחסיר) ימים לתאריך
function addDays(isoDate, days) {
    const [year, month, day] = isoDate.split('-').map(Number);
    return toISODate(new Date(year, month - 1, day + days));
}

// כמה ימים עוברים בין שני תאריכים (מ-05 עד 07 = 2)
function daysBetween(fromISO, toISO) {
    const [y1, m1, d1] = fromISO.split('-').map(Number);
    const [y2, m2, d2] = toISO.split('-').map(Number);
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / msPerDay);
}

// תצוגה למשתמש: 2026-12-05 => 05/12/26
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year.slice(2)}`;
}

// טווח תאריכים: 05/12/26 – 07/12/26 (רווח שלא נשבר, כדי שהטווח יישאר בשורה אחת)
function formatRange(fromISO, toISO) {
    return `${formatDate(fromISO)}\u00A0–\u00A0${formatDate(toISO)}`;
}

// מחבר בין שדה "מתאריך" לשדה "עד תאריך" בטופס:
// אי אפשר לבחור תאריך שעבר, ותאריך הסיום לא יכול להיות לפני תאריך ההתחלה
function linkDateFields(fromField, toField) {
    fromField.min = todayISO();
    toField.min = todayISO();

    fromField.addEventListener('change', function () {
        toField.min = fromField.value || todayISO();
    });
}


/* ---------- 3. שמירה בדפדפן (localStorage) ----------
   עד שיהיה שרת (חלק ג'), פריטים ובקשות חדשים נשמרים בדפדפן,
   כדי שיופיעו גם בעמודים האחרים. */

const STORAGE_KEYS = {
    items: 'campusshare-items',          // פריטים שהמשתמש פרסם
    requests: 'campusshare-requests',    // בקשות שהמשתמש שלח
    user: 'campusshare-user',            // המשתמש המחובר כרגע
    profile: 'campusshare-profile'       // שם ומייל מההרשמה (בלי סיסמה)
};

// קריאה מהדפדפן. אם אין ערך שמור, או שהשמירה חסומה - מחזירים את ערך ברירת המחדל
function readStorage(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        // אם אי אפשר לשמור (למשל גלישה בסתר), האתר ממשיך לעבוד בלי שמירה
    }
}

function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        // אין מה למחוק
    }
}

// קיצורים לרשימות (פריטים ובקשות): כשאין רשימה שמורה - מתחילים מרשימה ריקה
function loadList(key) {
    return readStorage(key, []);
}

function saveList(key, list) {
    writeStorage(key, list);
}


/* ---------- 4. יצירת אלמנטים בדף ----------
   משתמשים ב-textContent ולא ב-innerHTML, כדי שטקסט שהמשתמש הקליד
   לא יורץ כקוד (הגנה מפני XSS). */

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

// בונה כרטיס פריט (משמש בעמוד הבית ובתוצאות החיפוש)
function createItemCard(item) {
    const category = CATEGORIES[item.category];

    const card = createElement('article', 'item-card');

    const imageBox = createElement('div', 'item-image');
    const image = createElement('img');
    image.src = category.image;
    image.alt = ''; // האיור מקשט, שם הפריט כתוב בכותרת
    imageBox.appendChild(image);

    const body = createElement('div', 'item-body');
    body.appendChild(createElement('span', 'tag', category.label));
    body.appendChild(createElement('h3', '', item.name));
    if (item.description) {
        body.appendChild(createElement('p', 'item-description', item.description));
    }
    body.appendChild(createElement('p', 'item-meta', `מצב: ${CONDITIONS[item.condition]}`));
    body.appendChild(createElement('p', 'item-meta', `איסוף: ${PICKUP_POINTS[item.pickup]}`));

    card.appendChild(imageBox);
    card.appendChild(body);
    return card;
}


/* ---------- 5. בדיקת טפסים והודעות שגיאה ---------- */

// מציג הודעת שגיאה מתחת לשדה ומסמן אותו באדום
function showError(field, message) {
    const group = field.closest('.form-group');
    let error = group.querySelector('.error-message');

    if (!error) {
        error = createElement('p', 'error-message');
        error.id = `${field.id}-error`;
        group.appendChild(error);
    }

    error.textContent = message;
    group.classList.add('has-error');
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id); // קורא מסך יקריא את השגיאה
}

// מוחק את הודעת השגיאה של שדה
function clearError(field) {
    const group = field.closest('.form-group');
    const error = group.querySelector('.error-message');

    if (error) {
        error.remove();
    }
    group.classList.remove('has-error');
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
}

/* מקבל רשימת כללים: { field: השדה, check: פונקציה שמחזירה הודעת שגיאה או '' }
   מציג את כל השגיאות בבת אחת, מעביר את הסמן לשדה השגוי הראשון,
   ומחזיר true אם הטופס תקין. */
function validateFields(rules) {
    let firstInvalid = null;

    rules.forEach(function (rule) {
        const message = rule.check();
        if (message) {
            showError(rule.field, message);
            if (!firstInvalid) {
                firstInvalid = rule.field;
            }
        } else {
            clearError(rule.field);
        }
    });

    if (firstInvalid) {
        firstInvalid.focus();
    }
    return firstInvalid === null;
}

// כשהמשתמש מתקן שדה שסומן כשגוי - השגיאה נעלמת מיד.
// אם הועברה גם תיבת הודעה, הודעת השגיאה הכללית נעלמת כשמתחילים לתקן.
function clearErrorsWhileTyping(form, messageBox) {
    function handleChange(event) {
        if (event.target.getAttribute('aria-invalid') === 'true') {
            clearError(event.target);
        }
        if (messageBox && messageBox.classList.contains('form-message-error')) {
            hideMessage(messageBox);
        }
    }
    form.addEventListener('input', handleChange);
    form.addEventListener('change', handleChange);
}

// הודעה כללית מעל או מתחת לטופס: type = 'success' או 'error'
function showMessage(box, text, type) {
    box.textContent = text;
    box.className = `form-message form-message-${type}`;
    box.hidden = false;
}

function hideMessage(box) {
    box.hidden = true;
    box.textContent = '';
}

// בדיקות שחוזרות בכמה טפסים
const PATTERNS = {
    hasLetter: /[א-תa-zA-Z]/,                    // לפחות אות אחת בעברית או באנגלית
    bguEmail: /^[^\s@]+@post\.bgu\.ac\.il$/i,     // מייל אוניברסיטאי בלבד
    israeliMobile: /^05\d{8}$/                    // 05 ועוד 8 ספרות
};


/* ---------- 6. משתמש מחובר ----------
   בשלב הזה (בלי שרת) שומרים בדפדפן מי מחובר, כדי לדמות את חוויית ההתחברות:
   עמודים אישיים דורשים התחברות, והתפריט מראה מי מחובר.
   זו סימולציה בלבד - בחלק ג' השרת יבדוק את ההתחברות (session), כי בדיקה
   בצד הלקוח לבדה לא מגינה על מידע אמיתי. */

const PAGES_AFTER_LOGIN = ['index.html', 'search.html', 'post-item.html', 'my-requests.html'];

function getCurrentUser() {
    return readStorage(STORAGE_KEYS.user, null);
}

function setCurrentUser(user) {
    writeStorage(STORAGE_KEYS.user, user);
}

function logout() {
    removeStorage(STORAGE_KEYS.user);
}

// שם העמוד הנוכחי, למשל "post-item.html"
function currentPageName() {
    return window.location.pathname.split('/').pop() || 'index.html';
}

// כתובת עמוד ההתחברות, עם העמוד שאליו נחזור אחרי ההתחברות
function loginUrl(returnTo) {
    return `login.html?redirect=${encodeURIComponent(returnTo || currentPageName())}`;
}

// עמוד שמסומן ב-<body data-requires-login> - מי שלא מחובר מועבר להתחברות
function protectPage() {
    if (document.body.hasAttribute('data-requires-login') && !getCurrentUser()) {
        window.location.replace(loginUrl());
    }
}

// בתפריט: "התחברות" למי שלא מחובר, ו"התנתקות" עם השם למי שמחובר
function updateNavForUser() {
    const user = getCurrentUser();
    const link = document.querySelector('.main-nav .logout-link');
    if (!user || !link) return;

    link.textContent = `התנתקות (${user.name})`;
    link.href = 'index.html';
    link.classList.remove('active');
    link.removeAttribute('aria-current');

    link.addEventListener('click', function () {
        logout(); // הקישור עצמו מעביר לעמוד הבית
    });
}

/* פותח וסוגר את תפריט ההמבורגר בטלפון */
function setupMobileMenu() {
    const button = document.querySelector('.menu-toggle');
    const nav = document.getElementById('main-nav');
    if (!button || !nav) return;

    function setMenuOpen(isOpen) {
        button.setAttribute('aria-expanded', String(isOpen));
        button.setAttribute('aria-label', isOpen ? 'סגירת תפריט' : 'פתיחת תפריט');
        nav.classList.toggle('is-open', isOpen);
    }

    function isMenuOpen() {
        return button.getAttribute('aria-expanded') === 'true';
    }

    // לחיצה על הכפתור: אם פתוח, סוגרים; אם סגור, פותחים
    button.addEventListener('click', function () {
        setMenuOpen(!isMenuOpen());
    });

    // Escape סוגר את התפריט ומחזיר את הפוקוס לכפתור
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && isMenuOpen()) {
            setMenuOpen(false);
            button.focus();
        }
    });

    // לחיצה מחוץ לכותרת סוגרת את התפריט
    document.addEventListener('click', function (event) {
        if (isMenuOpen() && !event.target.closest('.site-header')) {
            setMenuOpen(false);
        }
    });

    // אם המסך הורחב למחשב, מאפסים את התפריט למצב סגור
    window.matchMedia('(min-width: 601px)').addEventListener('change', function (event) {
        if (event.matches) setMenuOpen(false);
    });
}

protectPage();
updateNavForUser();
setupMobileMenu();