import { useState } from "react";
import { useCohorts } from "../../context/CohortContext";
import { useSchedule } from "../../context/ScheduleContext";
import {
	cohortName,
	compareCohortsNewestFirst,
	statusLabel,
	type Cohort,
	type CohortStatus,
} from "../../types/cohort";
import { EmptyState } from "../../components/common/EmptyState";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import { CohortForm } from "./CohortForm";
import { suggestStatus } from "./period";
import styles from "./CohortManager.module.scss";

// 관리자 "과정 관리" 화면 — 과정 목록(표)과 추가/수정 폼을 오간다.

const STATUS_KEYS: CohortStatus[] = ["recruiting", "upcoming", "closed"];

type FormState =
	| { mode: "create"; template: Omit<Cohort, "id"> | null }
	| { mode: "edit"; cohort: Cohort };

interface CohortManagerProps {
	/** "new"면 추가 폼을, 과정 id면 그 과정의 수정 폼을 바로 연다. */
	intent?: string;
}

export function CohortManager({ intent }: CohortManagerProps) {
	const {
		cohorts,
		loading,
		addCohort,
		updateCohort,
		removeCohort,
		setFeatured,
		setScheduleDefault,
	} = useCohorts();
	const { events } = useSchedule();
	const { toast, confirm, confirmLeave } = useFeedback();

	const [form, setForm] = useState<FormState | null>(() => {
		if (intent === "new") return { mode: "create", template: null };
		const target = cohorts.find((c) => c.id === intent);
		return target ? { mode: "edit", cohort: target } : null;
	});
	const [filter, setFilter] = useState<CohortStatus | "all">("all");
	const [keyword, setKeyword] = useState("");
	const [busyId, setBusyId] = useState<string | null>(null);

	function openForm(next: FormState | null) {
		setForm(next);
		window.scrollTo({ top: 0, behavior: "instant" });
	}

	async function handleSubmit(cohort: Cohort) {
		const before = form?.mode === "edit" ? form.cohort : null;
		if (before) await updateCohort(cohort);
		else await addCohort(cohort);
		// 대표 과정·스케줄 첫 화면은 항상 하나만 — 새로 켰다면 다른 과정은 끈다.
		if (cohort.featured && !before?.featured) await setFeatured(cohort.id);
		if (cohort.scheduleDefault && !before?.scheduleDefault) await setScheduleDefault(cohort.id);
		toast(before ? "변경사항을 저장했어요." : `새 과정을 추가했어요: ${cohortName(cohort)}`);
		openForm(null);
	}

	/** 목록에서 바로 하는 작업 공통 처리 — 진행 중 중복 클릭 방지 + 결과 알림. */
	async function run(id: string, action: () => Promise<void>, done: string) {
		setBusyId(id);
		try {
			await action();
			toast(done);
		} catch (error) {
			console.error(error);
			toast("저장하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
		} finally {
			setBusyId(null);
		}
	}

	function changeStatus(cohort: Cohort, status: CohortStatus) {
		return run(
			cohort.id,
			() => updateCohort({ ...cohort, status }),
			`${cohortName(cohort)}: ${statusLabel[status]}으로 바꿨어요.`,
		);
	}

	async function handleDelete(cohort: Cohort) {
		const eventCount = events.filter((e) => e.cohortId === cohort.id).length;
		const ok = await confirm({
			title: "과정을 삭제할까요?",
			message:
				`${cohortName(cohort)}\n\n공개 사이트에서 바로 사라지고 되돌릴 수 없어요. 모집이 끝난 과정이라면 삭제하지 않고 '모집마감'으로 바꿀 수도 있어요.` +
				(eventCount > 0
					? `\n\n이 과정에 등록된 일정 ${eventCount}개는 함께 삭제되지 않지만 더 이상 화면에 보이지 않아요.`
					: ""),
			confirmLabel: "과정 삭제",
			danger: true,
		});
		if (ok) await run(cohort.id, () => removeCohort(cohort.id), "과정을 삭제했어요.");
	}

	function duplicate(cohort: Cohort) {
		const { id: _id, generation: _generation, ...rest } = cohort;
		openForm({
			mode: "create",
			template: {
				...rest,
				name: `${cohortName(cohort)} (복사본)`,
				status: "upcoming",
				featured: false,
				scheduleDefault: false,
			},
		});
	}

	if (loading) {
		return (
			<p className={ui.loading}>
				<i className="fas fa-spinner fa-spin" aria-hidden="true" />
				과정을 불러오는 중이에요
			</p>
		);
	}

	if (form) {
		return (
			<>
				<div className={ui.toolbar}>
					<button
						type="button"
						className={ui.btn}
						onClick={async () => {
							if (await confirmLeave()) openForm(null);
						}}
					>
						<i className="fas fa-arrow-left" aria-hidden="true" />
						과정 목록
					</button>
					<h2 className={styles.formTitle}>
						{form.mode === "edit" ? `${cohortName(form.cohort)} 수정` : "새 과정 추가"}
					</h2>
				</div>
				<CohortForm
					initial={form.mode === "edit" ? form.cohort : form.template}
					editingId={form.mode === "edit" ? form.cohort.id : undefined}
					onSubmit={handleSubmit}
					onCancel={async () => {
						if (await confirmLeave()) openForm(null);
					}}
				/>
			</>
		);
	}

	const query = keyword.trim().toLowerCase();
	const visible = cohorts
		.filter((c) => filter === "all" || c.status === filter)
		.filter((c) => !query || `${cohortName(c)} ${c.location}`.toLowerCase().includes(query))
		.sort(compareCohortsNewestFirst);

	return (
		<>
			<div className={ui.toolbar}>
				<div className={ui.segmented} role="group" aria-label="모집 상태로 거르기">
					{(["all", ...STATUS_KEYS] as const).map((key) => (
						<button
							key={key}
							type="button"
							className={ui.segment}
							aria-pressed={filter === key}
							onClick={() => setFilter(key)}
						>
							{key === "all" ? "전체" : statusLabel[key]}
							<span>
								{key === "all" ? cohorts.length : cohorts.filter((c) => c.status === key).length}
							</span>
						</button>
					))}
				</div>
				<label className={ui.search}>
					<i className="fas fa-search" aria-hidden="true" />
					<input
						type="search"
						aria-label="과정 검색"
						placeholder="과정명, 장소 검색"
						value={keyword}
						onChange={(e) => setKeyword(e.target.value)}
					/>
				</label>
				<span className={ui.spacer} />
				<button
					type="button"
					className={`${ui.btn} ${ui.primary}`}
					onClick={() => openForm({ mode: "create", template: null })}
				>
					<i className="fas fa-plus" aria-hidden="true" />
					과정 추가
				</button>
			</div>

			<div className={ui.tableWrap}>
				{visible.length === 0 ? (
					<EmptyState
						message={
							cohorts.length === 0
								? "등록된 과정이 없어요. '과정 추가'를 눌러 시작해보세요."
								: "조건에 맞는 과정이 없어요."
						}
					/>
				) : (
					<table className={ui.table}>
						<thead>
							<tr>
								<th>과정</th>
								<th>모집 상태</th>
								<th>모집기간</th>
								<th>교육기간</th>
								<th>사이트 노출</th>
								<th aria-label="작업" />
							</tr>
						</thead>
						<tbody>
							{visible.map((cohort) => {
								const suggestion = suggestStatus(cohort);
								const busy = busyId === cohort.id;
								return (
									<tr key={cohort.id}>
										<td>
											<button
												type="button"
												className={styles.name}
												onClick={() => openForm({ mode: "edit", cohort })}
											>
												{cohortName(cohort)}
											</button>
											<span className={styles.sub}>{cohort.capacity}</span>
										</td>
										<td data-label="모집 상태">
											<select
												className={`${styles.status} ${styles[cohort.status]}`}
												aria-label={`${cohortName(cohort)} 모집 상태`}
												value={cohort.status}
												disabled={busy}
												onChange={(e) => changeStatus(cohort, e.target.value as CohortStatus)}
											>
												{STATUS_KEYS.map((key) => (
													<option key={key} value={key}>
														{statusLabel[key]}
													</option>
												))}
											</select>
											{suggestion && (
												<span className={styles.suggestion}>
													<i className="fas fa-exclamation-triangle" aria-hidden="true" />
													{suggestion.message}
												</span>
											)}
										</td>
										<td data-label="모집기간">{cohort.recruitPeriod}</td>
										<td data-label="교육기간">{cohort.eduPeriod}</td>
										<td data-label="사이트 노출">
											<span className={styles.exposure}>
												<ExposureToggle
													icon="fa-star"
													label="대표 과정"
													active={cohort.featured}
													disabled={busy}
													onClick={() =>
														run(
															cohort.id,
															() => setFeatured(cohort.id),
															`대표 과정을 바꿨어요: ${cohortName(cohort)}`,
														)
													}
												/>
												<ExposureToggle
													icon="fa-calendar-check"
													label="스케줄 첫 화면"
													active={cohort.scheduleDefault ?? false}
													disabled={busy}
													onClick={() =>
														run(
															cohort.id,
															() => setScheduleDefault(cohort.id),
															`스케줄 탭에서 "${cohortName(cohort)}" 일정을 먼저 보여줘요.`,
														)
													}
												/>
											</span>
										</td>
										<td>
											<div className={ui.rowActions}>
												<button
													type="button"
													className={`${ui.btn} ${ui.small}`}
													onClick={() => openForm({ mode: "edit", cohort })}
												>
													수정
												</button>
												<button
													type="button"
													className={ui.iconBtn}
													title="복사해서 새 과정 만들기"
													aria-label={`${cohortName(cohort)} 복사해서 새 과정 만들기`}
													onClick={() => duplicate(cohort)}
												>
													<i className="fas fa-copy" />
												</button>
												<button
													type="button"
													className={`${ui.iconBtn} ${ui.danger}`}
													title="삭제"
													aria-label={`${cohortName(cohort)} 삭제`}
													disabled={busy}
													onClick={() => handleDelete(cohort)}
												>
													<i className="fas fa-trash" />
												</button>
											</div>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				)}
			</div>
			<p className={styles.footnote}>
				'대표 과정'은 사이트에서 가장 먼저 강조되고, '스케줄 첫 화면'은 스케줄 탭을 열었을 때 처음
				보이는 과정이에요. 각각 한 과정만 지정할 수 있어요.
			</p>
		</>
	);
}

interface ExposureToggleProps {
	icon: string;
	label: string;
	active: boolean;
	disabled: boolean;
	onClick: () => void;
}

function ExposureToggle({ icon, label, active, disabled, onClick }: ExposureToggleProps) {
	if (active) {
		return (
			<span className={`${ui.badge} ${ui.badgeAccent}`}>
				<i className={`fas ${icon}`} aria-hidden="true" />
				{label}
			</span>
		);
	}
	return (
		<button
			type="button"
			className={styles.assign}
			disabled={disabled}
			title={`이 과정을 ${label}으로 지정`}
			onClick={onClick}
		>
			{label} 지정
		</button>
	);
}
