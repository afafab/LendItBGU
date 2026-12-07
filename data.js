'use strict';

const TODAY = todayISO();

const SAMPLE_ITEMS = [
    // --- מחשבונים ---
    {
        id: 'item-1', name: 'מחשבון מדעי Casio', owner: 'מאיה אברהם',
        description: 'Casio fx-991, מתאים לקורסי סטטיסטיקה וחדו"א',
        category: 'calculators', condition: 'new', pickup: 'library',
        availableFrom: addDays(TODAY, -30), availableTo: addDays(TODAY, 90),
        bookings: [{ from: addDays(TODAY, 2), to: addDays(TODAY, 4) }], // תפוס בימים האלה
        createdAt: addDays(TODAY, -3)
    },
    {
        id: 'item-2', name: 'מחשבון סטטיסטי', owner: 'רון שושן',
        description: 'מחשבון מדעי עם פונקציות סטטיסטיות, כולל סוללות חדשות',
        category: 'calculators', condition: 'good', pickup: 'dorms',
        availableFrom: addDays(TODAY, -10), availableTo: addDays(TODAY, 60),
        bookings: [], createdAt: addDays(TODAY, -10)
    },
    {
        id: 'item-3', name: 'מחשבון כיס', owner: 'דניאל מזרחי',
        description: 'מחשבון פשוט לחישובים מהירים',
        category: 'calculators', condition: 'fair', pickup: 'cafeteria',
        availableFrom: addDays(TODAY, -40), availableTo: addDays(TODAY, 40),
        bookings: [], createdAt: addDays(TODAY, -20)
    },
    {
        id: 'item-4', name: 'מחשבון גרפי TI-84', owner: 'עומר חדד',
        description: 'מחשבון גרפי לקורסי הנדסה ופיזיקה',
        category: 'calculators', condition: 'good', pickup: 'building-90',
        availableFrom: addDays(TODAY, 0), availableTo: addDays(TODAY, 10),
        bookings: [], createdAt: addDays(TODAY, -1)
    },

    // --- מטענים ---
    {
        id: 'item-5', name: 'מטען USB-C למחשב נייד', owner: 'יוסי לוי',
        description: '65W, מתאים למחשבי Dell ו-Lenovo',
        category: 'chargers', condition: 'good', pickup: 'building-90',
        availableFrom: addDays(TODAY, -5), availableTo: addDays(TODAY, 30),
        bookings: [{ from: addDays(TODAY, 6), to: addDays(TODAY, 8) }],
        createdAt: addDays(TODAY, -2)
    },
    {
        id: 'item-6', name: 'מטען לאייפון', owner: 'נועה כהן',
        description: 'כבל Lightning ומתאם לשקע',
        category: 'chargers', condition: 'new', pickup: 'library',
        availableFrom: addDays(TODAY, -15), availableTo: addDays(TODAY, 45),
        bookings: [], createdAt: addDays(TODAY, -8)
    },
    {
        id: 'item-7', name: 'סוללה ניידת 20000mAh', owner: 'דנה פרץ',
        description: 'מטען נייד עם שתי יציאות USB, טוען טלפון כ-4 פעמים',
        category: 'chargers', condition: 'good', pickup: 'dorms',
        availableFrom: addDays(TODAY, -3), availableTo: addDays(TODAY, 20),
        bookings: [], createdAt: addDays(TODAY, -5)
    },

    // --- ציוד מעבדה ---
    {
        id: 'item-8', name: 'ערכת מעבדה בכימיה', owner: 'מאיה אברהם',
        description: 'משקפי מגן, כפפות ופיפטות לקורס כימיה כללית',
        category: 'lab', condition: 'good', pickup: 'building-90',
        availableFrom: addDays(TODAY, -20), availableTo: addDays(TODAY, 60),
        bookings: [], createdAt: addDays(TODAY, -4)
    },
    {
        id: 'item-9', name: 'חלוק מעבדה מידה M', owner: 'נועה כהן',
        description: 'חלוק לבן מכותנה, נקי ומגוהץ',
        category: 'lab', condition: 'new', pickup: 'library',
        availableFrom: addDays(TODAY, -7), availableTo: addDays(TODAY, 50),
        bookings: [], createdAt: addDays(TODAY, -6)
    },
    {
        id: 'item-10', name: 'משקפי מגן למעבדה', owner: 'עומר חדד',
        description: 'מתאימים גם מעל משקפי ראייה',
        category: 'lab', condition: 'fair', pickup: 'cafeteria',
        availableFrom: addDays(TODAY, -30), availableTo: addDays(TODAY, 30),
        bookings: [], createdAt: addDays(TODAY, -15)
    },

    // --- אלקטרוניקה ---
    {
        id: 'item-11', name: 'אוזניות עם מיקרופון', owner: 'דנה פרץ',
        description: 'מתאימות לזום ולמבחנים מקוונים, חיבור USB',
        category: 'electronics', condition: 'good', pickup: 'dorms',
        availableFrom: addDays(TODAY, -10), availableTo: addDays(TODAY, 40),
        bookings: [], createdAt: addDays(TODAY, -1)
    },
    {
        id: 'item-12', name: 'מקרן נייד', owner: 'דניאל מזרחי',
        description: 'מקרן קטן עם חיבור HDMI, מתאים להצגת פרויקטים',
        category: 'electronics', condition: 'good', pickup: 'library',
        availableFrom: addDays(TODAY, -5), availableTo: addDays(TODAY, 35),
        bookings: [{ from: addDays(TODAY, 1), to: addDays(TODAY, 3) }],
        createdAt: addDays(TODAY, -9)
    },
    {
        id: 'item-13', name: 'עכבר אלחוטי', owner: 'יוסי לוי',
        description: 'עכבר Logitech שקט, כולל סוללה',
        category: 'electronics', condition: 'new', pickup: 'building-90',
        availableFrom: addDays(TODAY, -2), availableTo: addDays(TODAY, 25),
        bookings: [], createdAt: addDays(TODAY, -7)
    }
];

// כל הפריטים: הדוגמאות + פריטים שהמשתמש פרסם בעמוד "פרסום פריט"
function getAllItems() {
    return SAMPLE_ITEMS.concat(loadList(STORAGE_KEYS.items));
}