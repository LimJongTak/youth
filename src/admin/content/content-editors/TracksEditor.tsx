import { useState } from "react";
import { useCohorts } from "../../../context/CohortContext";
import { useSiteContent } from "../../../context/SiteContentContext";
import { trackForCohort } from "../../../lib/curriculum";
import { cohortName } from "../../../types/cohort";
import type { Track } from "../../../types/siteContent";
import ui from "../../ui/ui.module.scss";
import { useSectionDraft } from "./useSectionDraft";
import { ItemCard, SaveBar, TextField } from "./Field";
import { RepeatableList } from "./RepeatableList";
import styles from "./shared.module.scss";

// 커리큘럼의 초급/중급/고급 트랙별 상세 내용(과목, 시간 등) 편집 폼.
// 트랙이 길어서 한 번에 하나씩만 펼쳐 보여준다.
const levelOptions: { value: Track["id"]; label: string; badgeClass: string }[] = [
	{ value: "basic", label: "초급", badgeClass: "lvBasic" },
	{ value: "mid", label: "중급", badgeClass: "lvMid" },
	{ value: "adv", label: "고급", badgeClass: "lvAdv" },
];

function emptyTrack(): Track {
	return {
		id: "basic",
		tabLabel: "새 트랙",
		badge: "",
		badgeClass: "lvBasic",
		title: "",
		subtitle: "",
		hours: [],
		total: "",
		courses: [],
	};
}

export function TracksEditor() {
	const { draft, setDraft, state } = useSectionDraft("tracks");
	const { content } = useSiteContent();
	const { cohorts } = useCohorts();
	const [selected, setSelected] = useState(0);
	// 되돌리기·삭제로 트랙 수가 줄어도 항상 있는 트랙을 가리키게 한다.
	const index = Math.min(selected, draft.length - 1);
	const track = draft[index];

	function updateTrack(patch: Partial<Track>) {
		setDraft(draft.map((t, i) => (i === index ? { ...t, ...patch } : t)));
	}

	const linkedCohorts = cohorts
		.filter((cohort) => track && trackForCohort({ ...content, tracks: draft }, cohort) === track)
		.map(cohortName);

	return (
		<>
			<div className={styles.items}>
				<div className={styles.trackTabs}>
					<div className={ui.segmented} role="group" aria-label="편집할 트랙">
						{draft.map((t, i) => (
							<button
								key={i}
								type="button"
								className={ui.segment}
								aria-pressed={i === index}
								onClick={() => setSelected(i)}
							>
								{t.tabLabel || `트랙 ${i + 1}`}
							</button>
						))}
					</div>
					<button
						type="button"
						className={`${ui.btn} ${ui.small}`}
						onClick={() => {
							setDraft([...draft, emptyTrack()]);
							setSelected(draft.length);
						}}
					>
						<i className="fas fa-plus" aria-hidden="true" />
						트랙 추가
					</button>
				</div>

				{track && (
					<ItemCard
						title={`${track.tabLabel || `트랙 ${index + 1}`} 트랙`}
						items={draft}
						index={index}
						onChange={(tracks, delta = 0) => {
							setDraft(tracks);
							setSelected(Math.max(0, index + delta));
						}}
					>
						<div className={ui.grid}>
							<label className={ui.field}>
								난이도
								<select
									value={track.id}
									onChange={(e) => {
										const opt = levelOptions.find((o) => o.value === e.target.value)!;
										updateTrack({ id: opt.value, badgeClass: opt.badgeClass });
									}}
								>
									{levelOptions.map((opt) => (
										<option key={opt.value} value={opt.value}>
											{opt.label}
										</option>
									))}
								</select>
							</label>
							<TextField
								label="탭에 보일 이름"
								placeholder="예: 초급"
								value={track.tabLabel}
								onChange={(tabLabel) => updateTrack({ tabLabel })}
							/>
						</div>
						<TextField
							label="연결할 과정명"
							placeholder="예: AI Beginner 과정"
							hint={`'과정 관리'의 과정명과 똑같이 적으면 그 과정 상세 화면에 이 커리큘럼이 보여요. ${
								linkedCohorts.length > 0
									? `현재 연결된 과정: ${linkedCohorts.join(", ")}`
									: "현재 연결된 과정이 없어요."
							}`}
							value={track.badge}
							onChange={(badge) => updateTrack({ badge })}
						/>
						<TextField
							label="트랙 제목"
							placeholder="예: AI와 코딩"
							value={track.title}
							onChange={(title) => updateTrack({ title })}
						/>
						<TextField
							label="한 줄 소개"
							placeholder="예: 비전공자도 부담 없이 시작하는 입문 트랙"
							value={track.subtitle}
							onChange={(subtitle) => updateTrack({ subtitle })}
						/>

						<h3 className={styles.subhead}>교육시간</h3>
						<TextField
							label="총 교육시간"
							placeholder="예: 105시간"
							value={track.total}
							onChange={(total) => updateTrack({ total })}
						/>
						<RepeatableList
							items={track.hours}
							onChange={(hours) => updateTrack({ hours })}
							fields={[
								{ key: "label", label: "구분", placeholder: "예: 교양" },
								{ key: "value", label: "시간", placeholder: "예: 30H" },
							]}
							inline
							emptyItem={() => ({ value: "", label: "" })}
							itemLabel={(item, i) => item.label || `시간 구분 ${i + 1}`}
							addLabel="시간 구분 추가"
						/>

						<h3 className={styles.subhead}>
							이 트랙의 과목
							<small>공통과정 과목은 자동으로 함께 표시되니 여기에 적지 않아도 돼요.</small>
						</h3>
						<RepeatableList
							items={track.courses ?? []}
							onChange={(courses) => updateTrack({ courses })}
							fields={[
								{ key: "name", label: "과목명", placeholder: "예: 심층강화학습" },
								{ key: "kind", label: "구분", placeholder: "예: 전문과정, 몰입과정" },
							]}
							inline
							emptyItem={() => ({ name: "", kind: "" })}
							itemLabel={(item, i) => item.name || `과목 ${i + 1}`}
							addLabel="과목 추가"
						/>
					</ItemCard>
				)}
			</div>
			<SaveBar state={state} />
		</>
	);
}
