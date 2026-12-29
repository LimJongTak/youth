import { useState } from "react";
import { useCohorts } from "../../context/CohortContext";
import { useSchedule } from "../../context/ScheduleContext";
import { shiftDateKey, isDateInRange, parseDateKey, toDateKey, WEEKDAY_LABELS } from "../../lib/calendar";
import { formatEventTime } from "../../lib/schedule";
import { cohortName, statusLabel, type Cohort, type CohortStatus } from "../../types/cohort";
import { EmptyState } from "../../components/common/EmptyState";
import { suggestStatus } from "../cohorts/period";
import type { Navigate } from "../navigation";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import { useAuditLog } from "../useAuditLog";
import styles from "./Dashboard.module.scss";

// 콘솔 첫 화면 — 지금 손봐야 할 일, 모집 현황, 다가오는 일정, 최근 수정
// 기록을 모아 보여주고 자주 하는 작업으로 바로 이동시켜준다.

const UPCOMING_COUNT = 6;

function dayLabel(key: string, todayKey: string): string {
	if (key === todayKey) return "오늘";
	if (key === shiftDateKey(todayKey, 1)) return "내일";
	const date = parseDateKey(key);
	return `${date.getMonth() + 1}/${date.getDate()} (${WEEKDAY_LABELS[date.getDay()]})`;
}

interface Todo {
	id: string;
	title: string;
	desc: string;
	actionLabel: string;
	action: () => void;
}

