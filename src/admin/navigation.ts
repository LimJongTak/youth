export type AdminTab = "dashboard" | "analytics" | "cohorts" | "schedule" | "content" | "accounts";

/** 다른 관리 화면으로 이동. intent는 도착한 화면에서 바로 할 일 —
 * "new"(추가 창 열기) 또는 대상의 id(과정·문구 섹션). */
export type Navigate = (tab: AdminTab, intent?: string) => void;
