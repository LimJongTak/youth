import { toDateKey, WEEKDAY_LABELS, parseDateKey } from "../../lib/calendar";
import type { Cohort, CohortStatus } from "../../types/cohort";

// 모집/교육기간은 "2026.09.14(월) ~ 09.30(수)" 형태의 문구로 저장된다.
// 관리자가 달력에서 날짜만 고르면 이 문구를 자동으로 만들어주고, 반대로
// 저장된 문구에서 날짜를 읽어 "기간이 지났는데 아직 모집중" 등을 알려준다.

export interface Period {
	/** YYYY-MM-DD */
	start: string;
	end: string;
}

const PERIOD_PATTERN =
	/^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:\([일월화수목금토]\))?\s*~\s*(?:(\d{4})\.)?(\d{1,2})\.(\d{1,2})(?:\([일월화수목금토]\))?$/;

/** 날짜로 읽을 수 없는 자유 문구("트랙별 상이" 등)면 null. */
export function parsePeriod(text: string): Period | null {
	const match = PERIOD_PATTERN.exec(text.trim());
	if (!match) return null;
	const [, y1, m1, d1, y2, m2, d2] = match;
	const start = toDateKey(new Date(Number(y1), Number(m1) - 1, Number(d1)));
	const end = toDateKey(new Date(Number(y2 ?? y1), Number(m2) - 1, Number(d2)));
	return end >= start ? { start, end } : null;
}

export function formatPeriod({ start, end }: Period): string {
	const label = (key: string, withYear: boolean) => {
		const [y, m, d] = key.split("-");
		return `${withYear ? `${y}.` : ""}${m}.${d}(${WEEKDAY_LABELS[parseDateKey(key).getDay()]})`;
	};
	return `${label(start, true)} ~ ${label(end, start.slice(0, 4) !== end.slice(0, 4))}`;
}

export interface StatusSuggestion {
	message: string;
	status: CohortStatus;
}

/** 모집기간과 모집 상태가 서로 안 맞으면 알맞은 상태를 제안한다. */
export function suggestStatus(cohort: Cohort, today = toDateKey(new Date())): StatusSuggestion | null {
	const period = parsePeriod(cohort.recruitPeriod);
	if (!period) return null;
	if (cohort.status !== "closed" && today > period.end) {
		return { message: "모집기간이 끝났어요", status: "closed" };
	}
	if (cohort.status === "upcoming" && today >= period.start) {
		return { message: "모집기간이 시작됐어요", status: "recruiting" };
	}
	return null;
}
