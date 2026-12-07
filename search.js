'use strict';

const MAX_LOAN_DAYS = 14; // השאלה קצרה: עד 14 ימים

// ---------- אלמנטים מהדף ----------
const searchForm = document.getElementById('search-form');
const categoryField = document.getElementById('search-category');
const keywordsField = document.getElementById('search-keywords');
const fromField = document.getElementById('search-from');
const toField = document.getElementById('search-to');

const resultsSummary = document.getElementById('results-summary');
const resultsGrid = document.getElementById('results-grid');
const searchMessage = document.getElementById('search-message');

const requestDialog = document.getElementById('request-dialog');
const requestForm = document.getElementById('request-form');
const dialogItemName = document.getElementById('dialog-item-name');
const dialogDetails = document.getElementById('dialog-details');
const noteField = document.getElementById('request-note');
const dialogCancel = document.getElementById('dialog-cancel');

// החיפוש האחרון שבוצע, והפריט שהמשתמש בחר לבקש
let lastSearch = null;
let selectedItem = null;
let selectedButton = null;


// אי אפשר לבחור תאריך שעבר, והסיום לא לפני ההתחלה (הפונקציה ב-utils.js)
linkDateFields(fromField, toField);

// הגעה מעמוד הבית דרך קטגוריה (search.html?category=lab) - הקטגוריה נבחרת מראש
const categoryFromLink = new URLSearchParams(window.location.search).get('category');
if (categoryFromLink && CATEGORIES[categoryFromLink]) {
    categoryField.value = categoryFromLink;
}

clearErrorsWhileTyping(searchForm);


/* ---------- 1. ולידציה ---------- */

function validateSearch() {
    return validateFields([
        {
            field: categoryField,
            check: function () {
                return categoryField.value === '' ? 'יש לבחור קטגוריה' : '';
            }
        },
        {
            field: keywordsField,
            check: function () {
                const text = keywordsField.value.trim();
                if (text === '') return ''; // שדה רשות
                if (text.length < 2) return 'יש להזין לפחות 2 תווים';
                if (text.length > 50) return 'אפשר להזין עד 50 תווים';
                if (!PATTERNS.hasLetter.test(text)) return 'יש להזין מילים, לא רק מספרים או סימנים';
                return '';
            }
        },
        {
            field: fromField,
            check: function () {
                if (fromField.value === '') return 'יש לבחור תאריך התחלה';
                if (fromField.value < todayISO()) return 'אי אפשר לבחור תאריך שכבר עבר';
                return '';
            }
        },
        {
            field: toField,
            check: function () {
                if (toField.value === '') return 'יש לבחור תאריך סיום';
                if (fromField.value === '') return ''; // השגיאה כבר מוצגת בשדה ההתחלה
                if (toField.value < fromField.value) return 'תאריך הסיום חייב להיות אחרי תאריך ההתחלה';
                if (daysBetween(fromField.value, toField.value) + 1 > MAX_LOAN_DAYS) {
                    return `אפשר להשאיל לכל היותר ${MAX_LOAN_DAYS} ימים`;
                }
                return '';
            }
        }
    ]);
}


/* ---------- 2. סינון ---------- */

// פריט פנוי אם כל הטווח בתוך זמני הזמינות, ואין השאלה אחרת שחופפת לטווח
function isAvailable(item, from, to) {
    const insideAvailability = item.availableFrom <= from && to <= item.availableTo;

    const overlapsBooking = item.bookings.some(function (booking) {
        return booking.from <= to && from <= booking.to;
    });

    return insideAvailability && !overlapsBooking;
}


/* ---------- 3. דירוג ----------
   כל מילת חיפוש שמופיעה בשם הפריט = 2 נקודות.
   מילה שמופיעה רק בתיאור = נקודה 1.
   בשוויון נקודות - הפריט החדש ביותר ראשון. */

function splitKeywords(text) {
    return text.trim().toLowerCase().split(/\s+/).filter(function (word) {
        return word.length >= 2;
    });
}

function getScore(item, keywords) {
    const name = item.name.toLowerCase();
    const description = item.description.toLowerCase();

    return keywords.reduce(function (score, word) {
        if (name.includes(word)) return score + 2;
        if (description.includes(word)) return score + 1;
        return score;
    }, 0);
}

function findItems(search) {
    const keywords = splitKeywords(search.keywords);

    return getAllItems()
        .filter(function (item) {
            return item.category === search.category && isAvailable(item, search.from, search.to);
        })
        .map(function (item) {
            return { item: item, score: getScore(item, keywords) };
        })
        .filter(function (result) {
            // אם הוזנו מילות חיפוש - מציגים רק פריטים שמתאימים להן
            return keywords.length === 0 || result.score > 0;
        })
        .sort(function (a, b) {
            return (b.score - a.score) || b.item.createdAt.localeCompare(a.item.createdAt);
        })
        .map(function (result) {
            return result.item;
        });
}


/* ---------- 4. הצגת התוצאות ---------- */

// האם כבר נשלחה בקשה לפריט הזה בתאריכים שחופפים לחיפוש
function alreadyRequested(item, from, to) {
    return loadList(STORAGE_KEYS.requests).some(function (request) {
        return request.itemId === item.id && request.status !== 'cancelled' &&
               request.from <= to && from <= request.to;
    });
}

