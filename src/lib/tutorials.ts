import {details} from './tutorialDetails';
export type Step = {title:string; body:string; action:string; path:string; target?:string; coach?:string; interactive?:boolean};
export type Tutorial = {id:string; title:string; admin?:boolean; system?:boolean; steps:Step[]};
const step=(title:string,body:string,path:string,target?:string,coach='point-right.webp',interactive=false):Step=>({title,body,action:interactive?'אפשר ללחוץ על האזור המודגש, ואז להמשיך.':'בדקו את האזור המודגש והמשיכו לשלב הבא.',path,target,coach,interactive});
export const tutorials:Tutorial[]=[
 {id:'start',title:'היכרות עם TEAMUP',steps:[step('המסך הראשי','כאן רואים את הפעילות הקרובה של הקבוצה.','/','[data-tour="heading"]','welcome.webp'),step('משחקים','כאן נרשמים למשחקים וצופים בפרטיהם.','/matches','[data-tour="heading"]','football.webp'),step('הקבוצה שלי','ניתן לעבור בין קבוצות או להצטרף לקבוצה חדשה.','/groups','[data-tour="heading"]'),step('מרכז העזרה','אפשר לחזור לכל הדרכה בכל זמן.','/help','[data-tour="heading"]','welcome.webp')]},
 {id:'dashboard',title:'לוח הבית',steps:[step('לוח הבית','סקירת המשחק הקרוב והפעילות הקבוצתית.','/','[data-tour="heading"]','welcome.webp')]},
 {id:'profile',title:'פרופיל אישי',steps:[step('הפרופיל שלי','עדכנו את הפרטים האישיים והתמונה דרך המסך הזה.','/profile','[data-tour="heading"]')]},
 {id:'groups',title:'הצטרפות ומעבר בין קבוצות',steps:[step('הקבוצות שלי','כאן בוחרים קבוצה פעילה ומצטרפים באמצעות קישור הזמנה.','/groups','[data-tour="heading"]')]},
 {id:'registration',title:'רישום וביטול רישום',steps:[step('רשימת המשחקים','פתחו משחק כדי לבדוק זמינות ומקומות פנויים.','/matches','[data-tour="heading"]','football.webp',true),step('רישום למשחק','בדף המשחק אפשר להירשם או לבטל רישום. הפעולה מתבצעת רק בלחיצה שלכם.','/matches','[data-tour="heading"]','football.webp')]},
 {id:'waiting',title:'רשימות המתנה',steps:[step('רשימת המתנה','כאשר המשחק מלא, בדקו בדף המשחק אם ניתן להצטרף לרשימת המתנה.','/matches','[data-tour="heading"]','football.webp')]},
 {id:'availability',title:'סקרי זמינות',steps:[step('הזמינות שלי','סמנו את הימים שמתאימים לכם. השינוי יישמר רק בפעולה שלכם.','/availability','[data-tour="heading"]','timer.webp')]},
 {id:'squad',title:'סגל השחקנים',steps:[step('הסגל','עיינו בשחקני הקבוצה ופתחו פרופיל שחקן לפרטים נוספים.','/squad','[data-tour="heading"]','point-left.webp',true)]},
 {id:'teams',title:'חלוקת קבוצות',steps:[step('חלוקת קבוצות','פתחו משחק כדי לראות את הקבוצות שנקבעו.','/matches','[data-tour="heading"]','tactics.webp')]},
 {id:'ratings',title:'דירוג שחקנים',steps:[step('דירוגים','כאן רואים דירוגי שחקנים ופעולות דירוג זמינות.','/ratings','[data-tour="heading"]','tactics.webp')]},
 {id:'mvp',title:'הצבעת MVP',steps:[step('שחקן מצטיין','הצבעת MVP זמינה במשחק מתאים לאחר סיומו. בחרו שחקן בעצמכם.','/matches','[data-tour="heading"]','football.webp')]},
 {id:'stats',title:'סטטיסטיקות אישיות וקבוצתיות',steps:[step('סטטיסטיקות','כאן אפשר לעיין בנתוני משחק והישגים בקבוצה.','/stats','[data-tour="heading"]','tactics.webp')]},
 {id:'leaderboards',title:'טבלאות מובילים',steps:[step('מובילי הקבוצה','סננו והשוו נתוני שחקנים במסך הסטטיסטיקות.','/stats','[data-tour="heading"]','tactics.webp')]},
 {id:'history',title:'היסטוריית משחקים',steps:[step('משחקי עבר','כאן ניתן לעיין בתוצאות ובהיסטוריית הקבוצה.','/history','[data-tour="heading"]','football.webp')]},
 {id:'notifications',title:'התראות',steps:[step('מרכז ההתראות','פתחו את סמל ההתראות בסרגל העליון לעדכונים.','/','[data-tour="notifications"]','point-right.webp',true)]},
 {id:'install',title:'התקנת האפליקציה',steps:[step('TEAMUP בנייד','כאשר אפשר להתקין, תופיע כרזת התקנה. אפשר גם לבחור התקנה מתפריט הדפדפן.','/','[data-tour="install"]','welcome.webp')]},
 {id:'activity',title:'פעילות הקבוצה',steps:[step('פעילות','ראו עדכונים אחרונים של חברי הקבוצה.','/activity','[data-tour="heading"]')]},
 {id:'admin-group',title:'יצירת קבוצה והגדרתה',admin:true,steps:[step('הקבוצות שלי','פתחו את מסך הקבוצות ליצירת קבוצה.','/groups','[data-tour="heading"]'),step('הגדרות קבוצה','בהתאם להרשאה שלכם, ערכו את פרטי הקבוצה.','/group-settings','[data-tour="heading"]')]},
 {id:'admin-players',title:'ניהול שחקנים והרשאות',admin:true,steps:[step('ניהול הסגל','הזמינו שחקנים ונהלו חברות בקבוצה דרך ההגדרות.','/group-settings','[data-tour="heading"]'),step('תפקידים והרשאות','בדקו את תפקידי החברים והרשאותיהם לפני שינוי.','/group-settings','[data-tour="heading"]')]},
 {id:'admin-matches',title:'יצירת משחק וניהול רישום',admin:true,steps:[step('ניהול משחקים','פתחו את מסך הניהול ליצירת משחק ולמעקב רישום.','/admin','[data-tour="heading"]','football.webp'),step('רישום ורשימת המתנה','בחרו משחק ובדקו את הנרשמים ואת רשימת ההמתנה.','/matches','[data-tour="heading"]','football.webp')]},
 {id:'admin-attendance',title:'נוכחות וסקרי זמינות',admin:true,steps:[step('נוכחות','ניהול נוכחות מתבצע מתוך המשחק הפעיל.','/matches','[data-tour="heading"]'),step('זמינות','בדקו את סקרי הזמינות לפני תכנון המשחק.','/availability','[data-tour="heading"]')]},
 {id:'admin-balance',title:'איזון ועריכת קבוצות',admin:true,steps:[step('חלוקה אוטומטית','במסך ניהול המשחק ניתן ליצור קבוצות מאוזנות.','/admin','[data-tour="heading"]','tactics.webp'),step('עריכה ידנית','לאחר החלוקה אפשר לשנות שחקנים לפי הצורך.','/admin','[data-tour="heading"]','tactics.webp')]},
 {id:'admin-rounds',title:'טיימר וניהול סבבים',admin:true,steps:[step('טיימר וסבבים','פתחו משחק פעיל להפעלת הטיימר, התחלת סבב וסיומו.','/matches','[data-tour="heading"]','timer.webp')]},
 {id:'admin-events',title:'שערים, ניצחונות ורשת נקייה',admin:true,steps:[step('אירועי משחק','בתוך המשחק הפעיל ניתן לתעד שערים, ניצחונות ורשת נקייה.','/matches','[data-tour="heading"]','football.webp'),step('תיקון אירועים','בדקו אירועים רשומים ותקנו שגיאות לפני השלמת המשחק.','/matches','[data-tour="heading"]','tactics.webp')]},
 {id:'admin-complete',title:'השלמת מפגש והגדרות',admin:true,steps:[step('השלמת משחק','בדקו את נתוני המפגש וסיימו אותו מתוך מסך המשחק.','/matches','[data-tour="heading"]','timer.webp'),step('הגדרות הקבוצה','נהלו הגדרות בהתאם להרשאות שלכם.','/group-settings','[data-tour="heading"]')]},
];
for(const tutorial of tutorials)if(details[tutorial.id])tutorial.steps=details[tutorial.id];
tutorials.push({id:'system',title:'ניהול מערכת',system:true,steps:[{title:'מרכז המערכת',body:'מסך זה מציג משתמשים, קבוצות ונתוני שימוש למנהל מערכת בלבד.',action:'בחר אזור במסך כדי לעיין בפרטיו. פעולות ניהול מתבצעות רק לאחר בחירה ואישור שלך.',path:'/system-admin',target:'[data-tour="heading"]',coach:'tactics.webp'},{title:'משתמשים וקבוצות',body:'כרטיסי משתמש וקבוצה מציגים מידע מערכת ופעולות שמורות לבעלי הרשאה מתאימה.',action:'פתח רשומה רק אם ברצונך לבדוק או לנהל אותה.',path:'/system-admin',target:'#system-users-title',coach:'point-left.webp'}]});
export type Progress={welcome:'new'|'dismissed'|'completed';completed:string[];dismissed:string[];current?:{id:string;index:number};checklist:string[]};
export const emptyProgress=():Progress=>({welcome:'new',completed:[],dismissed:[],checklist:[]});
export const progressKey=(userId:string)=>`teamup_onboarding_v1:${userId}`;
export function readProgress(userId:string):Progress{try{return {...emptyProgress(),...JSON.parse(localStorage.getItem(progressKey(userId))||'{}')}}catch{return emptyProgress()}}
