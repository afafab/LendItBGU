'use strict';

const MAX_IMAGE_MB = 5;
const DESCRIPTION_LIMIT = 300;

// ---------- אלמנטים מהדף ----------

const postForm = document.getElementById('post-item-form');
const nameField = document.getElementById('item-name');
const categoryField = document.getElementById('item-category');
const conditionField = document.getElementById('item-condition');
const descriptionField = document.getElementById('item-description');
const fromField = document.getElementById('available-from');
const toField = document.getElementById('available-to');
const pickupField = document.getElementById('pickup-point');
const imageField = document.getElementById('item-image');
const descriptionCounter = document.getElementById('description-counter');
const postMessage = document.getElementById('post-message');

const preview = {
    image: document.getElementById('preview-image'),
    tag: document.getElementById('preview-tag'),
    name: document.getElementById('preview-name'),
    description: document.getElementById('preview-description'),
    condition: document.getElementById('preview-condition'),
    pickup: document.getElementById('preview-pickup'),
    dates: document.getElementById('preview-dates')
};

let uploadedImageUrl = null; // כתובת זמנית של התמונה שהמשתמש בחר


linkDateFields(fromField, toField);

clearErrorsWhileTyping(postForm, postMessage);


/* ---------- 1. תצוגה מקדימה ---------- */

function updatePreview() {
    const category = CATEGORIES[categoryField.value];

    preview.name.textContent = nameField.value.trim() || 'שם הפריט';
    preview.tag.textContent = category ? category.label : 'קטגוריה';
    preview.description.textContent = descriptionField.value.trim();
    preview.description.hidden = descriptionField.value.trim() === '';
    preview.condition.textContent = `מצב: ${CONDITIONS[conditionField.value] || '—'}`;
    preview.pickup.textContent = `איסוף: ${PICKUP_POINTS[pickupField.value] || '—'}`;

    if (fromField.value && toField.value) {
        preview.dates.textContent = `זמין: ${formatRange(fromField.value, toField.value)}`;
    } else {
        preview.dates.textContent = 'זמין: —';
    }

    // תמונה שהועלתה קודמת לאיור של הקטגוריה
    if (uploadedImageUrl) {
        preview.image.src = uploadedImageUrl;
        preview.image.classList.add('is-photo');
    } else {
        preview.image.src = category ? category.image : 'images/calculator.svg';
        preview.image.classList.remove('is-photo');
    }
}

// מאזין אחד לכל הטופס: כל הקלדה או בחירה מעדכנת את התצוגה המקדימה
postForm.addEventListener('input', updatePreview);
postForm.addEventListener('change', updatePreview);


/* ---------- 2. מונה תווים ---------- */

function updateCounter() {
    const length = descriptionField.value.length;
    descriptionCounter.textContent = `${length}/${DESCRIPTION_LIMIT} תווים`;
    descriptionCounter.classList.toggle('near-limit', length > DESCRIPTION_LIMIT - 30);
}

descriptionField.addEventListener('input', updateCounter);


/* ---------- 3. תמונה ---------- */

function getImageError(file) {
    if (!file) return '';
    if (!file.type.startsWith('image/')) return 'אפשר להעלות רק קובץ תמונה (JPG, PNG וכו\')';
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `התמונה גדולה מדי. הגודל המקסימלי הוא ${MAX_IMAGE_MB}MB`;
    return '';
}

function removeUploadedImage() {
    if (uploadedImageUrl) {
        URL.revokeObjectURL(uploadedImageUrl); // משחרר את הזיכרון של התמונה הקודמת
        uploadedImageUrl = null;
    }
}

imageField.addEventListener('change', function () {
    const file = imageField.files[0];
    const error = getImageError(file);

    removeUploadedImage();

    if (error) {
        showError(imageField, error);
        imageField.value = '';
    } else if (file) {
        uploadedImageUrl = URL.createObjectURL(file);
    }
    updatePreview();
});


/* ---------- 4. ולידציה ושליחה ---------- */

function validatePost() {
    return validateFields([
        {
            field: nameField,
            check: function () {
                const name = nameField.value.trim();
                if (name === '') return 'יש להזין שם לפריט';
                if (name.length < 3) return 'השם קצר מדי (לפחות 3 תווים)';
                if (!PATTERNS.hasLetter.test(name)) return 'השם צריך לכלול אותיות';
                return '';
            }
        },
        {
            field: categoryField,
            check: function () {
                return categoryField.value === '' ? 'יש לבחור קטגוריה' : '';
            }
        },
        {
            field: conditionField,
            check: function () {
                return conditionField.value === '' ? 'יש לבחור את מצב הפריט' : '';
            }
        },
        {
            field: descriptionField,
            check: function () {
                return descriptionField.value.length > DESCRIPTION_LIMIT
                    ? `התיאור ארוך מדי (עד ${DESCRIPTION_LIMIT} תווים)` : '';
            }
        },
        {
            field: fromField,
            check: function () {
                if (fromField.value === '') return 'יש לבחור מאיזה תאריך הפריט זמין';
                if (fromField.value < todayISO()) return 'אי אפשר לבחור תאריך שכבר עבר';
                return '';
            }
        },
        {
            field: toField,
            check: function () {
                if (toField.value === '') return 'יש לבחור עד איזה תאריך הפריט זמין';
                if (fromField.value === '') return '';
                if (toField.value <= fromField.value) return 'תאריך הסיום חייב להיות אחרי תאריך ההתחלה';
                if (daysBetween(fromField.value, toField.value) > 365) return 'אפשר לפרסם לתקופה של עד שנה';
                return '';
            }
        },
        {
            field: pickupField,
            check: function () {
                return pickupField.value === '' ? 'יש לבחור נקודת איסוף' : '';
            }
        },
        {
            field: imageField,
            check: function () {
                return getImageError(imageField.files[0]);
            }
        }
    ]);
}

postForm.addEventListener('submit', function (event) {
    event.preventDefault();
    hideMessage(postMessage);

    if (!validatePost()) {
        showMessage(postMessage, 'לא ניתן לפרסם עדיין: יש לתקן את השדות המסומנים באדום.', 'error');
        return;
    }

    // מי שפרסם את הפריט: שומרים את המייל שלו, כדי שלא יוכל לבקש את הפריט של עצמו
    const user = getCurrentUser();

    const newItem = {
        id: `item-user-${Date.now()}`,
        name: nameField.value.trim(),
        owner: user ? user.name : 'אני',
        ownerEmail: user ? user.email : '',
        description: descriptionField.value.trim(),
        category: categoryField.value,
        condition: conditionField.value,
        pickup: pickupField.value,
        availableFrom: fromField.value,
        availableTo: toField.value,
        bookings: [],
        createdAt: todayISO()
    };

    // שמירה בדפדפן: הפריט יופיע מעכשיו בחיפוש ובעמוד הבית
    const items = loadList(STORAGE_KEYS.items);
    items.push(newItem);
    saveList(STORAGE_KEYS.items, items);

    showMessage(postMessage, `הפריט "${newItem.name}" פורסם בהצלחה! הוא מופיע עכשיו בתוצאות החיפוש. `, 'success');
    const link = createElement('a', '', 'לחיפוש הפריט');
    link.href = `search.html?category=${newItem.category}`;
    postMessage.appendChild(link);

    // איפוס הטופס לפרסום הבא
    postForm.reset();
    removeUploadedImage();
    updatePreview();
    updateCounter();
    postMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
});


// מצב התחלתי
updatePreview();
updateCounter();