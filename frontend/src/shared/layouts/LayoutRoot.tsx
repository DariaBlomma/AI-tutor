import { Outlet, useLocation } from '@tanstack/react-router';
import { AuthService } from '@/auth/services/AuthService.ts';
import { AppBottomNav } from '@/shared/widgets/AppBottomNav/AppBottomNav';
import { AppSidebar } from '@/shared/widgets/AppSidebar/AppSidebar.tsx';
import { useSidebar } from '@/shared/hooks/useSidebar';
import { PageLayout } from '@/shared/layouts/PageLayout';
import type { AppBottomNavActive } from '@/shared/widgets/AppBottomNav/types';
import { useEffect, useState } from 'react';

// Активный пункт нижнего меню по текущему маршруту.
const NAV_ACTIVE_BY_PATH: Record<string, AppBottomNavActive> = {
    '/': 'home',
    // Страницы банка заданий (список, просмотр задания, создание, справочники) — под общим нижним меню.
    '/tasks-bank': 'bank',
    '/profile': 'profile',
    // Каталог курсов и уроков статичного словаря — под «Курсы».
    '/courses': 'courses',
    '/lessons': 'courses',
    // Темы грамматики — под «Грамматика».
    '/grammar': 'grammar',
    // Страницы выполнения работ студентом — под «Главная».
    '/student/work': 'home',
};

const DESKTOP_BREAKPOINT = 1024;

function useIsDesktop(): boolean {
    const [isDesktop, setIsDesktop] = useState(
        typeof window !== 'undefined' && window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`).matches
    );

    useEffect(() => {
        const mq = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
        const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
        mq.addEventListener('change', handler);
        return () => mq.removeEventListener('change', handler);
    }, []);

    return isDesktop;
}

export function LayoutRoot() {
    const pathname = useLocation({ select: (location) => location.pathname });
    const isDesktop = useIsDesktop();
    const { collapsed } = useSidebar();
    const isTeacher = AuthService.hasTeacherAccess();

    // Дочерние маршруты наследуют активный пункт родителя.
    // «Зона отчётов» — это и страница /reports, и детальный отчёт (drill-down):
    // /student/work/{workId}/report и /teacher/students/{studentId}/work/{workId}/report,
    // а также проверка устной работы учителем: /teacher/students/{studentId}/work/{workId}/review.
    // Ученик видит эту зону как «ДЗ» (homework), учитель — как «Отчёты» (reports).
    const baseNavActive =
        NAV_ACTIVE_BY_PATH[pathname] ??
        Object.entries(NAV_ACTIVE_BY_PATH).find(([path]) => path !== '/' && pathname.startsWith(`${path}/`))?.[1];
    const isReportsArea =
        pathname.startsWith('/reports') || pathname.endsWith('/report') || pathname.endsWith('/review');
    const navActive: AppBottomNavActive | undefined = isReportsArea
        ? (isTeacher ? 'reports' : 'homework')
        : baseNavActive;

    // Устанавливаем класс на body для управления padding через CSS.
    useEffect(() => {
        if (!isDesktop) return;
        try {
            document.body.classList.toggle('sidebar--collapsed', collapsed);
        } catch { /* ignore */ }
    }, [isDesktop, collapsed]);

    // Студент: без «Банк заданий» и «Отчёты». Учитель: без «ДЗ».
    const hiddenIds: AppBottomNavActive[] = isTeacher ? ['homework'] : ['bank', 'reports'];
    const isAuthPage = pathname.startsWith('/auth');

    return (
        <main className={`main ${isDesktop && !isAuthPage ? 'main--with-sidebar' : ''}`}>
            {isDesktop && navActive && !isAuthPage && (
                <AppSidebar active={navActive} hiddenIds={hiddenIds} />
            )}
            {isAuthPage ? <Outlet /> : <PageLayout />}
            {!isDesktop && navActive && !isAuthPage && (
                <AppBottomNav active={navActive} hiddenIds={hiddenIds} />
            )}
        </main>
    );
}
