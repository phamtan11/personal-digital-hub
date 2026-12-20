/**
 * Interface strings. English is the source of truth; every other locale must
 * provide exactly the same keys (a missing or extra key is a type error).
 * Long-form copy belongs in src/content/, not here.
 */
import type { Locale } from './config.ts';

const en = {
  'site.name': 'Tan Pham',
  'site.positioning': 'Engineering Manager · Data & AI Engineering',
  'site.role':
    'Engineering Manager working in Data Engineering, with a focus on Finance and Banking domains.',
  'home.title': 'Tan Pham — Engineering Manager · Data & AI Engineering',
  'home.description':
    'Personal site of Tan Pham, Engineering Manager working in Data Engineering, with a focus on Finance and Banking domains.',
  'home.inProgress': 'This site is being built. Projects, notes and more will appear here soon.',
  'home.eyebrow': 'Personal digital hub',
  'home.focusLine': 'Focused on Finance & Banking domains.',
  'home.figureSources': 'Sources',
  'home.figureSystems': 'Systems',
  'home.figureOutcomes': 'Outcomes',
  'home.focus': 'Focus',
  'home.principles': 'What I believe',
  'home.now': 'Now',
  'home.aboutLink': 'More about me',
  'home.contactLink': 'Get in touch',
  'home.nowLink': 'What I am working on now',
  'page.updated': 'Updated',
  'contact.profiles': 'Profiles',
  'nav.skipToContent': 'Skip to content',
  'nav.homeLink': 'TANPK, home',
  'nav.primary': 'Main',
  'nav.language': 'Language',
  'theme.toggle': 'Dark theme',
  'nav.about': 'About',
  'nav.projects': 'Projects',
  'nav.notes': 'Notes',
  'nav.now': 'Now',
  'nav.contact': 'Contact',
  'footer.viewsOwn': 'Views are my own.',
  'footer.updated': 'Updated',
  'footer.commit': 'Commit',
  'footer.source': 'Source',
  'footer.links': 'Profiles and pages',
  'notFound.eyebrow': 'Error 404',
  'notFound.title': 'Page not found',
  'notFound.metaTitle': 'Page not found — Tan Pham',
  'notFound.description': 'The page you are looking for does not exist.',
  'notFound.body': 'The page you are looking for does not exist or has moved.',
  'notFound.backHome': 'Back to the home page',
  'translation.missing': 'this page is not available in English yet',
  'og.imageAlt': 'TANPK: Tan Pham, Engineering Manager · Data & AI Engineering',
  'category.data-engineering': 'Data Engineering',
  'category.ai-engineering': 'AI Engineering',
  'category.architecture': 'Architecture',
  'category.engineering-management': 'Engineering Management',
  'category.learning': 'Learning and Personal Development',
} as const;

type UiKey = keyof typeof en;

const vi: Record<UiKey, string> = {
  'site.name': 'Tân Phạm',
  'site.positioning': 'Engineering Manager · Data & AI Engineering',
  'site.role':
    'Engineering Manager trong lĩnh vực Data Engineering, tập trung vào mảng Tài chính và Ngân hàng.',
  'home.title': 'Tân Phạm — Engineering Manager · Data & AI Engineering',
  'home.description':
    'Trang cá nhân của Tân Phạm, Engineering Manager trong lĩnh vực Data Engineering, tập trung vào mảng Tài chính và Ngân hàng.',
  'home.inProgress':
    'Trang web đang được xây dựng. Các dự án, ghi chép và nhiều nội dung khác sẽ sớm có tại đây.',
  'home.eyebrow': 'Trang cá nhân',
  'home.focusLine': 'Tập trung vào mảng Tài chính và Ngân hàng.',
  'home.figureSources': 'Nguồn',
  'home.figureSystems': 'Hệ thống',
  'home.figureOutcomes': 'Kết quả',
  'home.focus': 'Trọng tâm',
  'home.principles': 'Điều tôi tin',
  'home.now': 'Hiện tại',
  'home.aboutLink': 'Tìm hiểu thêm về tôi',
  'home.contactLink': 'Liên hệ',
  'home.nowLink': 'Những gì tôi đang làm',
  'page.updated': 'Cập nhật',
  'contact.profiles': 'Hồ sơ',
  'nav.skipToContent': 'Chuyển đến nội dung chính',
  'nav.homeLink': 'TANPK, trang chủ',
  'nav.primary': 'Điều hướng chính',
  'nav.language': 'Ngôn ngữ',
  'theme.toggle': 'Giao diện tối',
  'nav.about': 'Giới thiệu',
  'nav.projects': 'Dự án',
  'nav.notes': 'Ghi chép',
  'nav.now': 'Hiện tại',
  'nav.contact': 'Liên hệ',
  'footer.viewsOwn': 'Quan điểm là của riêng tôi.',
  'footer.updated': 'Cập nhật',
  'footer.commit': 'Commit',
  'footer.source': 'Mã nguồn',
  'footer.links': 'Hồ sơ và trang',
  'notFound.eyebrow': 'Lỗi 404',
  'notFound.title': 'Không tìm thấy trang',
  'notFound.metaTitle': 'Không tìm thấy trang — Tân Phạm',
  'notFound.description': 'Trang bạn tìm không tồn tại.',
  'notFound.body': 'Trang bạn đang tìm không tồn tại hoặc đã được chuyển đi.',
  'notFound.backHome': 'Quay về trang chủ',
  'translation.missing': 'trang này chưa có bản tiếng Việt',
  'og.imageAlt': 'TANPK: Tân Phạm, Engineering Manager · Data & AI Engineering',
  'category.data-engineering': 'Data Engineering',
  'category.ai-engineering': 'AI Engineering',
  'category.architecture': 'Kiến trúc',
  'category.engineering-management': 'Quản lý kỹ thuật',
  'category.learning': 'Học tập và phát triển bản thân',
};

export const ui: Record<Locale, Record<UiKey, string>> = { en, vi };

export type { UiKey };

/** Returns the interface strings for a locale. */
export function t(locale: Locale): Record<UiKey, string> {
  return ui[locale];
}
