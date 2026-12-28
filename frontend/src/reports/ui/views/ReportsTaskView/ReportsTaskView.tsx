import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { STUDENT_HOMEWORK_TABS } from '@/reports/data';
import { ReportsStudentTasks } from '@/reports/ui/widgets/ReportsStudentTasks/ReportsStudentTasks';

/** ДЗ ученика (роут /reports): таб «Задания» с вторичным меню-табами сверху
 *  (Задания / Словари). Учительские отчёты живут в разделе «Ученики» — на /reports
 *  учитель не попадает (редирект в beforeLoad роута). */
export function ReportsTaskView() {
    return (
        <div>
            <SectionTabs items={STUDENT_HOMEWORK_TABS} />
            <ReportsStudentTasks />
        </div>
    );
}