export function Dashboard({ onNavigate }: { onNavigate: Navigate }) {
	const { cohorts, loading: cohortsLoading, updateCohort } = useCohorts();
	const { events, loading: eventsLoading } = useSchedule();
	const { items: audit, loading: auditLoading } = useAuditLog(5);
	const { toast } = useFeedback();
	const [fixing, setFixing] = useState(false);

	if (cohortsLoading || eventsLoading) {
		return (
			<p className={ui.loading}>
				<i className="fas fa-spinner fa-spin" aria-hidden="true" />
				현황을 불러오는 중이에요
			</p>
		);
	}

	const todayKey = toDateKey(new Date());
	const cohortById = new Map(cohorts.map((c) => [c.id, c]));
	const countBy = (status: CohortStatus) => cohorts.filter((c) => c.status === status).length;
	// 삭제된 과정에 남아 있는 일정은 사이트에도 안 보이므로 뺀다.
	const visibleEvents = events.filter((e) => cohortById.has(e.cohortId));
	const todayCount = visibleEvents.filter((e) => isDateInRange(todayKey, e.startDate, e.endDate)).length;
	const upcoming = visibleEvents
		.filter((e) => e.endDate >= todayKey)
		.sort(
			(a, b) =>
				a.startDate.localeCompare(b.startDate) || (a.startTime ?? "").localeCompare(b.startTime ?? ""),
		)
		.slice(0, UPCOMING_COUNT);

	async function applyStatus(cohort: Cohort, status: CohortStatus) {
		setFixing(true);
		try {
			await updateCohort({ ...cohort, status });
			toast(`${cohortName(cohort)}: ${statusLabel[status]}으로 바꿨어요.`);
		} catch (error) {
			console.error(error);
			toast("저장하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
		} finally {
			setFixing(false);
		}
	}

	const todos: Todo[] = [];
	for (const cohort of cohorts) {
		const suggestion = suggestStatus(cohort, todayKey);
		if (suggestion) {
			todos.push({
				id: `status-${cohort.id}`,
				title: `${cohortName(cohort)}: ${suggestion.message}`,
				desc: `모집기간은 ${cohort.recruitPeriod}인데 사이트에는 '${statusLabel[cohort.status]}'으로 보여요.`,
				actionLabel: `${statusLabel[suggestion.status]}으로 변경`,
				action: () => applyStatus(cohort, suggestion.status),
			});
		} else if (cohort.status === "recruiting" && !events.some((e) => e.cohortId === cohort.id)) {
			todos.push({
				id: `schedule-${cohort.id}`,
				title: `${cohortName(cohort)}: 등록된 일정이 없어요`,
				desc: "모집 중인 과정이에요. 수업 일정을 등록하면 스케줄 탭에 보여요.",
				actionLabel: "일정 관리로 이동",
				action: () => onNavigate("schedule"),
			});
		}
	}
	if (cohorts.length > 0 && !cohorts.some((c) => c.featured)) {
		todos.push({
			id: "featured",
			title: "대표 과정이 정해지지 않았어요",
			desc: "사이트에서 가장 먼저 강조할 과정을 하나 골라주세요.",
			actionLabel: "과정 관리로 이동",
			action: () => onNavigate("cohorts"),
		});
	}

	return (
		<div className={styles.dashboard}>
			<div className={styles.stats}>
				<button type="button" onClick={() => onNavigate("cohorts")}>
					<span>모집중인 과정</span>
					<strong>{countBy("recruiting")}</strong>
				</button>
				<button type="button" onClick={() => onNavigate("cohorts")}>
					<span>모집예정 과정</span>
					<strong>{countBy("upcoming")}</strong>
				</button>
				<button type="button" onClick={() => onNavigate("schedule")}>
					<span>오늘 일정</span>
					<strong>{todayCount}</strong>
				</button>
			</div>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<h2>확인이 필요한 일{todos.length > 0 && ` ${todos.length}건`}</h2>
				</div>
				{todos.length === 0 ? (
					<p className={styles.allGood}>
						<i className="fas fa-check-circle" aria-hidden="true" />
						지금은 확인할 일이 없어요.
					</p>
				) : (
					<ul className={styles.todos}>
						{todos.map((todo) => (
							<li key={todo.id}>
								<i className="fas fa-exclamation-triangle" aria-hidden="true" />
								<div>
									<strong>{todo.title}</strong>
									<p>{todo.desc}</p>
								</div>
								<button
									type="button"
									className={`${ui.btn} ${ui.small}`}
									disabled={fixing}
									onClick={todo.action}
								>
									{todo.actionLabel}
								</button>
							</li>
						))}
					</ul>
				)}
			</section>

			<section>
				<h2 className={styles.heading}>바로 하기</h2>
				<div className={styles.quick}>
					<button type="button" onClick={() => onNavigate("schedule", "new")}>
						<i className="fas fa-calendar-day" aria-hidden="true" />
						일정 추가
					</button>
					<button type="button" onClick={() => onNavigate("cohorts", "new")}>
						<i className="fas fa-graduation-cap" aria-hidden="true" />
						과정 추가
					</button>
					<button type="button" onClick={() => onNavigate("content", "hero")}>
						<i className="fas fa-pen" aria-hidden="true" />첫 화면 문구 수정
					</button>
					<button type="button" onClick={() => onNavigate("content", "contact")}>
						<i className="fas fa-link" aria-hidden="true" />
						문의처·링크 수정
					</button>
				</div>
			</section>

			<div className={styles.columns}>
				<section className={ui.panel}>
					<div className={ui.panelHead}>
						<h2>다가오는 일정</h2>
						<button
							type="button"
							className={`${ui.btn} ${ui.small}`}
							onClick={() => onNavigate("schedule")}
						>
							전체 보기
						</button>
					</div>
					{upcoming.length === 0 ? (
						<EmptyState message="예정된 일정이 없어요." />
					) : (
						<ul className={styles.rows}>
							{upcoming.map((event) => (
								<li key={event.id}>
									<span className={styles.when}>
										{event.startDate < todayKey ? "진행 중" : dayLabel(event.startDate, todayKey)}
									</span>
									<span className={styles.what}>
										<strong>{event.title}</strong>
										<small>
											{[formatEventTime(event), cohortName(cohortById.get(event.cohortId)!), event.location]
												.filter(Boolean)
												.join(" · ")}
										</small>
									</span>
								</li>
							))}
						</ul>
					)}
				</section>

				<section className={ui.panel}>
					<div className={ui.panelHead}>
						<h2>최근 문구 수정</h2>
						<button
							type="button"
							className={`${ui.btn} ${ui.small}`}
							onClick={() => onNavigate("content")}
						>
							문구 수정하기
						</button>
					</div>
					{audit.length === 0 ? (
						!auditLoading && <EmptyState icon="book-open" message="수정 기록이 없어요." />
					) : (
						<ul className={styles.rows}>
							{audit.map((item) => (
								<li key={item.id}>
									<span className={styles.what}>
										<strong>{item.what}</strong>
										<small>
											{item.who} · {item.when}
										</small>
									</span>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>
		</div>
	);
}
