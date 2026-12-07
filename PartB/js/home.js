'use strict';

const RECENT_COUNT = 3;
const recentGrid = document.getElementById('recent-grid');

const newestItems = getAllItems()
    .sort(function (a, b) {
        return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, RECENT_COUNT);

recentGrid.replaceChildren();
newestItems.forEach(function (item) {
    const card = createItemCard(item);

    // קישור לחיפוש בקטגוריה של הפריט
    const link = createElement('a', 'btn btn-secondary btn-small', 'לחיפוש בקטגוריה');
    link.href = `search.html?category=${item.category}`;
    card.querySelector('.item-body').appendChild(link);

    recentGrid.appendChild(card);
});