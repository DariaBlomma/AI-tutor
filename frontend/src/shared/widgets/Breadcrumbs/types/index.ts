// Типы виджета хлебных крошек.

export interface BreadcrumbItem {
    label: string;
    /** Ссылка; без to — текущая страница (последняя крошка). */
    to?: string;
}

export interface BreadcrumbsProps {
    items: ReadonlyArray<BreadcrumbItem>;
}
