export interface IExcelUploadMapper<T> {
    headerMapper: { [key: string]: keyof T }; //Map what from source to target
    dataMapper?: { [P in keyof T]?: (item: any) => T[P] }; //How to map from source to target
    requiredKeys?: string[];
    nonDuplicatedValueKeys?: string[];
}