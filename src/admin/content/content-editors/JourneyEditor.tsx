import { useSectionDraft } from "./useSectionDraft";
import { SaveBar } from "./Field";
import { RepeatableList } from "./RepeatableList";

// "참여 여정" 타임라인 단계 편집 폼.
export function JourneyEditor() {
	const { draft, setDraft, state } = useSectionDraft("journey");

	return (
		<>
			<RepeatableList
				items={draft}
				onChange={setDraft}
				fields={[
					{ key: "title", label: "단계 제목", placeholder: "예: 신청 · 접수" },
					{ key: "desc", label: "설명", type: "textarea" },
				]}
				emptyItem={() => ({ title: "", desc: "" })}
				itemLabel={(item, i) => `${i + 1}. ${item.title || "새 단계"}`}
				addLabel="단계 추가"
			/>
			<SaveBar state={state} />
		</>
	);
}
