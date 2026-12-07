
'use strict';

// משתמש שכבר מחובר לא צריך את עמודי ההתחברות וההרשמה - מעבירים אותו לדף הבית
if (getCurrentUser()) {
    window.location.replace('index.html');
}

const REDIRECT_DELAY = 1500; // זמן להציג את הודעת ההצלחה לפני המעבר לעמוד הבא


/* ---------- בדיקות משותפות לשני הטפסים ---------- */

function checkEmail(field) {
    const email = field.value.trim();
    if (email === '') return 'יש להזין כתובת מייל';
    if (!PATTERNS.bguEmail.test(email)) return 'יש להשתמש במייל האוניברסיטאי (שמסתיים ב-post.bgu.ac.il)';
    return '';
}

// אחרי הצלחה: הודעה ירוקה, נעילת הכפתור ומעבר לעמוד הבא
function finishForm(form, messageBox, text, nextPage) {
    showMessage(messageBox, text, 'success');
    form.querySelector('button[type="submit"]').disabled = true;
    setTimeout(function () {
        window.location.href = nextPage;
    }, REDIRECT_DELAY);
}


/* ---------- טופס הרשמה ---------- */

const registerForm = document.getElementById('register-form');

if (registerForm) {
    const nameField = document.getElementById('reg-name');
    const emailField = document.getElementById('reg-email');
    const facultyField = document.getElementById('reg-faculty');
    const phoneField = document.getElementById('reg-phone');
    const passwordField = document.getElementById('reg-password');
    const confirmField = document.getElementById('reg-password-confirm');
    const registerMessage = document.getElementById('register-message');

    clearErrorsWhileTyping(registerForm, registerMessage);

    // בזמן ההקלדה באימות הסיסמה: מראים מיד אם הסיסמאות לא תואמות
    confirmField.addEventListener('input', function () {
        const typedEnough = confirmField.value.length >= passwordField.value.length;
        if (typedEnough && confirmField.value !== passwordField.value) {
            showError(confirmField, 'הסיסמאות לא תואמות');
        } else {
            clearError(confirmField);
        }
    });

    registerForm.addEventListener('submit', function (event) {
        event.preventDefault();
        hideMessage(registerMessage);

        const isValid = validateFields([
            {
                field: nameField,
                check: function () {
                    const name = nameField.value.trim();
                    if (name === '') return 'יש להזין שם מלא';
                    if (!/^[א-תa-zA-Z\s'-]+$/.test(name)) return 'השם יכול לכלול רק אותיות';
                    if (name.split(/\s+/).length < 2) return 'יש להזין שם פרטי ושם משפחה';
                    return '';
                }
            },
            {
                field: emailField,
                check: function () { return checkEmail(emailField); }
            },
            {
                field: facultyField,
                check: function () {
                    return facultyField.value === '' ? 'יש לבחור פקולטה' : '';
                }
            },
            {
                field: phoneField,
                check: function () {
                    const phone = phoneField.value.replace(/[\s-]/g, ''); // מתעלמים מרווחים ומקפים
                    if (phone === '') return ''; // שדה רשות
                    if (!PATTERNS.israeliMobile.test(phone)) return 'מספר נייד לא תקין. יש להזין 10 ספרות שמתחילות ב-05';
                    return '';
                }
            },
            {
                field: passwordField,
                check: function () {
                    const password = passwordField.value;
                    if (password === '') return 'יש לבחור סיסמה';
                    if (password.length < 8) return 'הסיסמה צריכה לכלול לפחות 8 תווים';
                    if (!PATTERNS.hasLetter.test(password) || !/\d/.test(password)) {
                        return 'הסיסמה צריכה לכלול גם אותיות וגם מספרים';
                    }
                    return '';
                }
            },
            {
                field: confirmField,
                check: function () {
                    if (confirmField.value === '') return 'יש להקליד שוב את הסיסמה';
                    if (confirmField.value !== passwordField.value) return 'הסיסמאות לא תואמות';
                    return '';
                }
            }
        ]);

        if (!isValid) {
            showMessage(registerMessage, 'יש לתקן את השדות המסומנים באדום.', 'error');
            return;
        }

        const firstName = nameField.value.trim().split(/\s+/)[0];
        const email = emailField.value.trim();

        // שומרים את השם, כדי להציג אותו בתפריט אחרי ההתחברות (בלי הסיסמה!)
        writeStorage(STORAGE_KEYS.profile, { name: firstName, email: email });

        finishForm(registerForm, registerMessage,
            `ברוך/ה הבא/ה, ${firstName}! החשבון נוצר. מעבירים אותך להתחברות...`,
            `login.html?email=${encodeURIComponent(email)}`);
    });
}


/* ---------- טופס התחברות ---------- */

const loginForm = document.getElementById('login-form');

if (loginForm) {
    const emailField = document.getElementById('login-email');
    const passwordField = document.getElementById('login-password');
    const loginMessage = document.getElementById('login-message');

    clearErrorsWhileTyping(loginForm, loginMessage);

    const params = new URLSearchParams(window.location.search);

    // לאן לחזור אחרי ההתחברות - רק לעמודים של האתר (לא לכתובת חיצונית)
    const redirectTo = PAGES_AFTER_LOGIN.includes(params.get('redirect')) ? params.get('redirect') : 'index.html';

    // מי שהגיע מעמוד שדורש התחברות - מקבל הסבר
    if (params.get('redirect')) {
        showMessage(loginMessage, 'יש להתחבר כדי להמשיך לעמוד שביקשת.', 'error');
    }

    // מי שהגיע מההרשמה - המייל שלו כבר ממולא
    const emailFromSignup = params.get('email');
    if (emailFromSignup) {
        emailField.value = emailFromSignup;
        passwordField.focus();
    }

    // שם לתצוגה בתפריט: מההרשמה אם קיים, אחרת החלק שלפני ה-@
    function getDisplayName(email) {
        const profile = readStorage(STORAGE_KEYS.profile, null);
        if (profile && profile.email.toLowerCase() === email.toLowerCase()) {
            return profile.name;
        }
        return email.split('@')[0];
    }

    loginForm.addEventListener('submit', function (event) {
        event.preventDefault();
        hideMessage(loginMessage);

        const isValid = validateFields([
            {
                field: emailField,
                check: function () { return checkEmail(emailField); }
            },
            {
                field: passwordField,
                check: function () {
                    if (passwordField.value === '') return 'יש להזין סיסמה';
                    if (passwordField.value.length < 8) return 'הסיסמה צריכה לכלול לפחות 8 תווים';
                    return '';
                }
            }
        ]);

        if (!isValid) {
            showMessage(loginMessage, 'יש לתקן את השדות המסומנים באדום.', 'error');
            return;
        }

        const email = emailField.value.trim();
        setCurrentUser({ email: email, name: getDisplayName(email) });

        const nextPageName = redirectTo === 'index.html' ? 'לדף הבית' : 'לעמוד שביקשת';
        finishForm(loginForm, loginMessage, `התחברת בהצלחה! מעבירים אותך ${nextPageName}...`, redirectTo);
    });
}