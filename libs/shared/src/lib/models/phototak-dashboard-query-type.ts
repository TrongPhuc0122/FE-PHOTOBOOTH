// Khớp với Shared/DashBoardQuery.cs bên BE — chỉ thêm vào cuối, không chèn giữa.
export enum DashBoardQuery {
    Custom = 0,
    Last7Days = 1,
    Last6Months = 2,
    Today = 3,
    Last30Days = 4,
    ThisMonth = 5,
    ThisYear = 6,
}

// Độ chia thời gian của line chart. Auto: BE tự chọn theo độ dài khoảng thời gian.
export enum DashBoardGranularity {
    Auto = 0,
    Hour = 1,
    Day = 2,
    Week = 3,
    Month = 4,
    Quarter = 5,
    Year = 6,
}
