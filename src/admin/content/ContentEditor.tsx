import { useState, type ComponentType } from "react";
import { useSiteContent } from "../../context/SiteContentContext";
import { HeroEditor } from "./content-editors/HeroEditor";
import { ChecklistEditor } from "./content-editors/ChecklistEditor";
import { CommonCourseEditor } from "./content-editors/CommonCourseEditor";
import { TracksEditor } from "./content-editors/TracksEditor";
import { BenefitsEditor } from "./content-editors/BenefitsEditor";
import { JourneyEditor } from "./content-editors/JourneyEditor";
import { ApplyStepsEditor } from "./content-editors/ApplyStepsEditor";
import { ContactEditor } from "./content-editors/ContactEditor";
import { useFeedback } from "../ui/feedback";
import ui from "../ui/ui.module.scss";
import styles from "./ContentEditor.module.scss";

// 관리자 "페이지 문구" 화면 — 왼쪽에서 공개 사이트의 위치별로 고를 섹션을
// 선택하고 오른쪽에서 편집한다. 각 섹션은 자기만의 편집 컴포넌트를 갖는다.

interface Section {
	id: string;
	title: string;
	/** 공개 사이트에서 이 내용이 보이는 곳. */
	where: string;
	Editor: ComponentType;
}

const GROUPS: { title: string; sections: Section[] }[] = [
	{
		title: "홈",
		sections: [
			{ id: "hero", title: "첫 화면 소개", where: "홈 화면 맨 위 제목과 소개 문구", Editor: HeroEditor },
			{
				id: "checklist",
				title: "모집 대상",
				where: "홈 화면 '나도 신청할 수 있을까?'",
				Editor: ChecklistEditor,
			},
			{
				id: "applySteps",
				title: "신청 방법",
				where: "홈 화면 '신청 방법'",
				Editor: ApplyStepsEditor,
			},
		],
	},
	{
		title: "프로그램",
		sections: [
			{
				id: "commonCourse",
				title: "공통과정",
				where: "프로그램 탭과 과정 상세의 필수 과목",
				Editor: CommonCourseEditor,
			},
			{
				id: "tracks",
				title: "트랙별 커리큘럼",
				where: "프로그램 탭과 과정 상세의 초급·중급·고급 내용",
				Editor: TracksEditor,
			},
		],
	},
	{
		title: "혜택",
		sections: [
			{ id: "benefits", title: "참여 혜택", where: "혜택 탭의 카드 목록", Editor: BenefitsEditor },
			{ id: "journey", title: "참여 여정", where: "혜택 탭의 단계별 안내", Editor: JourneyEditor },
		],
	},
	{
		title: "문의",
		sections: [
			{ id: "contact", title: "문의처", where: "문의 화면과 카카오톡 문의 버튼", Editor: ContactEditor },
		],
	},
];

const ALL_SECTIONS = GROUPS.flatMap((group) => group.sections);

interface ContentEditorProps {
	/** 처음 열 섹션 id. */
	intent?: string;
}

export function ContentEditor({ intent }: ContentEditorProps) {
	const { loading } = useSiteContent();
	const { confirmLeave } = useFeedback();
	const [sectionId, setSectionId] = useState(intent ?? ALL_SECTIONS[0].id);
	const section = ALL_SECTIONS.find((s) => s.id === sectionId) ?? ALL_SECTIONS[0];

	async function openSection(id: string) {
		if (id === section.id || !(await confirmLeave())) return;
		setSectionId(id);
		window.scrollTo({ top: 0, behavior: "instant" });
	}

	// 불러오기 전에는 내장 기본 문구가 들어 있어서, 그대로 저장하면 실제
	// 내용을 덮어쓸 수 있다 — 다 불러온 뒤에만 편집 화면을 연다.
	if (loading) {
		return (
			<p className={ui.loading}>
				<i className="fas fa-spinner fa-spin" aria-hidden="true" />
				문구를 불러오는 중이에요
			</p>
		);
	}

	return (
		<div className={styles.split}>
			<nav className={styles.menu} aria-label="수정할 내용">
				{GROUPS.map((group) => (
					<div key={group.title}>
						<p>{group.title}</p>
						{group.sections.map((s) => (
							<button
								key={s.id}
								type="button"
								aria-current={s.id === section.id ? "true" : undefined}
								onClick={() => openSection(s.id)}
							>
								{s.title}
							</button>
						))}
					</div>
				))}
			</nav>

			<label className={styles.mobileMenu}>
				<span>수정할 내용</span>
				<select className={ui.input} value={section.id} onChange={(e) => openSection(e.target.value)}>
					{GROUPS.map((group) => (
						<optgroup key={group.title} label={group.title}>
							{group.sections.map((s) => (
								<option key={s.id} value={s.id}>
									{s.title}
								</option>
							))}
						</optgroup>
					))}
				</select>
			</label>

			<section className={ui.panel}>
				<div className={ui.panelHead}>
					<div>
						<h2>{section.title}</h2>
						<p>
							<i className="fas fa-map-marker-alt" aria-hidden="true" /> 보이는 곳: {section.where}
						</p>
					</div>
				</div>
				<div className={ui.panelBody}>
					<section.Editor key={section.id} />
				</div>
			</section>
		</div>
	);
}
