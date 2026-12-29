import { useMemo, type CSSProperties } from "react";
import { getMonthGrid, toDateKey, WEEKDAY_LABELS } from "../../lib/calendar";
import { DEFAULT_DOT_COLOR, getDayEvents } from "../../lib/schedule";
import type { ScheduleEvent } from "../../types/schedule";
import styles from "./ScheduleManager.module.scss";

const MAX_CHIPS = 3;

interface MonthCalendarProps {
	month: Date;
	events: ScheduleEvent[];
	todayKey: string;
	selectedDate: string;
	onSelect: (key: string) => void;
}

/** 날짜 칸에 일정 제목까지 보여주는 월 달력 — 좁은 화면에서는 제목 대신
 * 색 막대만 보인다(CSS). */
export function MonthCalendar({ month, events, todayKey, selectedDate, onSelect }: MonthCalendarProps) {
	const days = useMemo(() => {
		const weeks = getMonthGrid(month.getFullYear(), month.getMonth());
		// 이번 달 날짜가 하나도 없는 마지막 주는 자리만 차지하므로 뺀다.
		return weeks.filter((week) => week.some((d) => d.inMonth)).flat();
	}, [month]);

	return (
		<div className={styles.grid}>
			{WEEKDAY_LABELS.map((label) => (
				<div className={styles.weekday} key={label}>
					{label}
				</div>
			))}
			{days.map(({ date, inMonth }) => {
				const key = toDateKey(date);
				const dayEvents = getDayEvents(key, events);
				return (
					<button
						type="button"
						key={key}
						className={`${styles.day} ${inMonth ? "" : styles.dayOut}`}
						aria-pressed={selectedDate === key}
						aria-current={key === todayKey ? "date" : undefined}
						aria-label={`${date.getMonth() + 1}월 ${date.getDate()}일, 일정 ${dayEvents.length}개`}
						onClick={() => onSelect(key)}
					>
						<span className={styles.dayNumber}>{date.getDate()}</span>
						{dayEvents.slice(0, MAX_CHIPS).map((event) => (
							<span
								key={event.id}
								className={styles.chip}
								style={{ "--chip": event.color || DEFAULT_DOT_COLOR } as CSSProperties}
							>
								{event.title}
							</span>
						))}
						{dayEvents.length > MAX_CHIPS && (
							<span className={styles.more}>+{dayEvents.length - MAX_CHIPS}개</span>
						)}
					</button>
				);
			})}
		</div>
	);
}
