export type Lang = "en" | "ar";

const en = {
  "nav.overview": "Overview", "nav.projects": "Projects", "nav.series": "Series", "nav.story": "Story Studio",
  "nav.bible": "Production Bible", "nav.characters": "Characters", "nav.locations": "Locations",
  "nav.production": "Production Studio", "nav.scenes": "Scenes & Shots", "nav.generation": "AI Generation",
  "nav.media": "Media Library", "nav.editor": "Video Editor", "nav.shorts": "Shorts Studio",
  "nav.publishing": "Publishing", "nav.analytics": "Analytics & Costs", "nav.settings": "Settings",
  "group.studio": "Studio", "group.development": "Development", "group.production": "Production",
  "group.post": "Post & Release", "group.system": "System",
  "top.search": "Search projects, scenes, characters…", "top.quickCreate": "Quick create", "top.notifications": "Notifications",
  "top.noNotifications": "No activity yet", "top.signOut": "Sign out", "top.account": "Account settings",
  "create.project": "New project", "create.series": "New series", "create.character": "New character",
  "create.location": "New location", "create.scene": "New scene", "create.short": "New short",
  "common.save": "Save", "common.cancel": "Cancel", "common.delete": "Delete", "common.edit": "Edit",
  "common.demo": "Demo", "common.project": "Project", "common.home": "Studio",
  "common.demoHint": "Sample content. View only.",
};
type Key = keyof typeof en;

const ar: Record<Key, string> = {
  "nav.overview": "نظرة عامة", "nav.projects": "المشاريع", "nav.series": "المسلسلات", "nav.story": "استوديو القصة",
  "nav.bible": "دليل الإنتاج", "nav.characters": "الشخصيات", "nav.locations": "المواقع",
  "nav.production": "استوديو الإنتاج", "nav.scenes": "المشاهد واللقطات", "nav.generation": "التوليد بالذكاء الاصطناعي",
  "nav.media": "مكتبة الوسائط", "nav.editor": "محرر الفيديو", "nav.shorts": "استوديو المقاطع القصيرة",
  "nav.publishing": "النشر", "nav.analytics": "التحليلات والتكاليف", "nav.settings": "الإعدادات",
  "group.studio": "الاستوديو", "group.development": "التطوير", "group.production": "الإنتاج",
  "group.post": "ما بعد الإنتاج والنشر", "group.system": "النظام",
  "top.search": "ابحث في المشاريع والمشاهد والشخصيات…", "top.quickCreate": "إنشاء سريع", "top.notifications": "الإشعارات",
  "top.noNotifications": "لا يوجد نشاط بعد", "top.signOut": "تسجيل الخروج", "top.account": "إعدادات الحساب",
  "create.project": "مشروع جديد", "create.series": "مسلسل جديد", "create.character": "شخصية جديدة",
  "create.location": "موقع جديد", "create.scene": "مشهد جديد", "create.short": "مقطع قصير جديد",
  "common.save": "حفظ", "common.cancel": "إلغاء", "common.delete": "حذف", "common.edit": "تعديل",
  "common.demo": "تجريبي", "common.project": "المشروع", "common.home": "الاستوديو",
  "common.demoHint": "محتوى تجريبي للعرض فقط.",
};

const dict: Record<Lang, Record<Key, string>> = { en, ar };
export type TKey = Key;
export const translate = (lang: Lang, key: Key) => dict[lang][key];
export const hasKey = (key: string): key is Key => key in en;
