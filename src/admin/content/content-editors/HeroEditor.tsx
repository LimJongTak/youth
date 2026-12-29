import { useSectionDraft } from "./useSectionDraft";
import { SaveBar, TextAreaField, TextField } from "./Field";
import { RepeatableList } from "./RepeatableList";
import styles from "./shared.module.scss";

export function HeroEditor() {
	const { draft, setDraft, state } = useSectionDraft("hero");

	return (
		<>
			<div className={styles.items}>
				<div className={styles.preview} aria-label="홈 화면 미리보기">
					<small>미리보기</small>
					<span>{draft.titleBefore}</span>
					<strong>{draft.titleEmphasis}</strong>
					{draft.titleAfter.trim() && <strong>{draft.titleAfter}</strong>}
					<p>{draft.lead}</p>
				</div>
				<TextField
					label="윗줄 인사말"
					value={draft.titleBefore}
					onChange={(titleBefore) => setDraft({ ...draft, titleBefore })}
				/>
				<TextField
					label="큰 제목"
					value={draft.titleEmphasis}
					onChange={(titleEmphasis) => setDraft({ ...draft, titleEmphasis })}
				/>
				<TextField
					label="큰 제목 둘째 줄 (선택)"
					value={draft.titleAfter}
					onChange={(titleAfter) => setDraft({ ...draft, titleAfter })}
				/>
				<TextAreaField
					label="소개 문구"
					value={draft.lead}
					onChange={(lead) => setDraft({ ...draft, lead })}
				/>
				<h3 className={styles.subhead}>
					한눈에 보는 정보
					<small>두 번째 정보의 '값'은 홈 배너 위 작은 태그로도 쓰여요.</small>
				</h3>
				<RepeatableList
					items={draft.stats}
					onChange={(stats) => setDraft({ ...draft, stats })}
					fields={[
						{ key: "value", label: "값", placeholder: "예: 만 19~34세" },
						{ key: "label", label: "설명", placeholder: "예: 모집 대상" },
					]}
					inline
					emptyItem={() => ({ value: "", label: "" })}
					itemLabel={(item, i) => item.label || `정보 ${i + 1}`}
					addLabel="정보 추가"
				/>
			</div>
			<SaveBar state={state} />
		</>
	);
}
