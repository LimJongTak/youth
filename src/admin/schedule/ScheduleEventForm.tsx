import { useMemo, useState, type FormEvent } from "react";
import { useCohorts } from "../../context/CohortContext";
import { cohortName, compareCohortsNewestFirst } from "../../types/cohort";
import type { ScheduleEvent, ScheduleEventDraft } from "../../types/schedule";
import { DEFAULT_DOT_COLOR } from "../../lib/schedule";
import ui from "../ui/ui.module.scss";
import formStyles from "./ScheduleEventForm.module.scss";
import { TimeSelect } from "./TimeSelect";

// 자주 쓰는 색 — 색상 코드를 몰라도 눌러서 고를 수 있게 한다.
const COLOR_PRESETS = [
	{ value: DEFAULT_DOT_COLOR, label: "카라멜" },
	{ value: "#e5a03a", label: "노랑" },
	{ value: "#3f9d63", label: "초록" },
	{ value: "#3b82f6", label: "파랑" },
	{ value: "#8b5cf6", label: "보라" },
	{ value: "#ed5151", label: "빨강" },
];

interface ScheduleEventFormProps {
	cohortId: string;
	initial: ScheduleEvent | null;
	/** 캘린더의 날짜를 클릭해서 추가할 때 그 날짜로 미리 채워줌. */
	defaultDate?: string;
	/** 수정 시, initial과 "같은 내용 여러 날짜"로 묶인 일정 전체(initial
	 * 포함). 2개 이상이면 묶음 전체를 한 번에 수정하는 옵션을 보여준다. */
	series?: ScheduleEvent[];
	/** 항상 배열로 전달됨 — 하루/기간 일정이면 원소 1개, 같은 내용 여러
	 * 날짜면 여러 개. 묶음 수정 시 기존 날짜는 id가 채워져 있고, 새로
	 * 추가한 날짜는 id가 없다. scope는 수정 범위(이 일정만/묶음 전체). */
	onSubmit: (events: SubmittedEvent[], scope: "single" | "multi") => void;
	saving: boolean;
	onCancel: () => void;
}

export type SubmittedEvent = ScheduleEventDraft & { id?: string };

type CommonFields = Omit<ScheduleEventDraft, "startDate" | "endDate" | "startTime" | "endTime">;

interface MultiRow {
	/** 묶음 수정 시 기존 일정의 문서 ID — 새로 추가한 날짜는 없음. */
	id?: string;
	date: string;
	startTime: string;
	endTime: string;
}

/** 시작시간을 바꿨을 때 종료시간이 그보다 같거나 앞서면 비워서 다시 고르게 한다. */
function keepEndAfter(start: string, end: string) {
	return start && end && end <= start ? "" : end;
}

function emptyCommon(cohortId: string): CommonFields {
	return {
		cohortId,
		title: "",
		location: "",
		instructor: "",
		memo: "",
		color: DEFAULT_DOT_COLOR,
		displayStyle: "dot",
	};
}

