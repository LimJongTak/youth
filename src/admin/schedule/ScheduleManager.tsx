import { useMemo, useState } from "react";
import { useCohorts } from "../../context/CohortContext";
import { cohortName, compareCohortsNewestFirst } from "../../types/cohort";
import { useSchedule } from "../../context/ScheduleContext";
import { isDateInRange, parseDateKey, toDateKey, WEEKDAY_LABELS } from "../../lib/calendar";
import { findEventSeries, getDayEvents } from "../../lib/schedule";
import { exportScheduleToExcel } from "../../lib/scheduleExcel";
import type { ScheduleEvent } from "../../types/schedule";
import { EmptyState } from "../../components/common/EmptyState";
import { Modal } from "../ui/Modal";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import { ExcelImportModal } from "./ExcelImportModal";
import { MonthCalendar } from "./MonthCalendar";
import { ScheduleEventForm, type SubmittedEvent } from "./ScheduleEventForm";
import styles from "./ScheduleManager.module.scss";

// 관리자 "일정 관리" 화면 — 과정별 일정을 달력/목록으로 조회하고, 개별
// 추가/수정/삭제는 물론 엑셀로 대량 등록·내보내기도 지원한다.

function formatDay(key: string): string {
	const date = parseDateKey(key);
	return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAY_LABELS[date.getDay()]})`;
}

function formatTime(event: ScheduleEvent): string {
	if (event.startDate !== event.endDate) {
		return `${event.startDate.slice(5).replace("-", ".")} ~ ${event.endDate.slice(5).replace("-", ".")}`;
	}
	if (event.startTime) return `${event.startTime}${event.endTime ? ` - ${event.endTime}` : ""}`;
	return "종일";
}

interface ScheduleManagerProps {
	/** "new"면 화면이 열리자마자 일정 추가 창을 띄운다. */
	intent?: string;
}

export function ScheduleManager({ intent }: ScheduleManagerProps) {
	const { cohorts, loading: cohortsLoading } = useCohorts();
	const { events, loading, addEvent, updateEvent, removeEvent, addMany, saveSeries } = useSchedule();
	const { toast, confirm } = useFeedback();
	const sortedCohorts = useMemo(() => cohorts.slice().sort(compareCohortsNewestFirst), [cohorts]);

	const todayKey = toDateKey(new Date());
	const [cohortId, setCohortId] = useState("");
	const activeCohort = cohorts.find((c) => c.id === cohortId) ?? sortedCohorts[0];
	const activeCohortId = activeCohort?.id ?? "";

	const [view, setView] = useState<"calendar" | "list">("calendar");
	const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
	const [selectedDate, setSelectedDate] = useState(todayKey);
	const [keyword, setKeyword] = useState("");
	const [showPast, setShowPast] = useState(false);

	const [editing, setEditing] = useState<ScheduleEvent | null>(null);
	const [addingDate, setAddingDate] = useState<string | null>(intent === "new" ? todayKey : null);
	const [formDirty, setFormDirty] = useState(false);
	const [saving, setSaving] = useState(false);
	const [excelOpen, setExcelOpen] = useState(false);
	// 수정 중인 일정과 같은 내용으로 묶인 일정 전체 — 폼 첫 렌더 때의 값만
	// 쓰이므로, 폼이 열려 있는 동안 다른 곳에서 바뀌어도 상관없다.
	const editingSeries = useMemo(() => (editing ? findEventSeries(editing, events) : []), [editing, events]);

	const cohortEvents = useMemo(
		() => events.filter((e) => e.cohortId === activeCohortId),
		[events, activeCohortId],
	);
	const selectedDateEvents = useMemo(
		() => getDayEvents(selectedDate, cohortEvents),
		[cohortEvents, selectedDate],
	);
	const listEvents = useMemo(() => {
		const query = keyword.trim().toLowerCase();
		return cohortEvents
			.filter((e) => showPast || e.endDate >= todayKey)
			.filter(
				(e) =>
					!query ||
					[e.title, e.location, e.instructor].filter(Boolean).join(" ").toLowerCase().includes(query),
			)
			.sort(
				(a, b) =>
					a.startDate.localeCompare(b.startDate) || (a.startTime ?? "").localeCompare(b.startTime ?? ""),
			);
	}, [cohortEvents, keyword, showPast, todayKey]);

	function selectDate(key: string) {
		setSelectedDate(key);
		const date = parseDateKey(key);
		setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
	}

	function changeMonth(delta: number) {
		setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));
	}

	function openForm(target: { event: ScheduleEvent } | { date: string }) {
		setFormDirty(false);
		setEditing("event" in target ? target.event : null);
		setAddingDate("date" in target ? target.date : null);
	}

	function closeForm() {
		setEditing(null);
		setAddingDate(null);
		setFormDirty(false);
	}

	async function requestCloseForm() {
		if (saving) return;
		if (
			formDirty &&
			!(await confirm({
				title: "입력한 내용을 버릴까요?",
				message: "저장하지 않은 일정 내용이 사라집니다.",
				confirmLabel: "버리고 닫기",
				cancelLabel: "계속 작성",
				danger: true,
			}))
		) {
			return;
		}
		closeForm();
	}

	async function handleDelete(event: ScheduleEvent) {
		const ok = await confirm({
			title: "일정을 삭제할까요?",
			message: `${formatDay(event.startDate)}${
				event.endDate !== event.startDate ? ` ~ ${formatDay(event.endDate)}` : ""
			}\n${event.title}\n\n삭제하면 되돌릴 수 없어요.`,
			confirmLabel: "일정 삭제",
			danger: true,
		});
		if (!ok) return;
		try {
			await removeEvent(event.id);
			toast("일정을 삭제했어요.");
		} catch (error) {
			console.error(error);
			toast("일정을 삭제하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
		}
	}

	async function handleFormSubmit(drafts: SubmittedEvent[], scope: "single" | "multi") {
		setSaving(true);
		try {
			if (editing && scope === "multi") {
				// 묶음 전체 수정 — 예전에 등록돼 groupId가 없던 묶음도 이번에
				// groupId를 부여해, 이후로는 내용이 달라져도 계속 묶여 있게 한다.
				const groupId = editing.groupId ?? crypto.randomUUID();
				const keptIds = new Set(drafts.map((d) => d.id).filter(Boolean));
				await saveSeries({
					updates: drafts
						.filter((d): d is SubmittedEvent & { id: string } => !!d.id)
						.map((d) => ({ ...d, groupId })),
					adds: drafts.filter((d) => !d.id).map(({ id: _id, ...d }) => ({ ...d, groupId })),
					removeIds: editingSeries.filter((e) => !keptIds.has(e.id)).map((e) => e.id),
				});
			} else if (editing) {
				// 다른 기수로 옮긴 일정은 원래 묶음에서 빼서, 남은 묶음을 "모두
				// 수정"할 때 다시 원래 기수로 끌려오지 않게 한다.
				const movedCohort = drafts[0].cohortId !== editing.cohortId;
				await updateEvent({
					...drafts[0],
					id: editing.id,
					groupId: movedCohort ? undefined : editing.groupId,
				});
			} else if (drafts.length === 1) {
				await addEvent(drafts[0]);
			} else {
				// 같은 내용 여러 날짜 등록 — 나중에 한 번에 수정할 수 있도록 묶음 ID 부여.
				const groupId = crypto.randomUUID();
				await addMany(drafts.map((d) => ({ ...d, groupId })));
			}
			// 저장한 과정·날짜로 이동해 결과를 바로 확인할 수 있게 한다.
			if (drafts[0]) {
				setCohortId(drafts[0].cohortId);
				selectDate(drafts[0].startDate);
			}
			toast(
				editing
					? "일정을 저장했어요."
					: drafts.length > 1
						? `일정 ${drafts.length}개를 추가했어요.`
						: "일정을 추가했어요.",
			);
			closeForm();
		} catch (error) {
			console.error(error);
			toast("일정을 저장하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
		} finally {
			setSaving(false);
		}
	}

	if (loading || cohortsLoading) {
		return (
			<p className={ui.loading}>
				<i className="fas fa-spinner fa-spin" aria-hidden="true" />
				일정을 불러오는 중이에요
			</p>
		);
	}

	const eventActions = (event: ScheduleEvent) => (
		<div className={ui.rowActions}>
			<button
				type="button"
				className={ui.iconBtn}
				title="수정"
				aria-label={`${event.title} 수정`}
				onClick={() => openForm({ event })}
			>
				<i className="fas fa-pen" />
			</button>
			<button
				type="button"
				className={`${ui.iconBtn} ${ui.danger}`}
				title="삭제"
				aria-label={`${event.title} 삭제`}
				onClick={() => handleDelete(event)}
			>
				<i className="fas fa-trash" />
			</button>
		</div>
	);

	return (
		<div>
			<div className={ui.toolbar}>
				<label className={styles.cohortPicker}>
					<span>과정</span>
					<select
						className={ui.input}
						value={activeCohortId}
						onChange={(e) => setCohortId(e.target.value)}
					>
						{sortedCohorts.map((c) => (
							<option key={c.id} value={c.id}>
								{cohortName(c)}
							</option>
						))}
					</select>
				</label>
				<div className={ui.segmented} role="group" aria-label="보기 방식">
					<button
						type="button"
						className={ui.segment}
						aria-pressed={view === "calendar"}
						onClick={() => setView("calendar")}
					>
						<i className="fas fa-calendar-alt" aria-hidden="true" />
						달력
					</button>
					<button
						type="button"
						className={ui.segment}
						aria-pressed={view === "list"}
						onClick={() => setView("list")}
					>
						<i className="fas fa-list" aria-hidden="true" />
						목록
					</button>
				</div>
				<span className={ui.spacer} />
				<button type="button" className={ui.btn} onClick={() => setExcelOpen(true)}>
					<i className="fas fa-file-excel" aria-hidden="true" />
					엑셀로 한 번에 등록
				</button>
				<button
					type="button"
					className={ui.btn}
					disabled={cohortEvents.length === 0}
					title="이 과정의 일정을 엑셀 파일로 저장"
					onClick={() => exportScheduleToExcel(cohortEvents, activeCohort ? cohortName(activeCohort) : "일정")}
				>
					<i className="fas fa-download" aria-hidden="true" />
					내려받기
				</button>
				<button
					type="button"
					className={`${ui.btn} ${ui.primary}`}
					disabled={!activeCohort}
					onClick={() => openForm({ date: view === "calendar" ? selectedDate : todayKey })}
				>
					<i className="fas fa-plus" aria-hidden="true" />
					일정 추가
				</button>
			</div>

			{view === "calendar" ? (
				<div className={styles.split}>
					<section className={ui.panel}>
						<div className={styles.calendarHead}>
							<button
								type="button"
								className={ui.iconBtn}
								aria-label="이전 달"
								onClick={() => changeMonth(-1)}
							>
								<i className="fas fa-chevron-left" />
							</button>
							<h2 aria-live="polite">
								{month.getFullYear()}년 {month.getMonth() + 1}월
							</h2>
							<button
								type="button"
								className={ui.iconBtn}
								aria-label="다음 달"
								onClick={() => changeMonth(1)}
							>
								<i className="fas fa-chevron-right" />
							</button>
							<button
								type="button"
								className={`${ui.btn} ${ui.small}`}
								onClick={() => selectDate(todayKey)}
							>
								오늘
							</button>
						</div>
						<MonthCalendar
							month={month}
							events={cohortEvents}
							todayKey={todayKey}
							selectedDate={selectedDate}
							onSelect={setSelectedDate}
						/>
					</section>

					<section className={`${ui.panel} ${styles.dayPanel}`}>
						<div className={ui.panelHead}>
							<div>
								<h3>{formatDay(selectedDate)}</h3>
								<p>
									{selectedDateEvents.length > 0
										? `일정 ${selectedDateEvents.length}개`
										: "등록된 일정이 없어요"}
								</p>
							</div>
							<button
								type="button"
								className={`${ui.btn} ${ui.small}`}
								disabled={!activeCohort}
								onClick={() => openForm({ date: selectedDate })}
							>
								<i className="fas fa-plus" aria-hidden="true" />이 날에 추가
							</button>
						</div>
						{selectedDateEvents.length === 0 ? (
							<EmptyState message="달력에서 다른 날짜를 누르거나 새 일정을 추가해보세요." />
						) : (
							<ul className={styles.eventList}>
								{selectedDateEvents.map((event) => (
									<li key={event.id}>
										<span
											className={styles.eventColor}
											style={{ background: event.color || undefined }}
										/>
										<div className={styles.eventMain}>
											<span>{formatTime(event)}</span>
											<strong>{event.title}</strong>
											{(event.location || event.instructor) && (
												<span>{[event.location, event.instructor].filter(Boolean).join(" · ")}</span>
											)}
											{event.memo && <span>{event.memo}</span>}
										</div>
										{eventActions(event)}
									</li>
								))}
							</ul>
						)}
					</section>
				</div>
			) : (
				<>
					<div className={ui.toolbar}>
						<label className={ui.search}>
							<i className="fas fa-search" aria-hidden="true" />
							<input
								type="search"
								aria-label="일정 검색"
								placeholder="제목, 장소, 강사 검색"
								value={keyword}
								onChange={(e) => setKeyword(e.target.value)}
							/>
						</label>
						<label className={styles.pastToggle}>
							<input
								type="checkbox"
								checked={showPast}
								onChange={(e) => setShowPast(e.target.checked)}
							/>
							지난 일정도 보기
						</label>
					</div>
					<div className={ui.tableWrap}>
						{listEvents.length === 0 ? (
							<EmptyState
								message={
									cohortEvents.length === 0
										? "이 과정에 등록된 일정이 없어요."
										: "조건에 맞는 일정이 없어요. '지난 일정도 보기'를 켜보세요."
								}
							/>
						) : (
							<table className={ui.table}>
								<thead>
									<tr>
										<th>날짜</th>
										<th>시간</th>
										<th>일정</th>
										<th>장소</th>
										<th>강사</th>
										<th aria-label="작업" />
									</tr>
								</thead>
								<tbody>
									{listEvents.map((event) => (
										<tr key={event.id}>
											<td>
												{event.startDate.slice(0, 4)}년 {formatDay(event.startDate)}
											</td>
											<td data-label="시간">{formatTime(event)}</td>
											<td data-label="일정">
												<strong>{event.title}</strong>
												{isDateInRange(todayKey, event.startDate, event.endDate) && (
													<span className={`${ui.badge} ${ui.badgeGreen} ${styles.todayBadge}`}>오늘</span>
												)}
											</td>
											<td data-label="장소">{event.location || "-"}</td>
											<td data-label="강사">{event.instructor || "-"}</td>
											<td>{eventActions(event)}</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</div>
				</>
			)}

			{(editing || addingDate) && activeCohort && (
				<Modal title={editing ? "일정 수정" : "일정 추가"} onClose={requestCloseForm}>
					{/* 입력이 하나라도 바뀌면 닫기 전에 확인하도록, 버블링된 change를 받는다. */}
					<div onChange={() => setFormDirty(true)}>
						<ScheduleEventForm
							cohortId={activeCohortId}
							initial={editing}
							series={editingSeries}
							defaultDate={addingDate ?? undefined}
							saving={saving}
							onSubmit={handleFormSubmit}
							onCancel={requestCloseForm}
						/>
					</div>
				</Modal>
			)}

			{excelOpen && activeCohort && (
				<ExcelImportModal
					cohort={activeCohort}
					existing={cohortEvents}
					onImport={async (drafts) => {
						await addMany(drafts);
						const first = drafts.map((d) => d.startDate).sort()[0];
						if (first) selectDate(first);
						toast(`일정 ${drafts.length}개를 등록했어요.`);
						setExcelOpen(false);
					}}
					onClose={() => setExcelOpen(false)}
				/>
			)}
		</div>
	);
}
