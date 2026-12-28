// Типы виджета вторичного меню-табов.

export interface SectionTabItem {
    label: string;
    /** Путь страницы, которую открывает таб. */
    to: string;
}

export interface SectionTabsProps {
    items: ReadonlyArray<SectionTabItem>;
    /** Search-параметры, которые нужно сохранить при переходе между табами (напр. ?student=). */
    search?: Record<string, unknown>;
}
