import type { StatisticDashboardState } from "../store/statisticDashboardStore.js";
import type { SelectedStatistics } from "./internalTypes.js";
import type { StatisticDashboardLevel } from "./typesStatisticDashboard.js";

export type StatisticDashboardActionContext = StatisticDashboardState & {
    selectedLevel: StatisticDashboardLevel | undefined;
    specificStatisticKeys: string[];
};

export type StatisticDashboardGetterContext = StatisticDashboardState & {
    selectedLevel: StatisticDashboardLevel | undefined;
    selectedStatistics: SelectedStatistics;
    specificStatisticKeys: string[];
};