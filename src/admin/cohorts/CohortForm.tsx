import { useState, type FormEvent } from "react";
import type { Cohort, CohortStatus } from "../../types/cohort";
import { cohortName, statusLabel } from "../../types/cohort";
import { Switch } from "../ui/Switch";
import { useFeedback, useUnsavedChanges } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import { CoverPicker } from "./CoverPicker";
import { PeriodField } from "./PeriodField";
import styles from "./CohortForm.module.scss";

// 과정 추가/수정 폼 — 관리자 "과정 관리" 화면에서 사용.

interface CohortFormProps {
	/** 수정할 과정, 또는 복사해서 새로 만들 때의 원본 값. */
	initial: Omit<Cohort, "id"> | null;
	/** 수정이면 기존 문서 ID, 새 과정이면 없음. */
	editingId?: string;
	onSubmit: (cohort: Cohort) => Promise<void>;
	onCancel: () => void;
}

const STATUS_HINT: Record<CohortStatus, string> = {
	upcoming: "아직 신청을 받지 않아요",
	recruiting: "지금 신청을 받고 있어요",
	closed: "신청이 끝났어요",
};

function emptyDraft(): Omit<Cohort, "id"> {
	return {
		name: "",
		status: "upcoming",
		capacity: "",
		recruitPeriod: "",
		eduPeriod: "",
		eduHours: "",
		location: "",
		note: "",
		applyUrl: "",
		featured: false,
		scheduleDefault: false,
	};
}

