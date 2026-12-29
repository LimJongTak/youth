import { useState } from "react";
import { useSiteContent } from "../../../context/SiteContentContext";
import type { SiteContent } from "../../../types/siteContent";
import { useFeedback, useUnsavedChanges } from "../../ui/feedback";

export interface SectionSaveState {
	save: () => void;
	reset: () => void;
	dirty: boolean;
	saving: boolean;
}

/**
 * SiteContent의 한 섹션을 편집할 로컬 임시본(draft)과, 그걸 Firestore에
 * 저장하는 save() 함수를 제공. `content`를 바로 수정하지 않고 로컬에
 * 임시본을 두는 이유는, 관리자가 타이핑할 때마다 DB를 왕복하지 않고
 * 자유롭게 입력한 뒤 "저장" 버튼을 눌렀을 때만 실제로 반영되게 하기 위함.
 * 아직 아무것도 고치지 않았다면 draft는 항상 최신 content를 그대로 따른다.
 *
 * `clean`은 저장 직전에 빈 항목 제거 등 마지막 정리를 하는 함수.
 */
export function useSectionDraft<K extends keyof SiteContent>(
	section: K,
	clean?: (value: SiteContent[K]) => SiteContent[K],
) {
	const { content, updateSection } = useSiteContent();
	const { toast } = useFeedback();
	const [edited, setEdited] = useState<SiteContent[K] | null>(null);
	const [saving, setSaving] = useState(false);

	const saved = content[section];
	const draft = edited ?? saved;
	const dirty = edited !== null && JSON.stringify(edited) !== JSON.stringify(saved);
	useUnsavedChanges(dirty);

	async function save() {
		setSaving(true);
		try {
			await updateSection(section, clean ? clean(draft) : draft);
			// 저장하는 동안 더 입력한 내용이 있으면 그건 지우지 않고 남겨둔다.
			setEdited((current) => (current === edited ? null : current));
			toast("저장했어요. 공개 사이트에 바로 반영됐어요.");
		} catch (error) {
			console.error(error);
			toast("저장하지 못했어요. 인터넷 연결과 로그인 상태를 확인해주세요.", "error");
		} finally {
			setSaving(false);
		}
	}

	const state: SectionSaveState = { save, reset: () => setEdited(null), dirty, saving };
	return { draft, setDraft: setEdited as (value: SiteContent[K]) => void, state };
}