export function ScheduleEventForm({
	cohortId,
	initial,
	defaultDate,
	series,
	saving,
	onSubmit,
	onCancel,
}: ScheduleEventFormProps) {
	// 새로 추가할 때는 항상, 수정할 때는 같은 내용으로 묶인 일정이 여러
	// 개일 때만 "여러 날짜" 모드를 고를 수 있다.
	const hasSeries = !!initial && !!series && series.length > 1;
	const { cohorts } = useCohorts();
	const sortedCohorts = useMemo(
		() => cohorts.slice().sort(compareCohortsNewestFirst),
		[cohorts],
	);
	const [mode, setMode] = useState<"single" | "multi">("single");
	const [common, setCommon] = useState<CommonFields>(
		initial
			? {
					cohortId,
					title: initial.title,
					location: initial.location ?? "",
					instructor: initial.instructor ?? "",
					memo: initial.memo ?? "",
					color: initial.color ?? DEFAULT_DOT_COLOR,
					displayStyle: initial.displayStyle ?? "dot",
				}
			: emptyCommon(cohortId),
	);
	const [startDate, setStartDate] = useState(initial?.startDate ?? defaultDate ?? "");
	const [endDate, setEndDate] = useState(initial?.endDate ?? defaultDate ?? "");
	const [startTime, setStartTime] = useState(initial?.startTime ?? "");
	const [endTime, setEndTime] = useState(initial?.endTime ?? "");
	// 날짜마다 각자 시간을 가짐 — 수업이 매번 정확히 같은 시간에 반복되는
	// 경우는 드물어서, 모든 날짜에 시간 하나만 공유하는 걸로는 부족하다.
	const [multiRows, setMultiRows] = useState<MultiRow[]>(() =>
		hasSeries
			? series.map((e) => ({ id: e.id, date: e.startDate, startTime: e.startTime ?? "", endTime: e.endTime ?? "" }))
			: [{ date: defaultDate ?? "", startTime: "", endTime: "" }],
	);

	function updateMultiRow(index: number, patch: Partial<MultiRow>) {
		setMultiRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
	}
	function addMultiRow() {
		setMultiRows((prev) => [...prev, { date: "", startTime: "", endTime: "" }]);
	}
	function removeMultiRow(index: number) {
		setMultiRows((prev) => prev.filter((_, i) => i !== index));
	}

	const validMultiRows = multiRows.filter((row) => row.date);

	function handleSubmit(event: FormEvent) {
		event.preventDefault();
		if (mode === "multi") {
			if (validMultiRows.length === 0) return;
			// 여러 날짜 등록은 날짜마다 별개의 하루짜리 일정이라 "막대"가
			// 의미 없으므로(이어지는 기간이 아님) 항상 점으로 표시한다.
			onSubmit(
				validMultiRows.map((row) => ({
					...common,
					id: row.id,
					displayStyle: "dot",
					startDate: row.date,
					endDate: row.date,
					startTime: row.startTime || undefined,
					endTime: row.endTime || undefined,
				})),
				"multi",
			);
			return;
		}
		const resolvedEndDate = endDate || startDate;
		onSubmit([
			{
				...common,
				// 기간이 아닌 하루짜리 일정은 막대로 표시할 게 없으므로 항상
				// 점으로 저장 — 폼에서 기간이었다가 종료일을 지워 하루짜리로
				// 바뀐 경우까지 포함.
				displayStyle: resolvedEndDate !== startDate ? common.displayStyle : "dot",
				startDate,
				endDate: resolvedEndDate,
				startTime: startTime || undefined,
				endTime: endTime || undefined,
			},
		], "single");
	}

	return (
		<form className={ui.grid} onSubmit={handleSubmit}>
			{(!initial || hasSeries) && (
				<div className={`${ui.field} ${ui.wide}`}>
					<div className={ui.segmented} role="group">
						<button
							type="button"
							aria-pressed={mode === "single"}
							className={ui.segment}
							onClick={() => setMode("single")}
						>
							{initial ? "이 일정만 수정" : "하루 또는 기간"}
						</button>
						<button
							type="button"
							aria-pressed={mode === "multi"}
							className={ui.segment}
							onClick={() => setMode("multi")}
						>
							{initial ? `같은 일정 ${series!.length}개 모두 수정` : "같은 일정을 여러 날짜에"}
						</button>
					</div>
					{initial && mode === "multi" && (
						<p className={ui.hint}>
							아래 날짜 목록에서 날짜를 추가하거나 빼면, 저장할 때 해당 일정이 함께 추가·삭제돼요.
						</p>
					)}
				</div>
			)}

			<div className={ui.field}>
				<label htmlFor="ev-cohort">과정</label>
				<select
					id="ev-cohort"
					value={common.cohortId}
					onChange={(e) => setCommon((c) => ({ ...c, cohortId: e.target.value }))}
				>
					{sortedCohorts.map((c) => (
						<option key={c.id} value={c.id}>
							{cohortName(c)}
						</option>
					))}
				</select>
			</div>

			<div className={ui.field}>
				<label htmlFor="ev-title">
					제목 <span className={ui.required}>*</span>
				</label>
				<input
					id="ev-title"
					type="text"
					required
					placeholder="예: AI와 코딩, 수료식"
					value={common.title}
					onChange={(e) => setCommon((c) => ({ ...c, title: e.target.value }))}
				/>
			</div>

			{mode === "single" ? (
				<>
					<div className={ui.field}>
						<label htmlFor="ev-start-date">
							시작일 <span className={ui.required}>*</span>
						</label>
						<input
							id="ev-start-date"
							type="date"
							required
							value={startDate}
							onChange={(e) => {
								const next = e.target.value;
								setStartDate(next);
								setEndDate((prev) => (prev && prev >= next ? prev : next));
							}}
						/>
					</div>

					<div className={ui.field}>
						<label htmlFor="ev-end-date">
							종료일 <span className={ui.optional}>(하루면 그대로 두세요)</span>
						</label>
						<input
							id="ev-end-date"
							type="date"
							min={startDate || undefined}
							value={endDate}
							onChange={(e) => setEndDate(e.target.value)}
						/>
					</div>

					{endDate && endDate !== startDate && (
						<div className={`${ui.field} ${ui.wide}`}>
							<span>사이트 달력 표시 방식</span>
							<div className={ui.segmented} role="group">
								<button
									type="button"
									aria-pressed={common.displayStyle !== "bar"}
									className={ui.segment}
									onClick={() => setCommon((c) => ({ ...c, displayStyle: "dot" }))}
								>
									날마다 점으로
								</button>
								<button
									type="button"
									aria-pressed={common.displayStyle === "bar"}
									className={ui.segment}
									onClick={() => setCommon((c) => ({ ...c, displayStyle: "bar" }))}
								>
									이어진 막대로
								</button>
							</div>
						</div>
					)}

					<div className={ui.field}>
						<label htmlFor="ev-start-time">
							시작시간 <span className={ui.optional}>(종일 일정이면 비워두세요)</span>
						</label>
						<TimeSelect
							id="ev-start-time"
							value={startTime}
							onChange={(next) => {
								setStartTime(next);
								setEndTime((prev) => keepEndAfter(next, prev));
							}}
						/>
					</div>

					<div className={ui.field}>
						<label htmlFor="ev-end-time">종료시간</label>
						<TimeSelect id="ev-end-time" value={endTime} after={startTime} onChange={setEndTime} />
					</div>
				</>
			) : (
				<div className={`${ui.field} ${ui.wide}`}>
					<label>
						날짜·시간 목록{" "}
						<span className={ui.optional}>(같은 제목·장소로 등록하되, 날짜마다 시간은 다르게 지정할 수 있어요)</span>
					</label>
					<div className={formStyles.dateList}>
						{multiRows.map((row, index) => (
							<div className={formStyles.dateRow} key={row.id ?? index}>
								<input
									type="date"
									required
									value={row.date}
									onChange={(e) => updateMultiRow(index, { date: e.target.value })}
								/>
								<TimeSelect
									className={formStyles.timeInput}
									ariaLabel="시작시간"
									value={row.startTime}
									onChange={(next) =>
										updateMultiRow(index, { startTime: next, endTime: keepEndAfter(next, row.endTime) })
									}
								/>
								<span className={formStyles.timeSep}>~</span>
								<TimeSelect
									className={formStyles.timeInput}
									ariaLabel="종료시간"
									value={row.endTime}
									after={row.startTime}
									onChange={(next) => updateMultiRow(index, { endTime: next })}
								/>
								{multiRows.length > 1 && (
									<button
										type="button"
										className={`${ui.iconBtn} ${ui.danger}`}
										onClick={() => removeMultiRow(index)}
										aria-label="이 날짜 삭제"
									>
										<i className="fas fa-times" />
									</button>
								)}
							</div>
						))}
					</div>
					<button type="button" className={`${ui.btn} ${ui.small} ${formStyles.addDateBtn}`} onClick={addMultiRow}>
						<i className="fas fa-plus" />
						날짜 추가
					</button>
				</div>
			)}

			<div className={ui.field}>
				<label htmlFor="ev-location">
					장소 <span className={ui.optional}>(선택)</span>
				</label>
				<input
					id="ev-location"
					type="text"
					placeholder="예: 광양 커뮤니티센터"
					value={common.location ?? ""}
					onChange={(e) => setCommon((c) => ({ ...c, location: e.target.value }))}
				/>
			</div>

			<div className={ui.field}>
				<label htmlFor="ev-instructor">
					교수/강사 <span className={ui.optional}>(선택)</span>
				</label>
				<input
					id="ev-instructor"
					type="text"
					placeholder="예: 홍길동 교수"
					value={common.instructor ?? ""}
					onChange={(e) => setCommon((c) => ({ ...c, instructor: e.target.value }))}
				/>
			</div>

			<div className={`${ui.field} ${ui.wide}`}>
				<label htmlFor="ev-color">달력에 표시할 색</label>
				<div className={formStyles.colorRow}>
					{COLOR_PRESETS.map((preset) => (
						<button
							key={preset.value}
							type="button"
							className={formStyles.swatch}
							style={{ background: preset.value }}
							title={preset.label}
							aria-label={preset.label}
							aria-pressed={(common.color || DEFAULT_DOT_COLOR).toLowerCase() === preset.value}
							onClick={() => setCommon((c) => ({ ...c, color: preset.value }))}
						/>
					))}
					<label className={formStyles.customColor}>
						<input
							id="ev-color"
							type="color"
							value={common.color || DEFAULT_DOT_COLOR}
							onChange={(e) => setCommon((c) => ({ ...c, color: e.target.value }))}
						/>
						다른 색
					</label>
				</div>
			</div>

			<div className={`${ui.field} ${ui.wide}`}>
				<label htmlFor="ev-memo">
					추가 안내 <span className={ui.optional}>(선택)</span>
				</label>
				<textarea
					id="ev-memo"
					placeholder="참고사항이 있다면 입력하세요."
					value={common.memo ?? ""}
					onChange={(e) => setCommon((c) => ({ ...c, memo: e.target.value }))}
				/>
			</div>

			<div className={`${ui.actions} ${formStyles.footer}`}>
				<button type="button" className={ui.btn} onClick={onCancel} disabled={saving}>
					취소
				</button>
				<button
					type="submit"
					className={`${ui.btn} ${ui.primary}`}
					disabled={saving || (mode === "multi" && validMultiRows.length === 0)}
				>
					{saving
						? "저장 중..."
						: initial
							? mode === "multi"
								? `${validMultiRows.length || ""}개 날짜 모두 저장`
								: "저장"
							: mode === "multi"
							? `${validMultiRows.length || ""}개 날짜에 추가`
							: "일정 추가"}
				</button>
			</div>
		</form>
	);
}
