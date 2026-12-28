// Формы модуля course. Значения формы курса (создание/редактирование):
// имя + опциональная привязка учеников (пустой список — без привязки).
export interface CourseFormValues {
    name: string;
    studentIds: number[];
}