export function CohortForm({ initial, editingId, onSubmit, onCancel }: CohortFormProps) {
	const { toast } = useFeedback();
	const [original] = useState<Omit<Cohort, "id">>(() =>
		initial ? { ...initial, name: cohortName(initial) } : emptyDraft(),
	);
	const [draft, setDraft] = useState(original);
	const [saving, setSaving] = useState(false);

	const dirty = (Object.keys({ ...original, ...draft }) as (keyof typeof draft)[]).some(
		(key) => original[key] !== draft[key],
	);
	useUnsavedChanges(dirty);

	function patch(next: Partial<typeof draft>) {
		setDraft((d) => ({ ...d, ...next }));
	}

	async function handleSubmit(event: FormEvent) {
		event.preventDefault();
		const id = editingId ?? `gen-${Date.now()}`;
		// Firestore는 undefined 필드를 저장하지 못하므로 빈 값은 키째 뺀다
		// (setDoc이 문서를 통째로 덮어써서, 빠진 키는 기존 값도 지워진다).
		const cohort = { ...draft, name: draft.name?.trim() ?? "", id } as Cohort;
		for (const key of Object.keys(cohort) as (keyof Cohort)[]) {
			if (cohort[key] === undefined) delete cohort[key];
		}
		if (!cohort.cardImage) delete cohort.cardImage;
		if (!cohort.detailImage) delete cohort.detailImage;

		setSaving(true);
		try {
			await onSubmit(cohort);
		} catch (error) {
			console.error(error);
			toast("과정을 저장하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
			setSaving(false);
		}
	}

	return (
		<form className={styles.form} onSubmit={handleSubmit}>
			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<h2>기본 정보</h2>
					<p>
						<span className={ui.required}>*</span> 표시는 꼭 입력해야 해요
					</p>
				</div>
				<div className={`${ui.panelBody} ${ui.grid}`}>
					<div className={ui.field}>
						<label htmlFor="name">
							과정명 <span className={ui.required}>*</span>
						</label>
						<input
							id="name"
							type="text"
							required
							placeholder="예: AI Growing 과정"
							value={draft.name ?? ""}
							onChange={(e) => patch({ name: e.target.value })}
						/>
					</div>
					<div className={ui.field}>
						<label htmlFor="capacity">
							모집인원 <span className={ui.required}>*</span>
						</label>
						<input
							id="capacity"
							type="text"
							required
							placeholder="예: 총 30명"
							value={draft.capacity}
							onChange={(e) => patch({ capacity: e.target.value })}
						/>
					</div>
					<fieldset className={`${styles.statusField} ${ui.wide}`}>
						<legend>모집 상태</legend>
						<div className={styles.statusOptions}>
							{(["upcoming", "recruiting", "closed"] as const).map((key) => (
								<label key={key} className={styles.statusOption}>
									<input
										type="radio"
										name="status"
										checked={draft.status === key}
										onChange={() => patch({ status: key })}
									/>
									<span>
										<strong>{statusLabel[key]}</strong>
										<small>{STATUS_HINT[key]}</small>
									</span>
								</label>
							))}
						</div>
					</fieldset>
				</div>
			</section>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<h2>기간과 장소</h2>
				</div>
				<div className={`${ui.panelBody} ${ui.grid}`}>
					<PeriodField
						id="recruitPeriod"
						label="모집기간"
						value={draft.recruitPeriod}
						onChange={(recruitPeriod) => patch({ recruitPeriod })}
					/>
					<PeriodField
						id="eduPeriod"
						label="교육기간"
						value={draft.eduPeriod}
						onChange={(eduPeriod) => patch({ eduPeriod })}
					/>
					<div className={`${ui.field} ${ui.wide}`}>
						<label htmlFor="eduHours">
							교육시간 <span className={ui.required}>*</span>
						</label>
						<input
							id="eduHours"
							type="text"
							required
							placeholder="예: 105~150시간 (트랙별 상이)"
							value={draft.eduHours}
							onChange={(e) => patch({ eduHours: e.target.value })}
						/>
					</div>
					<div className={`${ui.field} ${ui.wide}`}>
						<label htmlFor="location">
							교육장소 <span className={ui.required}>*</span>
						</label>
						<textarea
							id="location"
							required
							placeholder={"예: 광양 커뮤니티센터(공통과정)\n국립순천대학교(전문·몰입교과)"}
							value={draft.location}
							onChange={(e) => patch({ location: e.target.value })}
						/>
						<p className={ui.hint}>장소가 여러 곳이면 줄을 바꿔 적어주세요.</p>
					</div>
				</div>
			</section>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<h2>신청 안내</h2>
				</div>
				<div className={`${ui.panelBody} ${ui.stack}`}>
					<div className={ui.field}>
						<label htmlFor="applyUrl">
							신청 링크 <span className={ui.required}>*</span>
						</label>
						<div className={ui.inputWithButton}>
							<input
								id="applyUrl"
								type="url"
								required
								placeholder="https://docs.google.com/forms/..."
								value={draft.applyUrl}
								onChange={(e) => patch({ applyUrl: e.target.value })}
							/>
							{/^https?:\/\/./.test(draft.applyUrl) && (
								<a className={ui.btn} href={draft.applyUrl} target="_blank" rel="noopener noreferrer">
									<i className="fas fa-external-link-alt" aria-hidden="true" />
									열어보기
								</a>
							)}
						</div>
						<p className={ui.hint}>
							구글 폼 등 신청 페이지 주소를 https://부터 그대로 붙여넣어 주세요.
						</p>
					</div>
					<div className={ui.field}>
						<label htmlFor="note">
							추가 안내 <span className={ui.optional}>(선택)</span>
						</label>
						<textarea
							id="note"
							placeholder="예: 선착순 모집으로 인해 조기 마감될 수 있습니다."
							value={draft.note ?? ""}
							onChange={(e) => patch({ note: e.target.value })}
						/>
					</div>
				</div>
			</section>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<div>
						<h2>과정 이미지</h2>
						<p>올리지 않아도 기본 디자인이 자동으로 들어가요.</p>
					</div>
				</div>
				<div className={ui.panelBody}>
					<CoverPicker
						value={{
							name: draft.name,
							coverPreset: draft.coverPreset,
							cardImage: draft.cardImage,
							detailImage: draft.detailImage,
						}}
						onChange={patch}
					/>
				</div>
			</section>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<h2>사이트 노출</h2>
				</div>
				<div className={`${ui.panelBody} ${ui.grid}`}>
					<Switch
						label="대표 과정"
						hint="사이트에서 가장 먼저 강조해서 보여줘요. 한 과정만 지정돼요."
						checked={draft.featured}
						onChange={(featured) => patch({ featured })}
					/>
					<Switch
						label="스케줄 첫 화면"
						hint="방문자가 스케줄 탭을 열면 이 과정의 일정부터 보여줘요. 한 과정만 지정돼요."
						checked={draft.scheduleDefault ?? false}
						onChange={(scheduleDefault) => patch({ scheduleDefault })}
					/>
				</div>
			</section>

			<div className={styles.saveBar}>
				<p>{dirty ? "저장하지 않은 변경사항이 있어요" : "저장하면 공개 사이트에 바로 반영돼요"}</p>
				<button type="button" className={ui.btn} onClick={onCancel} disabled={saving}>
					취소
				</button>
				<button type="submit" className={`${ui.btn} ${ui.primary}`} disabled={saving}>
					{saving ? "저장 중..." : editingId ? "변경사항 저장" : "과정 추가"}
				</button>
			</div>
		</form>
	);
}
