'use strict';

// ---------- הגדרות הסטטוסים והפעולות ----------

const STATUSES = {
    pending:   { label: 'ממתינה', className: 'status-pending' },
    approved:  { label: 'אושרה', className: 'status-approved' },
    handed:    { label: 'נמסר', className: 'status-handed' },
    returned:  { label: 'הוחזר', className: 'status-closed' },
    rejected:  { label: 'נדחתה', className: 'status-rejected' },
    cancelled: { label: 'בוטלה', className: 'status-closed' }
};

// כל פעולה: לאיזה סטטוס היא מעבירה, ואיזו הודעה מוצגת למשתמש
const ACTIONS = {
    'approve':         { label: 'אישור', className: 'btn-approve', next: 'approved',
                         message: 'הבקשה אושרה. מספר הטלפון שלך יוצג למבקש/ת.' },
    'reject':          { label: 'דחייה', className: 'btn-reject', next: 'rejected',
                         message: 'הבקשה נדחתה.' },
    'handed':          { label: 'נמסר', className: 'btn-handed', next: 'handed',
                         message: 'סומן שהפריט נמסר.' },
    'returned':        { label: 'הוחזר', className: 'btn-secondary', next: 'returned',
                         message: 'סומן שהפריט הוחזר. תודה ששיתפת!' },
    'cancel-approval': { label: 'ביטול אישור', className: 'btn-cancel', next: 'cancelled',
                         message: 'האישור בוטל, והפריט שוב פנוי להשאלה.' },
    'cancel-request':  { label: 'ביטול בקשה', className: 'btn-cancel', next: 'cancelled',
                         message: 'הבקשה בוטלה.' }
};

// אילו כפתורים מופיעים בכל סטטוס (לפי הטבלה). סטטוס שלא מופיע כאן = אין פעולות
const BUTTONS_BY_STATUS = {
    incoming: {
        pending:  ['approve', 'reject'],
        approved: ['handed', 'cancel-approval'],
        handed:   ['returned']
    },
    sent: {
        pending:  ['cancel-request'],
        approved: ['cancel-approval']
    }
};

// ---------- אלמנטים מהדף ----------
const tabLinks = document.querySelectorAll('.tabs a');
const panels = document.querySelectorAll('.requests-section');
const requestsMessage = document.getElementById('requests-message');
const sentTableBody = document.querySelector('#sent tbody');

let messageTimer = null;


/* ---------- 1. לשוניות ---------- */

function showTab(panelId) {
    panels.forEach(function (panel) {
        panel.hidden = panel.id !== panelId;
    });

    tabLinks.forEach(function (link) {
        const isActive = link.hash === `#${panelId}`;
        link.classList.toggle('active', isActive);
        link.setAttribute('aria-selected', isActive);
    });
}

tabLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
        event.preventDefault(); // לא קופצים בעמוד, רק מחליפים לשונית
        const panelId = link.hash.slice(1);
        showTab(panelId);
        history.replaceState(null, '', link.hash); // רענון העמוד יחזיר לאותה לשונית
    });
});


/* ---------- עזרים לבניית תאים בטבלה ---------- */

function createStatusBadge(status) {
    return createElement('span', `status ${STATUSES[status].className}`, STATUSES[status].label);
}

function createNoActions() {
    const wrapper = createElement('span', 'no-actions');
    wrapper.title = 'אין פעולות זמינות';
    const dash = createElement('span', '', '—');
    dash.setAttribute('aria-hidden', 'true');
    wrapper.appendChild(dash);
    wrapper.appendChild(createElement('span', 'visually-hidden', 'אין פעולות'));
    return wrapper;
}

// בונה מחדש את תא הפעולות לפי הסטטוס החדש
function renderActions(cell, tableType, status) {
    const actionNames = BUTTONS_BY_STATUS[tableType][status] || [];
    cell.replaceChildren();

    if (actionNames.length === 0) {
        cell.appendChild(createNoActions());
        return;
    }

    const actions = createElement('div', 'actions');
    actionNames.forEach(function (name) {
        const button = createElement('button', `btn btn-small ${ACTIONS[name].className}`, ACTIONS[name].label);
        button.type = 'button';
        button.dataset.action = name;
        actions.appendChild(button);
    });
    cell.appendChild(actions);
}

function showRequestsMessage(text) {
    showMessage(requestsMessage, text, 'success');
    clearTimeout(messageTimer);
    messageTimer = setTimeout(function () {
        hideMessage(requestsMessage);
    }, 5000);
}


/* ---------- 2. בקשות שנשלחו מעמוד החיפוש ---------- */

