import { useSectionDraft } from "./useSectionDraft";
import { SaveBar } from "./Field";
import { RepeatableList } from "./RepeatableList";

// "나도 신청할 수 있을까?"(모집대상 확인) 항목 편집 폼.
export function ChecklistEditor() {
	const { draft, setDraft, state } = useSectionDraft("checklist");

	return (
		<>
			<RepeatableList
				items={draft}
				onChange={setDraft}
				fields={[
					{ key: "title", label: "조건", placeholder: "예: 만 19~34세, 미취업 청년" },
					{ key: "desc", label: "설명", type: "textarea" },
				]}
				emptyItem={() => ({ title: "", desc: "", defaultChecked: false })}
				itemLabel={(item, i) => item.title || `조건 ${i + 1}`}
				addLabel="조건 추가"
			/>
			<SaveBar state={state} />
		</>
	);
}