// האם הפריט שייך למשתמש המחובר (פריט שהוא עצמו פרסם)
function isMyItem(item) {
    const user = getCurrentUser();
    return Boolean(user && item.ownerEmail &&
        item.ownerEmail.toLowerCase() === user.email.toLowerCase());
}

// פריט שלי: הכפתור נעול ומסביר למה אי אפשר לבקש אותו
function markAsMine(button) {
    button.disabled = true;
    button.textContent = 'זה הפריט שלך';
    button.title = 'אי אפשר לבקש פריט שפרסמת בעצמך';
}

function markAsRequested(button) {
    button.disabled = true;
    button.textContent = 'הבקשה נשלחה ✓';
    button.classList.add('btn-sent');
}

function renderResults(items, search) {
    resultsGrid.replaceChildren(); // מוחק תוצאות קודמות

    const dates = formatRange(search.from, search.to);
    const categoryName = CATEGORIES[search.category].label;

    if (items.length === 0) {
        resultsSummary.textContent = `לא נמצאו פריטים פנויים ב${categoryName} בתאריכים ${dates}`;
        const empty = createElement('div', 'results-empty');
        empty.appendChild(createElement('p', '', 'נסו תאריכים אחרים, טווח קצר יותר או מילות חיפוש אחרות.'));
        resultsGrid.appendChild(empty);
    } else {
        resultsSummary.textContent = items.length === 1
            ? `נמצא פריט אחד פנוי בתאריכים ${dates}`
            : `נמצאו ${items.length} פריטים פנויים בתאריכים ${dates}`;

        items.forEach(function (item) {
            const card = createItemCard(item);

            const button = createElement('button', 'btn btn-primary btn-small', 'בקשת השאלה');
            button.type = 'button';
            button.dataset.itemId = item.id;
            if (isMyItem(item)) {
                markAsMine(button);
            } else if (alreadyRequested(item, search.from, search.to)) {
                markAsRequested(button);
            }

            card.querySelector('.item-body').appendChild(button);
            resultsGrid.appendChild(card);
        });
    }

    // מעבירים את המיקוד לסיכום: בטלפון העמוד גולל לתוצאות, וקורא מסך מקריא אותו
    resultsSummary.focus();
}

searchForm.addEventListener('submit', function (event) {
    event.preventDefault(); // בלי רענון של העמוד
    hideMessage(searchMessage);

    if (!validateSearch()) {
        resultsSummary.textContent = 'יש לתקן את השדות המסומנים באדום';
        resultsGrid.replaceChildren();
        return;
    }

    lastSearch = {
        category: categoryField.value,
        keywords: keywordsField.value,
        from: fromField.value,
        to: toField.value
    };

    renderResults(findItems(lastSearch), lastSearch);
});


/* ---------- 5. חלון בקשת השאלה ---------- */

// לחיצה על "בקשת השאלה" בכרטיס כלשהו (מאזין אחד לכל הכרטיסים)
resultsGrid.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-item-id]');
    if (!button || button.disabled) return;

    // רק משתמש מחובר יכול לשלוח בקשת השאלה
    if (!getCurrentUser()) {
        showMessage(searchMessage, 'כדי לשלוח בקשת השאלה צריך להתחבר. ', 'error');
        const loginLink = createElement('a', '', 'להתחברות');
        loginLink.href = loginUrl('search.html');
        searchMessage.appendChild(loginLink);
        searchMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }
    selectedButton = button;
    selectedItem = getAllItems().find(function (item) {
        return item.id === button.dataset.itemId;
    });

    // בדיקה נוספת: אי אפשר לבקש פריט שפרסמת בעצמך
    if (isMyItem(selectedItem)) {
        showMessage(searchMessage, 'אי אפשר לבקש פריט שפרסמת בעצמך.', 'error');
        markAsMine(button);
        return;
    }

    dialogItemName.textContent = selectedItem.name;
    dialogDetails.textContent =
        `${formatRange(lastSearch.from, lastSearch.to)} · איסוף: ${PICKUP_POINTS[selectedItem.pickup]}`;
    noteField.value = '';
    clearError(noteField);

    requestDialog.showModal();
});

dialogCancel.addEventListener('click', function () {
    requestDialog.close();
});

requestForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const isValid = validateFields([{
        field: noteField,
        check: function () {
            const note = noteField.value.trim();
            if (note.length > 200) return 'אפשר לכתוב עד 200 תווים';
            if (note !== '' && note.length < 3) return 'ההודעה קצרה מדי';
            return '';
        }
    }]);
    if (!isValid) return;

    // שמירת הבקשה, כדי שתופיע בעמוד "הבקשות שלי"
    const requests = loadList(STORAGE_KEYS.requests);
    requests.push({
        id: `request-${Date.now()}`,
        itemId: selectedItem.id,
        itemName: selectedItem.name,
        category: selectedItem.category,
        owner: selectedItem.owner || 'משתמש/ת',
        pickup: selectedItem.pickup,
        from: lastSearch.from,
        to: lastSearch.to,
        note: noteField.value.trim(),
        status: 'pending'
    });
    saveList(STORAGE_KEYS.requests, requests);

    requestDialog.close();
    markAsRequested(selectedButton);

    showMessage(searchMessage, `הבקשה עבור "${selectedItem.name}" נשלחה! `, 'success');
    const link = createElement('a', '', 'למעקב בעמוד "הבקשות שלי"');
    link.href = 'my-requests.html#sent';
    searchMessage.appendChild(link);
});