function createSentRow(request) {
    const row = createElement('tr');
    row.dataset.requestId = request.id;

    // פריט
    const itemCell = createElement('td');
    itemCell.dataset.label = 'פריט';
    const itemBox = createElement('div', 'item-cell');
    const image = createElement('img');
    image.src = CATEGORIES[request.category].image;
    image.alt = '';
    itemBox.appendChild(image);
    itemBox.appendChild(createElement('strong', '', request.itemName));
    itemCell.appendChild(itemBox);

    // בעל/ת הפריט ונקודת איסוף
    const ownerCell = createElement('td', '', request.owner);
    ownerCell.dataset.label = 'בעל/ת הפריט';
    ownerCell.appendChild(createElement('span', 'cell-sub', `איסוף: ${PICKUP_POINTS[request.pickup]}`));
    if (request.note) {
        ownerCell.appendChild(createElement('span', 'cell-note', `"${request.note}"`));
    }

    // תאריכים
    const datesCell = createElement('td', '', formatRange(request.from, request.to));
    datesCell.dataset.label = 'תאריכים';

    // סטטוס
    const statusCell = createElement('td');
    statusCell.dataset.label = 'סטטוס';
    statusCell.appendChild(createStatusBadge(request.status));

    // פעולות
    const actionsCell = createElement('td');
    actionsCell.dataset.label = 'פעולות';
    renderActions(actionsCell, 'sent', request.status);

    row.append(itemCell, ownerCell, datesCell, statusCell, actionsCell);
    return row;
}

// הבקשה החדשה ביותר מופיעה ראשונה
loadList(STORAGE_KEYS.requests).forEach(function (request) {
    sentTableBody.prepend(createSentRow(request));
});

// שמירת סטטוס חדש של בקשה שנשלחה מהחיפוש
function saveRequestStatus(requestId, status) {
    const requests = loadList(STORAGE_KEYS.requests);
    const request = requests.find(function (r) { return r.id === requestId; });
    if (request) {
        request.status = status;
        saveList(STORAGE_KEYS.requests, requests);
    }
}


/* ---------- 3. שינוי סטטוס ---------- */

function applyAction(button) {
    const action = ACTIONS[button.dataset.action];
    const row = button.closest('tr');
    const tableType = button.closest('.requests-section').dataset.table;
    const actionsCell = button.closest('td');

    // מחליפים את תגית הסטטוס
    row.querySelector('.status').replaceWith(createStatusBadge(action.next));

    // בונים מחדש את הכפתורים שמתאימים לסטטוס החדש
    renderActions(actionsCell, tableType, action.next);

    // הדגשה קצרה של השורה שהשתנתה
    row.classList.remove('row-updated');
    void row.offsetWidth; // מאפשר להפעיל שוב את האנימציה
    row.classList.add('row-updated');

    // המיקוד עובר לכפתור הבא (נוח למי שעובד עם מקלדת)
    const nextButton = actionsCell.querySelector('button');
    if (nextButton) {
        nextButton.focus();
    }

    if (row.dataset.requestId) {
        saveRequestStatus(row.dataset.requestId, action.next);
    }

    showRequestsMessage(action.message);
}


/* ---------- 4. הסרת פריט ---------- */

function removeItem(button) {
    // לחיצה ראשונה: מבקשים אישור, כדי שלא יימחק פריט בטעות
    if (button.dataset.confirming !== 'true') {
        button.dataset.confirming = 'true';
        button.textContent = 'בטוח? לחצו שוב';
        button.classList.add('is-confirming');

        setTimeout(function () {
            button.dataset.confirming = 'false';
            button.textContent = 'הסרת פריט';
            button.classList.remove('is-confirming');
        }, 3000);
        return;
    }

    // לחיצה שנייה: השורה נעלמת בהדרגה ונמחקת
    const row = button.closest('tr');
    const itemName = row.querySelector('strong').textContent;
    row.classList.add('row-removing');

    setTimeout(function () {
        row.remove();
        updateCounts();
        showRequestsMessage(`הפריט "${itemName}" הוסר מהאתר.`);
    }, 300);
}


/* ---------- 5. מונים ---------- */

function updateCounts() {
    panels.forEach(function (panel) {
        const rows = panel.querySelectorAll('tbody tr');
        document.querySelectorAll(`[data-count-for="${panel.id}"]`).forEach(function (counter) {
            counter.textContent = rows.length;
        });

        // טבלה שהתרוקנה - מציגים הודעה במקום טבלה ריקה
        const emptyText = panel.querySelector('.table-empty');
        panel.querySelector('.table-wrapper').hidden = rows.length === 0;
        emptyText.hidden = rows.length !== 0;
    });
}


/* ---------- מאזין אחד לכל כפתורי הפעולה בעמוד ---------- */

document.querySelector('main').addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    if (button.dataset.action === 'remove-item') {
        removeItem(button);
    } else {
        applyAction(button);
    }
});


/* ---------- מצב התחלתי ---------- */

const panelFromAddress = window.location.hash.slice(1);
const isKnownPanel = Array.from(panels).some(function (panel) { return panel.id === panelFromAddress; });
const firstPanel = isKnownPanel ? panelFromAddress : 'incoming';
showTab(firstPanel);
updateCounts();